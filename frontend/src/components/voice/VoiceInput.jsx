import { useState } from 'react';
import {
  AlertCircle,
  CornerDownLeft,
  Globe,
  Mic,
  MicOff,
  RotateCcw,
  Square,
} from 'lucide-react';
import { Card, CardBody, CardHeader } from '../ui/Card.jsx';
import { SUPPORTED_SPEECH_LANGUAGES } from '../../hooks/useSpeechRecognition.js';

const SAMPLE_COMMANDS = [
  'Tomorrow morning I have to study Python.',
  "Don't let me forget to call Rahul tomorrow.",
  'I have a meeting with my project team at 3.',
  'Today was a productive day. I completed my project.',
];

export function VoiceInput({
  supported,
  listening,
  language,
  onLanguageChange,
  speechError,
  onStartListening,
  onStopListening,
  onRetryListening,
  onSubmitText,
  disabled = false,
}) {
  const [manualText, setManualText] = useState('');
  const [manualError, setManualError] = useState('');

  const handleManualSubmit = (event) => {
    event.preventDefault();
    if (disabled) return;
    const trimmed = manualText.trim();
    if (!trimmed) {
      setManualError('Please type a command first.');
      return;
    }
    setManualError('');
    onSubmitText(trimmed);
  };

  return (
    <Card>
      <CardHeader
        title="Voice or text command"
        description={
          supported
            ? 'Uses your browser Web Speech API for transcription, or type a command below.'
            : 'Browser speech recognition is unavailable here — use the text input below.'
        }
        action={
          supported && (
            <div className="flex items-center gap-1.5">
              <Globe className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
              <select
                value={language}
                onChange={(e) => onLanguageChange(e.target.value)}
                disabled={listening || disabled}
                aria-label="Speech recognition language"
                className="h-7 rounded-md border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-700 focus:border-indigo-500 focus:outline-none disabled:opacity-50 dark:border-slate-700 dark:bg-[#0d1526] dark:text-slate-200"
              >
                {SUPPORTED_SPEECH_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.label}
                  </option>
                ))}
              </select>
            </div>
          )
        }
      />

      <CardBody className="space-y-5">
        {/* Microphone control area */}
        <div className="flex flex-col items-center rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 py-7 text-center dark:border-slate-800 dark:bg-[#0d1526]">
          {!supported ? (
            <>
              <div className="flex h-14 w-14 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-500">
                <MicOff className="h-6 w-6" />
              </div>
              <p className="mt-3 text-sm font-medium text-slate-900 dark:text-slate-100">
                Voice input is not supported in this browser
              </p>
              <p className="mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
                Use a Chromium-based browser (Chrome, Edge) over HTTPS or localhost for Web Speech
                API support, or type your command in the fallback box below.
              </p>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={listening ? onStopListening : onStartListening}
                disabled={disabled}
                aria-label={listening ? 'Stop listening' : 'Start listening'}
                aria-pressed={listening}
                className={`inline-flex h-16 w-16 items-center justify-center rounded-full shadow-sm transition focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 ${
                  listening
                    ? 'bg-rose-600 text-white ring-4 ring-rose-500/20 hover:bg-rose-700'
                    : 'bg-indigo-600 text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400'
                }`}
              >
                {listening ? <Square className="h-6 w-6 fill-current" /> : <Mic className="h-7 w-7" />}
              </button>

              <p className="mt-3.5 text-sm font-medium text-slate-900 dark:text-slate-100">
                {listening ? 'Listening… speak your command now' : 'Tap the microphone to start'}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {listening
                  ? 'Tap Stop when finished, or pause naturally to complete capture.'
                  : 'Single-command capture using browser Web Speech API.'}
              </p>
            </>
          )}

          {speechError && (
            <div
              role="alert"
              className="mt-4 flex w-full max-w-lg flex-col items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 sm:flex-row sm:justify-between sm:text-left dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
            >
              <span className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{speechError}</span>
              </span>
              {supported && (
                <button
                  type="button"
                  onClick={onRetryListening}
                  className="inline-flex shrink-0 items-center gap-1 rounded-md border border-rose-200 bg-white px-2.5 py-1 text-[11px] font-medium text-rose-700 transition hover:bg-rose-50 dark:border-rose-500/30 dark:bg-slate-900 dark:text-rose-300 dark:hover:bg-rose-500/20"
                >
                  <RotateCcw className="h-3 w-3" />
                  Retry
                </button>
              )}
            </div>
          )}
        </div>

        {/* Manual text fallback */}
        <form onSubmit={handleManualSubmit} noValidate className="space-y-2.5">
          <label
            htmlFor="voice-manual-input"
            className="block text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            Or type a command manually
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id="voice-manual-input"
              type="text"
              value={manualText}
              onChange={(e) => {
                setManualText(e.target.value);
                if (manualError) setManualError('');
              }}
              disabled={listening || disabled}
              placeholder='e.g. "Create a task to study Python tomorrow"'
              className="block h-10 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-50 dark:border-slate-700 dark:bg-[#0d1526] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:focus:ring-indigo-400/20"
            />
            <button
              type="submit"
              disabled={listening || disabled}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 text-xs font-medium text-slate-800 shadow-xs transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <CornerDownLeft className="h-3.5 w-3.5 text-slate-400" />
              <span>Interpret</span>
            </button>
          </div>
          {manualError && (
            <p className="text-xs text-rose-600 dark:text-rose-400">{manualError}</p>
          )}
        </form>

        {/* Quick-fill sample commands */}
        <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
          <p className="mb-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Example commands (click to fill text box):
          </p>
          <div className="flex flex-wrap gap-1.5">
            {SAMPLE_COMMANDS.map((sample) => (
              <button
                key={sample}
                type="button"
                disabled={listening || disabled}
                onClick={() => {
                  setManualText(sample);
                  setManualError('');
                }}
                className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-left text-[11px] text-slate-600 transition hover:border-indigo-300 hover:bg-indigo-50/70 hover:text-indigo-700 disabled:opacity-50 dark:border-slate-700/80 dark:bg-[#0d1526] dark:text-slate-400 dark:hover:border-indigo-500/40 dark:hover:bg-indigo-500/10 dark:hover:text-indigo-300"
              >
                &ldquo;{sample}&rdquo;
              </button>
            ))}
          </div>
        </div>
      </CardBody>
    </Card>
  );
}
