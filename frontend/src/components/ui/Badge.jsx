export const PRIORITY_META = {
  low: { label: 'Low', className: 'bg-zinc-100 text-zinc-600 ring-zinc-200/80' },
  medium: { label: 'Medium', className: 'bg-sky-50 text-sky-700 ring-sky-200/80' },
  high: { label: 'High', className: 'bg-amber-50 text-amber-700 ring-amber-200/80' },
  urgent: { label: 'Urgent', className: 'bg-rose-50 text-rose-700 ring-rose-200/80' },
};

export const TASK_STATUS_META = {
  pending: { label: 'Pending', className: 'bg-zinc-100 text-zinc-700 ring-zinc-200/80' },
  in_progress: { label: 'In Progress', className: 'bg-indigo-50 text-indigo-700 ring-indigo-200/80' },
  completed: { label: 'Completed', className: 'bg-emerald-50 text-emerald-700 ring-emerald-200/80' },
};

export const MOOD_META = {
  happy: { label: 'Happy', className: 'bg-amber-50 text-amber-700 ring-amber-200/80' },
  productive: { label: 'Productive', className: 'bg-indigo-50 text-indigo-700 ring-indigo-200/80' },
  neutral: { label: 'Neutral', className: 'bg-zinc-100 text-zinc-600 ring-zinc-200/80' },
  stressed: { label: 'Stressed', className: 'bg-rose-50 text-rose-700 ring-rose-200/80' },
  sad: { label: 'Sad', className: 'bg-slate-100 text-slate-600 ring-slate-200/80' },
  grateful: { label: 'Grateful', className: 'bg-emerald-50 text-emerald-700 ring-emerald-200/80' },
};

export const REMINDER_STATUS_META = {
  pending: { label: 'Pending', className: 'bg-amber-50 text-amber-700 ring-amber-200/80' },
  completed: { label: 'Completed', className: 'bg-emerald-50 text-emerald-700 ring-emerald-200/80' },
  dismissed: { label: 'Dismissed', className: 'bg-zinc-100 text-zinc-600 ring-zinc-200/80' },
};

export function Badge({ label, className = 'bg-zinc-100 text-zinc-600 ring-zinc-200/80' }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${className}`}
    >
      {label}
    </span>
  );
}
