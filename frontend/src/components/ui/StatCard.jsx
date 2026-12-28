export function StatCard({ label, value = '—', note, icon: Icon, tone = 'zinc' }) {
  const toneClasses = {
    zinc: 'bg-zinc-100 text-zinc-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    rose: 'bg-rose-50 text-rose-600',
    indigo: 'bg-indigo-50 text-indigo-600',
  };

  return (
    <div className="group rounded-xl border border-zinc-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition duration-150 hover:border-zinc-300 hover:shadow-xs">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-medium text-zinc-500">{label}</span>
        {Icon && (
          <div
            className={`flex h-8 w-8 items-center justify-center rounded-lg transition ${
              toneClasses[tone] || toneClasses.zinc
            }`}
          >
            <Icon className="h-4 w-4" />
          </div>
        )}
      </div>

      <p className="mt-3 text-2xl font-semibold tracking-tight text-zinc-900">{value}</p>
      {note && <p className="mt-1 text-xs text-zinc-400">{note}</p>}
    </div>
  );
}
