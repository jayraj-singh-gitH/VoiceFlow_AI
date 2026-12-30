import { useCallback, useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Bell,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Circle,
  Clock,
  Database,
  Link2,
  ListTodo,
  Mic,
  Plus,
  RefreshCw,
  Server,
} from 'lucide-react';
import {
  Badge,
  MOOD_META,
  PRIORITY_META,
  REMINDER_STATUS_META,
  TASK_STATUS_META,
} from '../components/ui/Badge.jsx';
import { Card, CardBody, CardHeader } from '../components/ui/Card.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { StatCard } from '../components/ui/StatCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { extractApiError } from '../services/api.js';
import { getDashboardOverview } from '../services/dashboard.service.js';
import { updateTaskStatus } from '../services/task.service.js';
import {
  formatDateShort,
  formatDateTime,
  formatFullDate,
  getFirstName,
  getGreeting,
  isTaskOverdueInTz,
} from '../utils/date.js';

export function DashboardPage() {
  const { user } = useAuth();
  const toast = useToast();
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

  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [togglingId, setTogglingId] = useState(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getDashboardOverview();
      setOverview(data);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load dashboard overview.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleToggleTask = async (task) => {
    const nextStatus = task.status === 'completed' ? 'pending' : 'completed';
    setTogglingId(task.id);
    try {
      await updateTaskStatus(task.id, nextStatus);
      toast.success(nextStatus === 'completed' ? 'Task completed.' : 'Task reopened.');
      await loadOverview();
    } catch (err) {
      toast.error(extractApiError(err, 'Could not update task status.'));
    } finally {
      setTogglingId(null);
    }
  };

  const taskStats = overview?.stats?.tasks;
  const todaysTasks = overview?.todaysTasks || [];
  const upcomingReminders = overview?.upcomingReminders || [];
  const recentJournals = overview?.recentJournalEntries || [];

  const totalTasks = taskStats?.total ?? 0;
  const completedTasks = taskStats?.completed ?? 0;
  const pendingTasks = taskStats?.pending ?? 0;
  const overdueReminders = overview?.stats?.overdueReminders ?? 0;

  return (
    <div className="animate-fade-in space-y-5">
      {/* Welcome header */}
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {formattedDate}{' '}
            <span className="text-slate-300 dark:text-slate-600">&middot;</span>{' '}
            <span className="font-mono text-[11px]">{timezone}</span>
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            {greeting}, {firstName}
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Here&apos;s what needs your attention today.
          </p>
        </div>

        {/* Compact quick actions */}
        <div className="flex flex-wrap items-center gap-2 md:flex-nowrap">
          <Link
            to="/app/voice"
            title="Open Voiceflow AI"
            className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg bg-indigo-600 px-3 text-xs font-medium text-white shadow-xs transition hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
          >
            <Mic className="h-3.5 w-3.5" />
            <span>Voiceflow AI</span>
          </Link>

          <Link
            to="/app/tasks"
            className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 shadow-xs transition hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <Plus className="h-3.5 w-3.5 text-slate-400" />
            <span>Tasks</span>
          </Link>

          <Link
            to="/app/journal"
            className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 shadow-xs transition hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <BookOpen className="h-3.5 w-3.5 text-slate-400" />
            <span>Journal</span>
          </Link>

          <Link
            to="/app/reminders"
            className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 shadow-xs transition hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <Bell className="h-3.5 w-3.5 text-slate-400" />
            <span>Reminders</span>
          </Link>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
        >
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </span>
          <button type="button" onClick={loadOverview} className="font-medium underline">
            Retry
          </button>
        </div>
      )}

      {/* Statistics row — 4 compact cards */}
      <section
        aria-label="Productivity overview"
        className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4"
      >
        <StatCard
          label="Total tasks"
          value={loading ? '—' : totalTasks}
          note={
            loading
              ? 'Loading...'
              : totalTasks === 0
                ? 'No tasks created yet'
                : `${taskStats?.dueToday ?? 0} scheduled today`
          }
          icon={ListTodo}
          tone="indigo"
        />
        <StatCard
          label="Completed tasks"
          value={loading ? '—' : completedTasks}
          note={
            loading
              ? 'Loading...'
              : `${overview?.stats?.journalEntries ?? 0} journal entries`
          }
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          label="Pending tasks"
          value={loading ? '—' : pendingTasks}
          note={
            loading
              ? 'Loading...'
              : `${taskStats?.inProgress ?? 0} in progress`
          }
          icon={Clock}
          tone="amber"
        />
        <StatCard
          label="Overdue reminders"
          value={loading ? '—' : overdueReminders}
          note={
            loading
              ? 'Loading...'
              : `${taskStats?.overdue ?? 0} overdue tasks`
          }
          icon={AlertCircle}
          tone="rose"
        />
      </section>

      {/* Main content grid: Today's Schedule + Upcoming Reminders */}
      <section className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Today's Schedule"
            description="Tasks due today in your timezone"
            action={
              <Link
                to="/app/tasks"
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 transition hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
              >
                View all
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          {loading ? (
            <div className="space-y-2.5 p-5">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-11 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800/70"
                />
              ))}
            </div>
          ) : todaysTasks.length === 0 ? (
            <EmptyState
              icon={CalendarClock}
              title="Nothing scheduled for today"
              description="Tasks assigned to today's date will appear here for quick tracking and completion."
              action={
                <Link
                  to="/app/tasks"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Open Tasks
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              }
            />
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {todaysTasks.map((task) => {
                const completed = task.status === 'completed';
                const overdue = isTaskOverdueInTz(task, timezone);
                const priority = PRIORITY_META[task.priority] || PRIORITY_META.medium;
                const statusMeta = TASK_STATUS_META[task.status] || TASK_STATUS_META.pending;

                return (
                  <li
                    key={task.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 transition hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <button
                        type="button"
                        onClick={() => handleToggleTask(task)}
                        disabled={togglingId === task.id}
                        aria-label={completed ? `Reopen ${task.title}` : `Complete ${task.title}`}
                        className="shrink-0 text-slate-300 transition hover:text-indigo-600 disabled:opacity-50 dark:text-slate-600 dark:hover:text-indigo-400"
                      >
                        {completed ? (
                          <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <Circle className="h-4.5 w-4.5" />
                        )}
                      </button>

                      <div className="min-w-0">
                        <p
                          className={`truncate text-sm font-medium ${
                            completed
                              ? 'text-slate-400 line-through dark:text-slate-500'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {task.title}
                        </p>
                        {task.dueTime && (
                          <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                            <Clock className="h-3 w-3" />
                            <span>Due at {task.dueTime}</span>
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5 pl-7 sm:pl-0">
                      {overdue && (
                        <Badge
                          label="Overdue"
                          className="bg-rose-50 text-rose-700 ring-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/25"
                        />
                      )}
                      <Badge label={priority.label} className={priority.className} />
                      <Badge label={statusMeta.label} className={statusMeta.className} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        {/* Upcoming reminders */}
        <Card>
          <CardHeader
            title="Upcoming Reminders"
            description={`${overview?.stats?.upcomingReminders ?? 0} pending ahead`}
            action={
              <Link
                to="/app/reminders"
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 transition hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
              >
                Manage
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          {loading ? (
            <div className="space-y-2.5 p-5">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-12 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800/70"
                />
              ))}
            </div>
          ) : upcomingReminders.length === 0 ? (
            <EmptyState
              icon={Bell}
              title="No upcoming reminders"
              description="Schedule reminders to keep track of key follow-ups."
              compact
            />
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {upcomingReminders.map((reminder) => {
                const statusMeta =
                  REMINDER_STATUS_META[reminder.status] || REMINDER_STATUS_META.pending;
                return (
                  <li key={reminder.id} className="px-5 py-3">
                    <div className="flex items-start justify-between gap-2">
                      <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                        {reminder.title}
                      </p>
                      <Badge label={statusMeta.label} className={statusMeta.className} />
                    </div>

                    <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                      <Clock className="h-3 w-3 shrink-0" />
                      <span>
                        {formatDateTime(reminder.scheduledAt, reminder.timezone || timezone)}
                      </span>
                    </p>

                    {reminder.relatedTask?.title && (
                      <p className="mt-1 flex items-center gap-1 truncate text-[11px] text-indigo-600 dark:text-indigo-400">
                        <Link2 className="h-3 w-3 shrink-0" />
                        <span className="truncate">{reminder.relatedTask.title}</span>
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </section>

      {/* Secondary row: Recent Journal Entries & System Status */}
      <section className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Recent Journal Entries"
            description="Your latest private reflections"
            action={
              <Link
                to="/app/journal"
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 transition hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
              >
                Open journal
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          {loading ? (
            <div className="space-y-2.5 p-5">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="h-14 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800/70"
                />
              ))}
            </div>
          ) : recentJournals.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="No journal entries yet"
              description="Capture ideas, progress, and daily thoughts in your private journal."
              compact
            />
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {recentJournals.map((entry) => {
                const moodMeta = entry.mood ? MOOD_META[entry.mood] : null;
                return (
                  <li
                    key={entry.id}
                    className="px-5 py-3 transition hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                        {entry.title}
                      </p>
                      {moodMeta && <Badge label={moodMeta.label} className={moodMeta.className} />}
                    </div>
                    <p className="mt-0.5 line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
                      {entry.content}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
                      {formatDateShort(entry.entryDate, timezone)}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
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
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${apiHealth.loading ? 'animate-spin' : ''}`} />
                </button>
              )
            }
          />
          <CardBody className="space-y-2.5">
            {apiHealth.loading ? (
              <div className="space-y-2.5">
                <div className="h-9 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800/70" />
                <div className="h-9 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800/70" />
              </div>
            ) : apiHealth.error ? (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
                {apiHealth.error}
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50/80 px-3 py-2.5 text-xs dark:border-slate-800 dark:bg-[#0d1526]">
                  <span className="flex items-center gap-2 font-medium text-slate-700 dark:text-slate-300">
                    <Server className="h-3.5 w-3.5 text-slate-400" />
                    Express API
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 font-medium ${
                      apiHealth.ok
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-rose-700 dark:text-rose-400'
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

                <div className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50/80 px-3 py-2.5 text-xs dark:border-slate-800 dark:bg-[#0d1526]">
                  <span className="flex items-center gap-2 font-medium text-slate-700 dark:text-slate-300">
                    <Database className="h-3.5 w-3.5 text-slate-400" />
                    MongoDB
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 font-medium capitalize ${
                      apiHealth.dbState === 'connected'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-amber-700 dark:text-amber-400'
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
                  <p className="pt-0.5 text-[11px] text-slate-400 dark:text-slate-500">
                    Env: <span className="font-mono">{apiHealth.data.environment}</span>{' '}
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
