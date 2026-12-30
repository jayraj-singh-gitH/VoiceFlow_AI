export const PRIORITY_META = {
  low: {
    label: 'Low',
    className:
      'bg-slate-100 text-slate-600 ring-slate-200/80 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700',
  },
  medium: {
    label: 'Medium',
    className:
      'bg-sky-50 text-sky-700 ring-sky-200/80 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-500/25',
  },
  high: {
    label: 'High',
    className:
      'bg-amber-50 text-amber-700 ring-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/25',
  },
  urgent: {
    label: 'Urgent',
    className:
      'bg-rose-50 text-rose-700 ring-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/25',
  },
};

export const TASK_STATUS_META = {
  pending: {
    label: 'Pending',
    className:
      'bg-slate-100 text-slate-700 ring-slate-200/80 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700',
  },
  in_progress: {
    label: 'In Progress',
    className:
      'bg-indigo-50 text-indigo-700 ring-indigo-200/80 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-500/25',
  },
  completed: {
    label: 'Completed',
    className:
      'bg-emerald-50 text-emerald-700 ring-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/25',
  },
};

export const MOOD_META = {
  happy: {
    label: 'Happy',
    className:
      'bg-amber-50 text-amber-700 ring-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/25',
  },
  productive: {
    label: 'Productive',
    className:
      'bg-indigo-50 text-indigo-700 ring-indigo-200/80 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-500/25',
  },
  neutral: {
    label: 'Neutral',
    className:
      'bg-slate-100 text-slate-600 ring-slate-200/80 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700',
  },
  stressed: {
    label: 'Stressed',
    className:
      'bg-rose-50 text-rose-700 ring-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/25',
  },
  sad: {
    label: 'Sad',
    className:
      'bg-slate-100 text-slate-600 ring-slate-200/80 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700',
  },
  grateful: {
    label: 'Grateful',
    className:
      'bg-emerald-50 text-emerald-700 ring-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/25',
  },
};

export const REMINDER_STATUS_META = {
  pending: {
    label: 'Pending',
    className:
      'bg-amber-50 text-amber-700 ring-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/25',
  },
  completed: {
    label: 'Completed',
    className:
      'bg-emerald-50 text-emerald-700 ring-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/25',
  },
  dismissed: {
    label: 'Dismissed',
    className:
      'bg-slate-100 text-slate-600 ring-slate-200/80 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700',
  },
};

export function Badge({ label, className = 'bg-slate-100 text-slate-600 ring-slate-200/80' }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${className}`}
    >
      {label}
    </span>
  );
}
