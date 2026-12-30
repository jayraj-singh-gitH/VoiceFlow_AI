import {
  AlertCircle,
  AlertTriangle,
  Bell,
  BookOpen,
  CheckCircle2,
  CheckSquare,
  Globe,
  Loader2,
  Mic,
  RotateCcw,
  Square,
  X,
} from 'lucide-react';
import { Badge, MOOD_META } from '../ui/Badge.jsx';
import { Card, CardBody, CardHeader } from '../ui/Card.jsx';
import { INTENT_LABELS, VOICE_INTENTS } from '../../utils/voiceIntentParser.js';

const INTENT_ICONS = {
  [VOICE_INTENTS.CREATE_TASK]: CheckSquare,
  [VOICE_INTENTS.CREATE_REMINDER]: Bell,
  [VOICE_INTENTS.CREATE_JOURNAL_ENTRY]: BookOpen,
};

const MOOD_KEYS = ['happy', 'productive', 'neutral', 'stressed', 'sad', 'grateful'];

const SOURCE_BADGE_STYLES = {
  explicit:
    'bg-emerald-50 text-emerald-700 ring-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/25',
  inferred:
    'bg-indigo-50 text-indigo-700 ring-indigo-200/80 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-500/25',
  default:
    'bg-slate-100 text-slate-600 ring-slate-200/80 dark:bg-slate-800 dark:text-slate-400 dark:ring-slate-700',
  edited:
    'bg-amber-50 text-amber-700 ring-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/25',
};

function ProvenanceTag({ meta }) {
  if (!meta?.source || meta.source === 'unset') return null;
  const label = meta.source.charAt(0).toUpperCase() + meta.source.slice(1);
  return (
    <span
      title={meta.reason || undefined}
      className={`inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] font-medium ring-1 ring-inset ${
        SOURCE_BADGE_STYLES[meta.source] || SOURCE_BADGE_STYLES.default
      }`}
    >
      {label}
    </span>
  );
}

function FieldLabel({ htmlFor, children, required = false, meta }) {
  return (
    <div className="mb-1.5 flex items-center justify-between gap-2">
      <label
        htmlFor={htmlFor}
        className="text-xs font-medium text-slate-700 dark:text-slate-300"
      >
        {children} {required && <span className="text-rose-500">*</span>}
      </label>
      <ProvenanceTag meta={meta} />
    </div>
  );
}

export function IntentReview({
  parsed,
  selectedIntent,
  fields,
  fieldMeta,
  timezone,
  saving,
  saveError,
  fieldErrors = {},
  voiceNotice,
  speechSupported,
  listening,
  interimTranscript,
  speechError,
  onStartVoice,
  onStopVoice,
  onIntentChange,
  onFieldChange,
  onConfirm,
  onCancel,
}) {
  const handleSubmit = (event) => {
    event.preventDefault();
    if (saving) return;
    onConfirm();
  };

  const ActiveIcon = INTENT_ICONS[selectedIntent] || AlertTriangle;

  const inputClass = (hasError) =>
    `block h-9 w-full rounded-lg border bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 transition focus:outline-none focus:ring-2 dark:bg-[#0d1526] dark:text-slate-100 dark:placeholder:text-slate-500 ${
      hasError
        ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20 dark:border-rose-500/60'
        : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-500/20 dark:border-slate-700 dark:focus:border-indigo-400 dark:focus:ring-indigo-400/20'
    }`;

  return (
    <Card>
      <CardHeader
        title="Review before saving"
        description="Nothing is saved until you confirm. Speak follow-up commands or edit any field below."
        action={
          <Badge
            label="Rule-based parser (MVP)"
            className="bg-slate-100 text-slate-600 ring-slate-200/80 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700"
          />
        }
      />

      <CardBody>
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          {/* Follow-up voice control bar */}
          {speechSupported && (
            <div className="rounded-xl border border-indigo-200/70 bg-indigo-50/60 p-3 dark:border-indigo-500/25 dark:bg-indigo-500/10">
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-indigo-900 dark:text-indigo-200">
                    {listening
                      ? 'Listening for follow-up command…'
                      : 'Voice follow-up ready'}
                  </p>
                  <p className="mt-0.5 text-[11px] text-indigo-700/80 dark:text-indigo-300/80">
                    {listening && interimTranscript
                      ? `"${interimTranscript}"`
                      : 'Say "Add task", "Make it a reminder", "Add to journal", "Confirm and save", or "Cancel".'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={listening ? onStopVoice : onStartVoice}
                  disabled={saving}
                  aria-label={listening ? 'Stop follow-up listening' : 'Speak follow-up command'}
                  aria-pressed={listening}
                  className={`inline-flex h-8 w-fit shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-medium shadow-xs transition disabled:opacity-50 ${
                    listening
                      ? 'bg-rose-600 text-white hover:bg-rose-700'
                      : 'bg-indigo-600 text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400'
                  }`}
                >
                  {listening ? (
                    <>
                      <Square className="h-3 w-3 fill-current" />
                      <span>Stop</span>
                    </>
                  ) : (
                    <>
                      <Mic className="h-3.5 w-3.5" />
                      <span>Speak command</span>
                    </>
                  )}
                </button>
              </div>

              {speechError && (
                <div
                  role="alert"
                  className="mt-2.5 flex items-center justify-between gap-2 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-2 text-[11px] text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
                >
                  <span className="flex items-center gap-1.5">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    {speechError}
                  </span>
                  <button
                    type="button"
                    onClick={onStartVoice}
                    className="inline-flex shrink-0 items-center gap-1 font-medium underline"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Retry
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Voice command feedback banner */}
          {voiceNotice && (
            <div
              role="status"
              aria-live="polite"
              className="flex items-center gap-2 rounded-lg border border-emerald-200/80 bg-emerald-50/80 px-3 py-2 text-xs font-medium text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"
            >
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              <span>{voiceNotice}</span>
            </div>
          )}

          {/* Original command */}
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-800 dark:bg-[#0d1526]">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Original command
            </p>
            <p className="mt-1 text-sm text-slate-800 dark:text-slate-200">
              &ldquo;{parsed.originalText}&rdquo;
            </p>
          </div>

          {/* Warnings / missing info */}
          {parsed.warnings?.length > 0 && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200/90 bg-amber-50/80 px-3.5 py-3 text-xs text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <ul className="space-y-1">
                {parsed.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Save error */}
          {saveError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{saveError}</span>
            </div>
          )}

          {/* Intent selector */}
          <div>
            <FieldLabel htmlFor="review-intent">Action / detected intent</FieldLabel>
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
                <ActiveIcon className="h-4 w-4" />
              </div>
              <select
                id="review-intent"
                value={selectedIntent}
                onChange={(e) => onIntentChange(e.target.value)}
                aria-invalid={Boolean(fieldErrors.intent)}
                className={`${inputClass(Boolean(fieldErrors.intent))} px-2.5`}
              >
                <option value="">Select what to create...</option>
                <option value={VOICE_INTENTS.CREATE_TASK}>
                  {INTENT_LABELS[VOICE_INTENTS.CREATE_TASK]}
                </option>
                <option value={VOICE_INTENTS.CREATE_REMINDER}>
                  {INTENT_LABELS[VOICE_INTENTS.CREATE_REMINDER]}
                </option>
                <option value={VOICE_INTENTS.CREATE_JOURNAL_ENTRY}>
                  {INTENT_LABELS[VOICE_INTENTS.CREATE_JOURNAL_ENTRY]}
                </option>
              </select>
            </div>
            {fieldErrors.intent && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{fieldErrors.intent}</p>
            )}
          </div>

          {/* Dynamic fields based on intent */}
          {selectedIntent && (
            <div className="space-y-4 border-t border-slate-100 pt-4 dark:border-slate-800">
              <div>
                <FieldLabel htmlFor="review-title" required meta={fieldMeta.title}>
                  Title
                </FieldLabel>
                <input
                  id="review-title"
                  type="text"
                  value={fields.title || ''}
                  onChange={(e) => onFieldChange('title', e.target.value)}
                  maxLength={150}
                  aria-invalid={Boolean(fieldErrors.title)}
                  placeholder="Enter a concise title (min 3 characters)"
                  className={inputClass(Boolean(fieldErrors.title))}
                />
                {fieldErrors.title && (
                  <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                    {fieldErrors.title}
                  </p>
                )}
              </div>

              {selectedIntent === VOICE_INTENTS.CREATE_TASK && (
                <>
                  <div>
                    <FieldLabel htmlFor="review-task-desc">Description (optional)</FieldLabel>
                    <textarea
                      id="review-task-desc"
                      rows={2}
                      value={fields.description || ''}
                      onChange={(e) => onFieldChange('description', e.target.value)}
                      maxLength={2000}
                      placeholder="Optional task details..."
                      className="block w-full resize-y rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-[#0d1526] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400"
                    />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <FieldLabel htmlFor="review-task-date" meta={fieldMeta.dueDate}>
                        Due date (optional)
                      </FieldLabel>
                      <input
                        id="review-task-date"
                        type="date"
                        value={fields.dueDate || ''}
                        onChange={(e) => onFieldChange('dueDate', e.target.value)}
                        className={inputClass(Boolean(fieldErrors.dueDate))}
                      />
                      {fieldMeta.dueDate?.reason && (
                        <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                          {fieldMeta.dueDate.reason}
                        </p>
                      )}
                    </div>

                    <div>
                      <FieldLabel htmlFor="review-task-time" meta={fieldMeta.dueTime}>
                        Due time (optional)
                      </FieldLabel>
                      <input
                        id="review-task-time"
                        type="time"
                        value={fields.dueTime || ''}
                        onChange={(e) => onFieldChange('dueTime', e.target.value)}
                        className={inputClass(Boolean(fieldErrors.dueTime))}
                      />
                      {fieldMeta.dueTime?.reason && (
                        <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                          {fieldMeta.dueTime.reason}
                        </p>
                      )}
                      {fieldErrors.dueTime && (
                        <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                          {fieldErrors.dueTime}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <FieldLabel htmlFor="review-task-priority" meta={fieldMeta.priority}>
                        Priority
                      </FieldLabel>
                      <select
                        id="review-task-priority"
                        value={fields.priority || 'medium'}
                        onChange={(e) => onFieldChange('priority', e.target.value)}
                        className={`${inputClass(false)} px-2.5`}
                      >
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                        <option value="urgent">Urgent</option>
                      </select>
                      {fieldMeta.priority?.reason && (
                        <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                          {fieldMeta.priority.reason}
                        </p>
                      )}
                    </div>

                    <div>
                      <FieldLabel htmlFor="review-task-category" meta={fieldMeta.category}>
                        Category (optional)
                      </FieldLabel>
                      <input
                        id="review-task-category"
                        type="text"
                        value={fields.category || ''}
                        onChange={(e) => onFieldChange('category', e.target.value)}
                        maxLength={60}
                        placeholder="e.g. Education, Fitness, Work / Project"
                        className={inputClass(false)}
                      />
                    </div>
                  </div>
                </>
              )}

              {selectedIntent === VOICE_INTENTS.CREATE_REMINDER && (
                <>
                  <div>
                    <FieldLabel htmlFor="review-rem-desc">Description (optional)</FieldLabel>
                    <textarea
                      id="review-rem-desc"
                      rows={2}
                      value={fields.description || ''}
                      onChange={(e) => onFieldChange('description', e.target.value)}
                      maxLength={1000}
                      placeholder="Optional context..."
                      className="block w-full resize-y rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-[#0d1526] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400"
                    />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <div>
                      <FieldLabel htmlFor="review-rem-date" required meta={fieldMeta.scheduledDate}>
                        Date
                      </FieldLabel>
                      <input
                        id="review-rem-date"
                        type="date"
                        value={fields.scheduledDate || ''}
                        onChange={(e) => onFieldChange('scheduledDate', e.target.value)}
                        aria-invalid={Boolean(fieldErrors.scheduledDate)}
                        className={inputClass(Boolean(fieldErrors.scheduledDate))}
                      />
                      {fieldMeta.scheduledDate?.reason && (
                        <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                          {fieldMeta.scheduledDate.reason}
                        </p>
                      )}
                      {fieldErrors.scheduledDate && (
                        <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                          {fieldErrors.scheduledDate}
                        </p>
                      )}
                    </div>

                    <div>
                      <FieldLabel htmlFor="review-rem-time" required meta={fieldMeta.scheduledTime}>
                        Time
                      </FieldLabel>
                      <input
                        id="review-rem-time"
                        type="time"
                        value={fields.scheduledTime || ''}
                        onChange={(e) => onFieldChange('scheduledTime', e.target.value)}
                        aria-invalid={Boolean(fieldErrors.scheduledTime)}
                        className={inputClass(Boolean(fieldErrors.scheduledTime))}
                      />
                      {fieldMeta.scheduledTime?.reason && (
                        <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                          {fieldMeta.scheduledTime.reason}
                        </p>
                      )}
                      {fieldErrors.scheduledTime && (
                        <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                          {fieldErrors.scheduledTime}
                        </p>
                      )}
                    </div>

                    <div>
                      <div className="mb-1.5 flex items-center">
                        <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                          Timezone
                        </span>
                      </div>
                      <div className="flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 font-mono text-xs text-slate-600 dark:border-slate-800 dark:bg-[#0d1526] dark:text-slate-400">
                        <Globe className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span className="truncate">{timezone}</span>
                      </div>
                    </div>
                  </div>
                </>
              )}

              {selectedIntent === VOICE_INTENTS.CREATE_JOURNAL_ENTRY && (
                <>
                  <div>
                    <FieldLabel htmlFor="review-journal-content" required meta={fieldMeta.content}>
                      Journal content
                    </FieldLabel>
                    <textarea
                      id="review-journal-content"
                      rows={5}
                      value={fields.content || ''}
                      onChange={(e) => onFieldChange('content', e.target.value)}
                      maxLength={20000}
                      aria-invalid={Boolean(fieldErrors.content)}
                      className={`block w-full resize-y rounded-lg border bg-white px-3 py-2 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 transition focus:outline-none focus:ring-2 dark:bg-[#0d1526] dark:text-slate-100 dark:placeholder:text-slate-500 ${
                        fieldErrors.content
                          ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                          : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-500/20 dark:border-slate-700 dark:focus:border-indigo-400'
                      }`}
                    />
                    {fieldErrors.content && (
                      <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                        {fieldErrors.content}
                      </p>
                    )}
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <FieldLabel htmlFor="review-journal-date" meta={fieldMeta.entryDate}>
                        Entry date
                      </FieldLabel>
                      <input
                        id="review-journal-date"
                        type="date"
                        value={fields.entryDate || ''}
                        onChange={(e) => onFieldChange('entryDate', e.target.value)}
                        className={inputClass(false)}
                      />
                    </div>

                    <div>
                      <FieldLabel htmlFor="review-journal-tags">
                        Tags (comma-separated, optional)
                      </FieldLabel>
                      <input
                        id="review-journal-tags"
                        type="text"
                        value={fields.tagsText || ''}
                        onChange={(e) => onFieldChange('tagsText', e.target.value)}
                        placeholder="e.g. reflection, work"
                        className={inputClass(false)}
                      />
                    </div>
                  </div>

                  <div>
                    <span className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Mood (optional)
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {MOOD_KEYS.map((key) => {
                        const active = fields.mood === key;
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => onFieldChange('mood', active ? '' : key)}
                            aria-pressed={active}
                            className={`rounded-full px-2.5 py-1 text-[11px] font-medium ring-1 ring-inset transition ${
                              active
                                ? MOOD_META[key].className
                                : 'bg-white text-slate-500 ring-slate-200 hover:bg-slate-50 dark:bg-[#0d1526] dark:text-slate-400 dark:ring-slate-700 dark:hover:bg-slate-800'
                            }`}
                          >
                            {MOOD_META[key].label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={onCancel}
              disabled={saving}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <X className="h-3.5 w-3.5" />
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || !selectedIntent}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-indigo-600 px-4 text-xs font-medium text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-indigo-500 dark:hover:bg-indigo-400"
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5" />
              )}
              <span>{saving ? 'Saving…' : 'Confirm & Save'}</span>
            </button>
          </div>
        </form>
      </CardBody>
    </Card>
  );
}
