import { Link } from 'react-router-dom';
import { ArrowLeft, Clock } from 'lucide-react';
import { Card } from './Card.jsx';

export function PhasePlaceholder({ icon: Icon, title, phaseLabel, description, plannedFeatures }) {
  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700 ring-1 ring-inset ring-indigo-200/80">
            <Clock className="h-3 w-3" />
            Planned for {phaseLabel}
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">{title}</h1>
          <p className="mt-1 max-w-2xl text-sm text-zinc-500">{description}</p>
        </div>

        <Link
          to="/app"
          className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 shadow-xs transition hover:bg-zinc-50"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Dashboard
        </Link>
      </div>

      <Card className="p-6 sm:p-8">
        <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
          {Icon && (
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 text-zinc-600">
              <Icon className="h-6 w-6" />
            </div>
          )}
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-zinc-900">
              Module awaiting {phaseLabel} implementation
            </h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-zinc-500">
              This route is wired into the authenticated application shell so navigation is ready.
              Backend endpoints, database persistence, and live data will be connected in{' '}
              {phaseLabel} — no mock records are shown here.
            </p>
          </div>
        </div>

        {plannedFeatures?.length > 0 && (
          <div className="mt-6 border-t border-zinc-100 pt-5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Upcoming capabilities
            </h3>
            <ul className="mt-3 grid gap-2.5 text-sm text-zinc-600 sm:grid-cols-2">
              {plannedFeatures.map((feature) => (
                <li key={feature} className="flex items-start gap-2.5">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Card>
    </div>
  );
}
