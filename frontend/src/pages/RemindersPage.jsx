import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Bell,
  BellOff,
  Calendar,
  CheckCircle2,
  Clock,
  Info,
  Link2,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { ReminderFormModal } from '../components/reminders/ReminderFormModal.jsx';
import { Badge, REMINDER_STATUS_META } from '../components/ui/Badge.jsx';
import { Card } from '../components/ui/Card.jsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { extractApiError } from '../services/api.js';
import {
  createReminder,
  deleteReminder,
  listReminders,
  updateReminder,
} from '../services/reminder.service.js';
import { listTasks } from '../services/task.service.js';
import { formatDateShort } from '../utils/date.js';

const VIEW_TABS = [
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'overdue', label: 'Overdue' },
  { id: 'completed', label: 'Completed' },
  { id: 'dismissed', label: 'Dismissed' },
  { id: 'all', label: 'All' },
];

const EMPTY_VIEW_COPY = {
  upcoming: {
    title: 'No upcoming reminders',
    description: 'Create a reminder to keep important follow-ups and deadlines visible.',
  },
  overdue: {
    title: "You're all caught up",
    description: 'No pending reminders have passed their scheduled time.',
  },
  completed: {
    title: 'No completed reminders yet',
    description: 'Reminders you mark as completed will appear here.',
  },
  dismissed: {
    title: 'No dismissed reminders',
    description: 'Dismissed reminders are kept here for your reference.',
  },
  all: {
    title: 'No reminders yet',
    description: 'Schedule your first reminder and optionally link it to a task.',
  },
};

const formatTimeOnly = (value, timezone) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  try {
    return new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      timeZone: timezone || 'UTC',
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      timeZone: 'UTC',
    }).format(date);
  }
};

export function RemindersPage() {
  const { user } = useAuth();
  const toast = useToast();
  const timezone = user?.timezone || 'UTC';

  const [view, setView] = useState('upcoming');
  const [dateFilter, setDateFilter] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [reminders, setReminders] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingReminder, setEditingReminder] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [mutatingId, setMutatingId] = useState(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(searchInput.trim()), 280);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadReminders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {
        view,
        sortOrder: view === 'completed' || view === 'dismissed' ? 'desc' : 'asc',
        limit: 50,
      };
      if (dateFilter) params.date = dateFilter;
      if (debouncedSearch) params.search = debouncedSearch;

      const data = await listReminders(params);
      setReminders(data.reminders || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load reminders.'));
    } finally {
      setLoading(false);
    }
  }, [view, dateFilter, debouncedSearch]);

  const loadLinkableTasks = useCallback(async () => {
    try {
      const data = await listTasks({ view: 'all', limit: 100 });
      setTasks(data.tasks || []);
    } catch {
      // Non-blocking: reminder creation still works without task linking.
    }
  }, []);

  useEffect(() => {
    loadReminders();
  }, [loadReminders]);

  useEffect(() => {
    loadLinkableTasks();
  }, [loadLinkableTasks]);

  const handleSaveReminder = async (payload) => {
    if (editingReminder) {
      await updateReminder(editingReminder.id, payload);
      toast.success('Reminder updated.');
    } else {
      await createReminder(payload);
      toast.success('Reminder created.');
    }
    setEditingReminder(null);
    await loadReminders();
  };

  const handleStatusChange = async (reminder, status) => {
    setMutatingId(reminder.id);
    try {
      await updateReminder(reminder.id, { status });
      toast.success(`Reminder marked ${status}.`);
      await loadReminders();
    } catch (err) {
      toast.error(extractApiError(err, 'Could not update reminder.'));
    } finally {
      setMutatingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteReminder(deleteTarget.id);
      toast.success('Reminder deleted.');
      setDeleteTarget(null);
      await loadReminders();
    } catch (err) {
      toast.error(extractApiError(err, 'Could not delete reminder.'));
    } finally {
      setDeleting(false);
    }
  };

  const hasFilters = Boolean(dateFilter || debouncedSearch);
  const emptyCopy = hasFilters
    ? {
        title: 'No matching reminders',
        description: 'Try adjusting your search query or date filter.',
      }
    : EMPTY_VIEW_COPY[view] || EMPTY_VIEW_COPY.all;

  return (
    <div className="animate-fade-in space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Reminders
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Keep track of important follow-ups, deadlines and scheduled tasks.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingReminder(null);
            setModalOpen(true);
          }}
          className="inline-flex h-9 w-fit items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 text-xs font-medium text-white shadow-xs transition hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
        >
          <Plus className="h-4 w-4" />
          <span>New Reminder</span>
        </button>
      </div>

      {/* Compact informational notice */}
      <div className="flex items-center gap-2 rounded-lg border border-slate-200/80 bg-slate-50/80 px-3.5 py-2 text-xs text-slate-600 dark:border-slate-800 dark:bg-[#0d1526] dark:text-slate-400">
        <Info className="h-3.5 w-3.5 shrink-0 text-indigo-500 dark:text-indigo-400" />
        <p>
          Reminders are stored in your workspace and organised by schedule and status. Automatic
          notifications are planned for a future release.
        </p>
      </div>

      {/* View tabs */}
      <div className="flex items-center gap-1 overflow-x-auto border-b border-slate-200 pb-px dark:border-slate-800">
        {VIEW_TABS.map((tab) => {
          const active = view === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setView(tab.id)}
              className={`whitespace-nowrap border-b-2 px-3 py-2 text-xs font-medium transition ${
                active
                  ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400'
                  : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800 dark:text-slate-400 dark:hover:border-slate-700 dark:hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Search & date filter toolbar */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search reminders..."
            aria-label="Search reminders"
            className="block h-9 w-full rounded-lg border border-slate-200 bg-white pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 transition hover:border-slate-300 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-[#111a2e] dark:text-slate-100 dark:placeholder:text-slate-500 dark:hover:border-slate-600 dark:focus:border-indigo-400 dark:focus:ring-indigo-400/20"
          />
        </div>

        <div className="flex items-center gap-2">
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            aria-label="Filter by date"
            className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700 transition hover:border-slate-300 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-[#111a2e] dark:text-slate-200 dark:hover:border-slate-600 dark:focus:border-indigo-400 dark:focus:ring-indigo-400/20"
          />
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setDateFilter('');
                setSearchInput('');
                setDebouncedSearch('');
              }}
              className="h-9 rounded-lg px-2.5 text-xs font-medium text-indigo-600 transition hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-500/10"
            >
              Reset
            </button>
          )}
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
          <button type="button" onClick={loadReminders} className="font-medium underline">
            Retry
          </button>
        </div>
      )}

      {/* Reminder list */}
      <Card>
        {loading ? (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {[1, 2, 3].map((row) => (
              <div key={row} className="flex items-center gap-3 px-5 py-3.5">
                <div className="h-8 w-8 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-1/3 animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
                  <div className="h-3 w-1/4 animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
                </div>
              </div>
            ))}
          </div>
        ) : reminders.length === 0 ? (
          <EmptyState
            icon={view === 'overdue' && !hasFilters ? CheckCircle2 : Bell}
            title={emptyCopy.title}
            description={emptyCopy.description}
            action={
              hasFilters ? (
                <button
                  type="button"
                  onClick={() => {
                    setDateFilter('');
                    setSearchInput('');
                    setDebouncedSearch('');
                  }}
                  className="h-8 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Clear filters
                </button>
              ) : (
                (view === 'upcoming' || view === 'all') && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingReminder(null);
                      setModalOpen(true);
                    }}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 text-xs font-medium text-white shadow-xs transition hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Create reminder
                  </button>
                )
              )
            }
          />
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {reminders.map((reminder) => {
              const isOverdue =
                reminder.status === 'pending' &&
                new Date(reminder.scheduledAt).getTime() < Date.now();
              const isMuted = reminder.status === 'completed' || reminder.status === 'dismissed';
              const statusMeta =
                REMINDER_STATUS_META[reminder.status] || REMINDER_STATUS_META.pending;
              const displayTz = reminder.timezone || timezone;

              return (
                <li
                  key={reminder.id}
                  className="flex flex-col gap-2.5 px-4 py-3.5 transition hover:bg-slate-50/70 sm:flex-row sm:items-center sm:px-5 dark:hover:bg-slate-800/40"
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <div
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                        isOverdue
                          ? 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400'
                          : reminder.status === 'completed'
                            ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400'
                            : reminder.status === 'dismissed'
                              ? 'bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500'
                              : 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400'
                      }`}
                    >
                      {reminder.status === 'dismissed' ? (
                        <BellOff className="h-4 w-4" />
                      ) : reminder.status === 'completed' ? (
                        <CheckCircle2 className="h-4 w-4" />
                      ) : (
                        <Bell className="h-4 w-4" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p
                          className={`truncate text-sm font-medium ${
                            isMuted
                              ? 'text-slate-500 line-through decoration-slate-400 dark:text-slate-400 dark:decoration-slate-500'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {reminder.title}
                        </p>
                        {isOverdue ? (
                          <Badge
                            label="Overdue"
                            className="bg-rose-50 text-rose-700 ring-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/25"
                          />
                        ) : (
                          <Badge label={statusMeta.label} className={statusMeta.className} />
                        )}
                      </div>

                      {reminder.description && (
                        <p className="mt-0.5 line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
                          {reminder.description}
                        </p>
                      )}

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                        <span
                          className={`inline-flex items-center gap-1 ${
                            isOverdue ? 'font-medium text-rose-600 dark:text-rose-400' : ''
                          }`}
                        >
                          <Calendar className="h-3 w-3" />
                          {formatDateShort(reminder.scheduledAt, displayTz)}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 ${
                            isOverdue ? 'font-medium text-rose-600 dark:text-rose-400' : ''
                          }`}
                        >
                          <Clock className="h-3 w-3" />
                          {formatTimeOnly(reminder.scheduledAt, displayTz)}
                        </span>
                        {reminder.relatedTask?.title && (
                          <span className="inline-flex min-w-0 items-center gap-1 text-indigo-600 dark:text-indigo-400">
                            <Link2 className="h-3 w-3 shrink-0" />
                            <span className="truncate">{reminder.relatedTask.title}</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-0.5 pl-11 sm:pl-0">
                    {reminder.status === 'pending' && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleStatusChange(reminder, 'completed')}
                          disabled={mutatingId === reminder.id}
                          title="Mark completed"
                          aria-label={`Mark ${reminder.title} completed`}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-emerald-50 hover:text-emerald-600 disabled:opacity-50 dark:text-slate-500 dark:hover:bg-emerald-500/15 dark:hover:text-emerald-400"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStatusChange(reminder, 'dismissed')}
                          disabled={mutatingId === reminder.id}
                          title="Dismiss reminder"
                          aria-label={`Dismiss ${reminder.title}`}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                        >
                          <BellOff className="h-4 w-4" />
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setEditingReminder(reminder);
                        setModalOpen(true);
                      }}
                      aria-label={`Edit ${reminder.title}`}
                      title="Edit reminder"
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(reminder)}
                      aria-label={`Delete ${reminder.title}`}
                      title="Delete reminder"
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:text-slate-500 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <ReminderFormModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingReminder(null);
        }}
        onSubmit={handleSaveReminder}
        initialReminder={editingReminder}
        tasks={tasks}
        timezone={timezone}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete reminder?"
        description={
          deleteTarget
            ? `Are you sure you want to permanently delete "${deleteTarget.title}"?`
            : ''
        }
        loading={deleting}
      />
    </div>
  );
}
