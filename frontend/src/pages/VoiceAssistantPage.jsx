import { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  BookOpen,
  CheckCircle2,
  CheckSquare,
  Info,
  Mic,
  RotateCcw,
} from 'lucide-react';
import { IntentReview } from '../components/voice/IntentReview.jsx';
import { TranscriptPanel } from '../components/voice/TranscriptPanel.jsx';
import { VoiceInput } from '../components/voice/VoiceInput.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Card, CardBody } from '../components/ui/Card.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition.js';
import { extractApiError, extractApiFieldErrors } from '../services/api.js';
import {
  interpretVoiceCommand,
  saveInterpretedRecord,
  validateInterpretedFields,
} from '../services/voiceAssistantService.js';
import { getTodayDateInput } from '../utils/date.js';
import {
  FOLLOW_UP_TYPES,
  INTENT_LABELS,
  parseFollowUpCommand,
  VOICE_INTENTS,
} from '../utils/voiceIntentParser.js';

const SAVED_ICONS = {
  [VOICE_INTENTS.CREATE_TASK]: CheckSquare,
  [VOICE_INTENTS.CREATE_REMINDER]: Bell,
  [VOICE_INTENTS.CREATE_JOURNAL_ENTRY]: BookOpen,
};

// Preserves all previously extracted details when switching between Task, Reminder, and Journal.
const preserveFieldsForIntent = (nextIntent, prevFields = {}, prevMeta = {}, originalText = '', timezone = 'UTC') => {
  const sharedDate =
    prevFields.dueDate || prevFields.scheduledDate || prevFields.entryDate || '';
  const sharedTime = prevFields.dueTime || prevFields.scheduledTime || '';
  const sharedDateMeta =
    prevMeta.dueDate || prevMeta.scheduledDate || prevMeta.entryDate || { source: 'unset' };
  const sharedTimeMeta =
    prevMeta.dueTime || prevMeta.scheduledTime || { source: 'unset' };

  const nextFields = {
    title: prevFields.title || '',
    description: prevFields.description || '',
    content: prevFields.content || originalText || '',
    dueDate: nextIntent === VOICE_INTENTS.CREATE_TASK ? (prevFields.dueDate || prevFields.scheduledDate || '') : prevFields.dueDate || '',
    dueTime: nextIntent === VOICE_INTENTS.CREATE_TASK ? (prevFields.dueTime || prevFields.scheduledTime || '') : prevFields.dueTime || '',
    scheduledDate:
      nextIntent === VOICE_INTENTS.CREATE_REMINDER
        ? (prevFields.scheduledDate || prevFields.dueDate || '')
        : prevFields.scheduledDate || '',
    scheduledTime:
      nextIntent === VOICE_INTENTS.CREATE_REMINDER
        ? (prevFields.scheduledTime || prevFields.dueTime || '')
        : prevFields.scheduledTime || '',
    entryDate: prevFields.entryDate || sharedDate || getTodayDateInput(timezone),
    priority: prevFields.priority || 'medium',
    category: prevFields.category || '',
    mood: prevFields.mood || '',
    tagsText: prevFields.tagsText || '',
    timezone,
    status: prevFields.status || 'pending',
  };

  const nextMeta = {
    ...prevMeta,
    dueDate: nextIntent === VOICE_INTENTS.CREATE_TASK ? sharedDateMeta : prevMeta.dueDate,
    dueTime: nextIntent === VOICE_INTENTS.CREATE_TASK ? sharedTimeMeta : prevMeta.dueTime,
    scheduledDate: nextIntent === VOICE_INTENTS.CREATE_REMINDER ? sharedDateMeta : prevMeta.scheduledDate,
    scheduledTime: nextIntent === VOICE_INTENTS.CREATE_REMINDER ? sharedTimeMeta : prevMeta.scheduledTime,
    entryDate:
      nextIntent === VOICE_INTENTS.CREATE_JOURNAL_ENTRY
        ? prevMeta.entryDate || (sharedDate ? sharedDateMeta : { source: 'default', reason: "today's date" })
        : prevMeta.entryDate,
    priority: prevMeta.priority || { source: 'default', reason: 'default priority' },
    content: prevMeta.content || { source: 'explicit' },
  };

  // Keep sharedTime in sync if user switched between task and reminder.
  if (nextIntent === VOICE_INTENTS.CREATE_REMINDER && !nextFields.scheduledTime && sharedTime) {
    nextFields.scheduledTime = sharedTime;
  }
  if (nextIntent === VOICE_INTENTS.CREATE_TASK && !nextFields.dueTime && sharedTime) {
    nextFields.dueTime = sharedTime;
  }

  return { fields: nextFields, fieldMeta: nextMeta };
};

export function VoiceAssistantPage() {
  const { user } = useAuth();
  const toast = useToast();
  const timezone = user?.timezone || 'UTC';

  // stage: 'capture' | 'review' | 'saved'
  const [stage, setStage] = useState('capture');
  const [inputSource, setInputSource] = useState('voice');
  const [activeTranscript, setActiveTranscript] = useState('');
  const [parsedResult, setParsedResult] = useState(null);
  const [interpreting, setInterpreting] = useState(false);

  // Lifted review state so both UI edits and follow-up voice commands share one source of truth.
  const [selectedIntent, setSelectedIntent] = useState('');
  const [reviewFields, setReviewFields] = useState({});
  const [reviewMeta, setReviewMeta] = useState({});
  const [voiceNotice, setVoiceNotice] = useState('');

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [savedOutcome, setSavedOutcome] = useState(null);

  // Synchronous mutex to prevent duplicate record creation from rapid duplicate speech events.
  const savingRef = useRef(false);
  const stageRef = useRef(stage);
  stageRef.current = stage;

  const stateRef = useRef({});
  stateRef.current = { selectedIntent, reviewFields, reviewMeta, parsedResult };

  const applyParsedToReview = useCallback(
    (result) => {
      setParsedResult(result);
      const nextIntent = result.intent === VOICE_INTENTS.UNKNOWN ? '' : result.intent;
      setSelectedIntent(nextIntent);

      if (result.fields) {
        setReviewFields({ ...result.fields });
      } else {
        setReviewFields({
          title: '',
          description: '',
          content: result.originalText || '',
          dueDate: '',
          dueTime: '',
          scheduledDate: '',
          scheduledTime: '',
          priority: 'medium',
          category: '',
          mood: '',
          tagsText: '',
          entryDate: getTodayDateInput(timezone),
          timezone,
          status: 'pending',
        });
      }
      setReviewMeta({ ...(result.fieldMeta || {}) });
      setFieldErrors({});
      setSaveError('');
      setVoiceNotice('');
      setStage('review');
    },
    [timezone]
  );

  const runInterpretation = useCallback(
    async (transcript, source = 'voice') => {
      const cleaned = (transcript || '').trim();
      if (!cleaned) return;

      setInputSource(source);
      setActiveTranscript(cleaned);
      setInterpreting(true);

      try {
        const result = await interpretVoiceCommand(cleaned, { timezone });
        applyParsedToReview(result);
      } catch (err) {
        toast.error(extractApiError(err, 'Could not interpret command.'));
      } finally {
        setInterpreting(false);
      }
    },
    [timezone, toast, applyParsedToReview]
  );

  const handleReset = useCallback(() => {
    setActiveTranscript('');
    setParsedResult(null);
    setSelectedIntent('');
    setReviewFields({});
    setReviewMeta({});
    setSavedOutcome(null);
    setSaveError('');
    setFieldErrors({});
    setVoiceNotice('');
    setStage('capture');
  }, []);

  const handleIntentChange = useCallback(
    (nextIntent) => {
      const { reviewFields: prevFields, reviewMeta: prevMeta, parsedResult: currentParsed } =
        stateRef.current;
      setSelectedIntent(nextIntent);
      setFieldErrors({});
      setSaveError('');
      if (nextIntent) {
        const preserved = preserveFieldsForIntent(
          nextIntent,
          prevFields,
          prevMeta,
          currentParsed?.originalText || '',
          timezone
        );
        setReviewFields(preserved.fields);
        setReviewMeta(preserved.fieldMeta);
      }
    },
    [timezone]
  );

  const handleFieldChange = useCallback((key, value) => {
    setReviewFields((prev) => ({ ...prev, [key]: value }));
    setReviewMeta((prev) => ({ ...prev, [key]: { source: 'edited', reason: 'edited by you' } }));
    setFieldErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));
    setSaveError('');
  }, []);

  const executeConfirmSave = useCallback(
    async (intentOverride, fieldsOverride) => {
      if (savingRef.current) return;

      const intentToSave = intentOverride ?? stateRef.current.selectedIntent;
      const fieldsToSave = fieldsOverride ?? stateRef.current.reviewFields;

      const errors = validateInterpretedFields(intentToSave, { ...fieldsToSave, timezone });
      if (Object.keys(errors).length > 0) {
        setFieldErrors(errors);
        setSaveError(Object.values(errors)[0]);
        return;
      }

      savingRef.current = true;
      setSaving(true);
      setSaveError('');
      setFieldErrors({});

      try {
        const outcome = await saveInterpretedRecord(intentToSave, fieldsToSave, timezone);
        setSavedOutcome(outcome);
        setStage('saved');
        setVoiceNotice('');
        toast.success(`${INTENT_LABELS[intentToSave]} saved.`);
      } catch (err) {
        if (err?.fieldErrors) {
          setFieldErrors(err.fieldErrors);
          setSaveError(err.message);
        } else {
          setFieldErrors(extractApiFieldErrors(err));
          setSaveError(
            extractApiError(
              err,
              'Could not save record. Please check your connection and try again.'
            )
          );
        }
      } finally {
        savingRef.current = false;
        setSaving(false);
      }
    },
    [timezone, toast]
  );

  const handleSpeechFinal = useCallback(
    (text) => {
      const cleaned = (text || '').trim();
      if (!cleaned) return;

      // On the Review screen, check for hands-free follow-up commands first!
      if (stageRef.current === 'review') {
        const followUp = parseFollowUpCommand(cleaned);

        if (followUp.type === FOLLOW_UP_TYPES.SELECT_INTENT) {
          handleIntentChange(followUp.intent);
          const message = `Voice command detected: ${INTENT_LABELS[followUp.intent]}`;
          setVoiceNotice(message);
          toast.info(message);
          return;
        }

        if (followUp.type === FOLLOW_UP_TYPES.CONFIRM) {
          setVoiceNotice('Voice command detected: Confirm & save');
          executeConfirmSave();
          return;
        }

        if (followUp.type === FOLLOW_UP_TYPES.CANCEL) {
          handleReset();
          toast.info('Voice command detected: Cancelled. Nothing was saved.');
          return;
        }

        // Otherwise treat as a brand-new full command.
        runInterpretation(cleaned, 'voice');
        return;
      }

      runInterpretation(cleaned, 'voice');
    },
    [handleIntentChange, executeConfirmSave, handleReset, runInterpretation, toast]
  );

  const speech = useSpeechRecognition({
    initialLanguage: 'en-US',
    onFinalTranscript: handleSpeechFinal,
  });

  const handleStartListening = () => {
    setSavedOutcome(null);
    setParsedResult(null);
    setSelectedIntent('');
    setReviewFields({});
    setReviewMeta({});
    setSaveError('');
    setFieldErrors({});
    setVoiceNotice('');
    setInputSource('voice');
    setStage('capture');
    speech.start();
  };

  const handleStartFollowUp = () => {
    setSaveError('');
    speech.start();
  };

  const handleTextCommand = (text) => {
    speech.reset();
    runInterpretation(text, 'text');
  };

  const handleFullReset = () => {
    speech.reset();
    handleReset();
  };

  const SavedIcon = savedOutcome ? SAVED_ICONS[savedOutcome.intent] || CheckCircle2 : CheckCircle2;

  return (
    <div className="animate-fade-in space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-2xl">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <Badge
              label="Voiceflow AI MVP"
              className="bg-indigo-50 text-indigo-700 ring-indigo-200/80 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-500/25"
            />
            <span className="text-[11px] text-slate-400 dark:text-slate-500">
              Web Speech API &middot; Rule-based parser
            </span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Voiceflow AI
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Speak naturally to create a task, reminder, or journal entry. Use follow-up voice
            commands on the review screen to switch actions, confirm, or cancel hands-free.
          </p>
        </div>

        {(stage === 'review' || stage === 'saved') && (
          <button
            type="button"
            onClick={handleFullReset}
            className="inline-flex h-9 w-fit shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 shadow-xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            New command
          </button>
        )}
      </div>

      {/* Honest MVP notice */}
      <div className="flex items-start gap-2 rounded-lg border border-slate-200/80 bg-slate-50/80 px-3.5 py-2 text-xs text-slate-600 dark:border-slate-800 dark:bg-[#0d1526] dark:text-slate-400">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-500 dark:text-indigo-400" />
        <p>
          This MVP uses your browser&apos;s <span className="font-medium">Web Speech API</span> and
          a modular rule-based command parser (not Whisper or an LLM yet). Supported intents:
          create a task, create a reminder, or create a journal entry.
        </p>
      </div>

      {/* Workflow steps indicator */}
      <ol
        aria-label="Voice workflow progress"
        className="flex flex-wrap items-center gap-2 text-[11px] font-medium"
      >
        {[
          { key: 'capture', label: '1. Speak or type' },
          { key: 'review', label: '2. Review & confirm' },
          { key: 'saved', label: '3. Saved to database' },
        ].map((step, index) => {
          const isCurrent = stage === step.key;
          const isDone =
            (step.key === 'capture' && (stage === 'review' || stage === 'saved')) ||
            (step.key === 'review' && stage === 'saved');
          return (
            <li key={step.key} className="flex items-center gap-2">
              <span
                className={`rounded-full px-2.5 py-1 ring-1 ring-inset transition ${
                  isCurrent
                    ? 'bg-indigo-50 text-indigo-700 ring-indigo-200/80 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-500/30'
                    : isDone
                      ? 'bg-emerald-50 text-emerald-700 ring-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/25'
                      : 'bg-white text-slate-400 ring-slate-200/80 dark:bg-[#111a2e] dark:text-slate-500 dark:ring-slate-800'
                }`}
              >
                {step.label}
              </span>
              {index < 2 && <ArrowRight className="h-3 w-3 text-slate-300 dark:text-slate-700" />}
            </li>
          );
        })}
      </ol>

      {/* Main stage content */}
      {stage === 'capture' && (
        <div className="space-y-4">
          <VoiceInput
            supported={speech.supported}
            listening={speech.listening}
            language={speech.language}
            onLanguageChange={speech.setLanguage}
            speechError={speech.error}
            onStartListening={handleStartListening}
            onStopListening={speech.stop}
            onRetryListening={handleStartListening}
            onSubmitText={handleTextCommand}
            disabled={interpreting}
          />

          <TranscriptPanel
            listening={speech.listening}
            interimTranscript={speech.interimTranscript}
            finalTranscript={speech.finalTranscript || activeTranscript}
            source={inputSource}
            canRetry={speech.supported}
            onRetry={handleStartListening}
            onClear={() => {
              speech.reset();
              setActiveTranscript('');
            }}
            onInterpret={() =>
              runInterpretation(speech.finalTranscript || activeTranscript, inputSource)
            }
          />
        </div>
      )}

      {stage === 'review' && parsedResult && (
        <IntentReview
          parsed={parsedResult}
          selectedIntent={selectedIntent}
          fields={reviewFields}
          fieldMeta={reviewMeta}
          timezone={timezone}
          saving={saving}
          saveError={saveError}
          fieldErrors={fieldErrors}
          voiceNotice={voiceNotice}
          speechSupported={speech.supported}
          listening={speech.listening}
          interimTranscript={speech.interimTranscript}
          speechError={speech.error}
          onStartVoice={handleStartFollowUp}
          onStopVoice={speech.stop}
          onIntentChange={handleIntentChange}
          onFieldChange={handleFieldChange}
          onConfirm={() => executeConfirmSave()}
          onCancel={handleFullReset}
        />
      )}

      {stage === 'saved' && savedOutcome && (
        <Card>
          <CardBody className="flex flex-col items-center py-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-1 ring-inset ring-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-400 dark:ring-emerald-500/25">
              <CheckCircle2 className="h-6 w-6" />
            </div>

            <h2 className="mt-4 text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
              {INTENT_LABELS[savedOutcome.intent]} saved
            </h2>
            <p className="mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
              Your confirmed record has been stored in MongoDB.
            </p>

            <div className="mt-5 flex w-full max-w-md items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 py-3 text-left dark:border-slate-800 dark:bg-[#0d1526]">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
                <SavedIcon className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                  {savedOutcome.record?.title}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {INTENT_LABELS[savedOutcome.intent]}
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
              <Link
                to={savedOutcome.destination}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-indigo-600 px-4 text-xs font-medium text-white shadow-xs transition hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
              >
                <span>{savedOutcome.destinationLabel}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/app"
                className="inline-flex h-9 items-center rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Go to Dashboard
              </Link>
              <button
                type="button"
                onClick={handleFullReset}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Mic className="h-3.5 w-3.5" />
                New voice command
              </button>
            </div>
          </CardBody>
        </Card>
      )}
    </div>
  );
}
