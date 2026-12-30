import { ArrowRight, MessageSquareText, RotateCcw } from 'lucide-react';
import { Card, CardBody, CardHeader } from '../ui/Card.jsx';

export function TranscriptPanel({
  listening,
  interimTranscript,
  finalTranscript,
  source,
  onInterpret,
  onClear,
  onRetry,
  canRetry,
}) {
  const displayText = finalTranscript || interimTranscript;
  const hasFinal = Boolean(finalTranscript?.trim());

  if (!listening && !displayText) {
    return null;
  }

  return (
    <Card>
      <CardHeader
        title={listening ? 'Live transcript' : 'Recognised text'}
        description={
          source === 'text'
            ? 'Entered manually'
            : 'Captured via browser Web Speech API'
        }
        action={
          !listening && (
            <div className="flex items-center gap-1.5">
              {canRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <RotateCcw className="h-3 w-3" />
                  Retry
                </button>
              )}
              <button
                type="button"
                onClick={onClear}
                className="h-7 rounded-md px-2 text-[11px] font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                Clear
              </button>
            </div>
          )
        }
      />
      <CardBody className="space-y-4">
        <div className="flex items-start gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-[#0d1526]">
          <MessageSquareText className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500 dark:text-indigo-400" />
          <p
            className={`text-sm leading-relaxed ${
              !hasFinal && interimTranscript
                ? 'italic text-slate-500 dark:text-slate-400'
                : 'font-medium text-slate-900 dark:text-slate-100'
            }`}
          >
            {displayText}
          </p>
        </div>

        {!listening && hasFinal && onInterpret && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={onInterpret}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 text-xs font-medium text-white shadow-xs transition hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
            >
              <span>Interpret command</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </CardBody>
    </Card>
  );
}
