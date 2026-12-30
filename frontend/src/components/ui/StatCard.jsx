export function StatCard({ label, value = '—', note, icon: Icon, tone = 'zinc' }) {
  const toneClasses = {
    zinc: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
    emerald:
      'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400',
    amber: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400',
    rose: 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400',
    indigo: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400',
  };

  return (
    <div className="group rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition duration-150 hover:border-slate-300 dark:border-slate-800 dark:bg-[#111a2e] dark:hover:border-slate-700">
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">
          {label}
        </span>
        {Icon && (
          <div
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition ${
              toneClasses[tone] || toneClasses.zinc
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
          </div>
        )}
      </div>

      <p className="mt-2.5 text-2xl font-semibold tracking-tight tabular-nums text-slate-900 dark:text-white">
        {value}
      </p>
      {note && (
        <p className="mt-1 truncate text-[11px] text-slate-500 dark:text-slate-400">{note}</p>
      )}
    </div>
  );
}
