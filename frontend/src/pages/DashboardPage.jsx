import { Link, useOutletContext } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Bell,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Clock,
  Database,
  Info,
  ListTodo,
  Mic,
  Plus,
  RefreshCw,
  Server,
} from 'lucide-react';
import { Card, CardBody, CardHeader } from '../components/ui/Card.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { StatCard } from '../components/ui/StatCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatFullDate, getFirstName, getGreeting } from '../utils/date.js';

export function DashboardPage() {
  const { user } = useAuth();
  const outlet = useOutletContext() || {};
  const apiHealth = outlet.apiHealth || {
    loading: false,
    ok: false,
    dbState: 'unknown',
    error: null,
    data: null,
  };
  const reloadHealth = outlet.reloadHealth;

  const timezone = user?.timezone || 'UTC';
  const greeting = getGreeting(timezone);
  const formattedDate = formatFullDate(timezone);
  const firstName = getFirstName(user?.name);

  const quickActions = [
    {
      label: 'Voice Assistant',
      to: '/app/voice',
      icon: Mic,
      primary: true,
      note: 'Phase 5',
    },
    {
      label: 'New Task',
      to: '/app/tasks',
      icon: Plus,
      note: 'Phase 4',
    },
    {
      label: 'New Journal Entry',
      to: '/app/journal',
      icon: BookOpen,
      note: 'Phase 4',
    },
    {
      label: 'Set Reminder',
      to: '/app/reminders',
      icon: Bell,
      note: 'Phase 4',
    },
  ];

  return (
    <div className="animate-fade-in space-y-6">
      {/* Header & Greeting */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-zinc-500">
            {formattedDate} &middot; <span className="font-mono text-[11px]">{timezone}</span>
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl">
            {greeting}, {firstName}
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Your workspace overview — ready for live task, reminder, and journal sync.
          </p>
        </div>

        {/* Quick actions */}
        <div className="flex flex-wrap items-center gap-2">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.label}
                to={action.to}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition ${
                  action.primary
                    ? 'bg-indigo-600 text-white shadow-xs hover:bg-indigo-700'
                    : 'border border-zinc-200 bg-white text-zinc-700 shadow-xs hover:bg-zinc-50 hover:text-zinc-900'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{action.label}</span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Honest status notice */}
      <div className="flex items-start gap-2.5 rounded-xl border border-indigo-200/70 bg-indigo-50/60 px-4 py-3 text-xs leading-relaxed text-indigo-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
        <p>
          <span className="font-semibold">Awaiting Phase 4 integration:</span> Task, reminder, and
          journal backend endpoints are not connected yet. Metrics below display{' '}
          <span className="font-mono">—</span> instead of placeholder or fabricated numbers.
        </p>
      </div>

      {/* Overview metric cards */}
      <section aria-label="Productivity overview" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total tasks"
          value="—"
          note="Awaiting Phase 4 tasks API"
          icon={ListTodo}
          tone="indigo"
        />
        <StatCard
          label="Completed"
          value="—"
          note="Awaiting Phase 4 tasks API"
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          label="Pending"
          value="—"
          note="Awaiting Phase 4 tasks API"
          icon={Clock}
          tone="amber"
        />
        <StatCard
          label="Overdue"
          value="—"
          note="Awaiting Phase 4 tasks API"
          icon={AlertCircle}
          tone="rose"
        />
      </section>

      {/* Main bento grid */}
      <section className="grid gap-4 lg:grid-cols-3">
        {/* Today's schedule */}
        <Card className="lg:col-span-2">
          <CardHeader
            title="Today's Schedule"
            description="Tasks and deadlines scheduled for today"
            action={
              <Link
                to="/app/tasks"
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 transition hover:text-indigo-700"
              >
                View tasks
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          <EmptyState
            icon={CalendarClock}
            title="No tasks scheduled yet"
            description="Once Phase 4 task management is enabled, tasks due today will appear here in chronological order based on your timezone."
            action={
              <Link
                to="/app/tasks"
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 shadow-xs transition hover:bg-zinc-50"
              >
                Preview Tasks module
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
        </Card>

        {/* Upcoming reminders */}
        <Card>
          <CardHeader
            title="Upcoming Reminders"
            description="Scheduled notifications"
            action={
              <Link
                to="/app/reminders"
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 transition hover:text-indigo-700"
              >
                Manage
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          <EmptyState
            icon={Bell}
            title="No upcoming reminders"
            description="Reminders created manually or by voice command will show here starting in Phase 4."
            compact
          />
        </Card>
      </section>

      {/* Lower grid: Recent activity & live system health */}
      <section className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Recent Activity"
            description="Latest updates across your tasks and journal entries"
            action={
              <Link
                to="/app/journal"
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 transition hover:text-indigo-700"
              >
                Open journal
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          <EmptyState
            icon={Activity}
            title="Your activity timeline is empty"
            description="Once you start creating tasks and journal entries in Phase 4, your recent updates will be listed here."
            compact
          />
        </Card>

        <Card>
          <CardHeader
            title="System Status"
            description="Live backend & database health"
            action={
              reloadHealth && (
                <button
                  type="button"
                  onClick={reloadHealth}
                  disabled={apiHealth.loading}
                  aria-label="Refresh system status"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-zinc-200 bg-white text-zinc-500 transition hover:bg-zinc-50 hover:text-zinc-900 disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${apiHealth.loading ? 'animate-spin' : ''}`} />
                </button>
              )
            }
          />
          <CardBody className="space-y-3">
            {apiHealth.loading ? (
              <div className="space-y-2.5">
                <div className="h-9 animate-pulse rounded-lg bg-zinc-100" />
                <div className="h-9 animate-pulse rounded-lg bg-zinc-100" />
              </div>
            ) : apiHealth.error ? (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700">
                {apiHealth.error}
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between rounded-lg border border-zinc-100 bg-zinc-50/70 px-3 py-2.5 text-xs">
                  <span className="flex items-center gap-2 font-medium text-zinc-700">
                    <Server className="h-3.5 w-3.5 text-zinc-400" />
                    Express API
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 font-medium ${
                      apiHealth.ok ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        apiHealth.ok ? 'bg-emerald-500' : 'bg-rose-500'
                      }`}
                    />
                    {apiHealth.ok ? 'Online' : 'Offline'}
                  </span>
                </div>

                <div className="flex items-center justify-between rounded-lg border border-zinc-100 bg-zinc-50/70 px-3 py-2.5 text-xs">
                  <span className="flex items-center gap-2 font-medium text-zinc-700">
                    <Database className="h-3.5 w-3.5 text-zinc-400" />
                    MongoDB
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 font-medium capitalize ${
                      apiHealth.dbState === 'connected' ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        apiHealth.dbState === 'connected' ? 'bg-emerald-500' : 'bg-amber-500'
                      }`}
                    />
                    {apiHealth.dbState}
                  </span>
                </div>

                {apiHealth.data?.uptimeSeconds !== undefined && (
                  <p className="text-[11px] text-zinc-400">
                    Environment: <span className="font-mono">{apiHealth.data.environment}</span>{' '}
                    &middot; Uptime:{' '}
                    <span className="font-mono">{apiHealth.data.uptimeSeconds}s</span>
                  </p>
                )}
              </>
            )}
          </CardBody>
        </Card>
      </section>
    </div>
  );
}
