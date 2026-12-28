import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Bell,
  BellOff,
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
import { formatDateTime } from '../utils/date.js';

const VIEW_TABS = [
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'overdue', label: 'Overdue' },
  { id: 'completed', label: 'Completed' },
  { id: 'dismissed', label: 'Dismissed' },
  { id: 'all', label: 'All' },
];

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

  return (
    <div className="animate-fade-in space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Reminders</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Track upcoming and overdue reminders, optionally linked to your tasks.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingReminder(null);
            setModalOpen(true);
          }}
          className="inline-flex w-fit items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white shadow-xs transition hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          New Reminder
        </button>
      </div>

      {/* Honest notification delivery note */}
      <div className="flex items-start gap-2.5 rounded-xl border border-zinc-200 bg-zinc-50/90 px-4 py-3 text-xs leading-relaxed text-zinc-600">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />
        <p>
          Reminders are saved and classified as upcoming or overdue in MongoDB. Automated push,
          email, or browser notification delivery is not yet implemented and is planned as a future
          integration.
        </p>
      </div>

      {/* View tabs */}
      <div className="flex items-center gap-1 overflow-x-auto border-b border-zinc-200 pb-px">
        {VIEW_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setView(tab.id)}
            className={`whitespace-nowrap border-b-2 px-3 py-2 text-xs font-medium transition ${
              view === tab.id
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-zinc-500 hover:border-zinc-300 hover:text-zinc-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search reminders..."
            aria-label="Search reminders"
            className="block w-full rounded-lg border border-zinc-200 bg-white py-2 pr-3 pl-9 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <div className="flex items-center gap-2">
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            aria-label="Filter by date"
            className="rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs text-zinc-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          {dateFilter && (
            <button
              type="button"
              onClick={() => setDateFilter('')}
              className="rounded-lg px-2.5 py-2 text-xs font-medium text-indigo-600 hover:bg-indigo-50"
            >
              Clear date
            </button>
          )}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700"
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

      {/* List */}
      <Card>
        {loading ? (
          <div className="divide-y divide-zinc-100">
            {[1, 2, 3].map((row) => (
              <div key={row} className="flex items-center gap-3 px-5 py-4">
                <div className="h-8 w-8 animate-pulse rounded-lg bg-zinc-100" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-1/3 animate-pulse rounded bg-zinc-100" />
                  <div className="h-3 w-1/4 animate-pulse rounded bg-zinc-100" />
                </div>
              </div>
            ))}
          </div>
        ) : reminders.length === 0 ? (
          <EmptyState
            icon={Bell}
            title={`No ${view === 'all' ? '' : `${view} `}reminders`}
            description="Create a reminder to keep important follow-ups and deadlines visible on your dashboard."
            action={
              <button
                type="button"
                onClick={() => {
                  setEditingReminder(null);
                  setModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white shadow-xs hover:bg-indigo-700"
              >
                <Plus className="h-3.5 w-3.5" />
                Create reminder
              </button>
            }
          />
        ) : (
          <ul className="divide-y divide-zinc-100">
            {reminders.map((reminder) => {
              const isOverdue =
                reminder.status === 'pending' &&
                new Date(reminder.scheduledAt).getTime() < Date.now();
              const statusMeta =
                REMINDER_STATUS_META[reminder.status] || REMINDER_STATUS_META.pending;

              return (
                <li
                  key={reminder.id}
                  className="flex flex-col gap-3 px-4 py-3.5 transition hover:bg-zinc-50/70 sm:flex-row sm:items-center sm:px-5"
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <div
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                        isOverdue
                          ? 'bg-rose-50 text-rose-600'
                          : reminder.status === 'completed'
                            ? 'bg-emerald-50 text-emerald-600'
                            : 'bg-indigo-50 text-indigo-600'
                      }`}
                    >
                      <Bell className="h-4 w-4" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p
                          className={`truncate text-sm font-medium ${
                            reminder.status === 'completed' || reminder.status === 'dismissed'
                              ? 'text-zinc-400 line-through'
                              : 'text-zinc-900'
                          }`}
                        >
                          {reminder.title}
                        </p>
                        {isOverdue && (
                          <Badge
                            label="Overdue"
                            className="bg-rose-50 text-rose-700 ring-rose-200/80"
                          />
                        )}
                        <Badge label={statusMeta.label} className={statusMeta.className} />
                      </div>

                      {reminder.description && (
                        <p className="mt-0.5 line-clamp-1 text-xs text-zinc-500">
                          {reminder.description}
                        </p>
                      )}

                      <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] text-zinc-500">
                        <span
                          className={`inline-flex items-center gap-1 ${
                            isOverdue ? 'font-medium text-rose-600' : ''
                          }`}
                        >
                          <Clock className="h-3 w-3" />
                          {formatDateTime(reminder.scheduledAt, reminder.timezone || timezone)}
                        </span>
                        {reminder.relatedTask?.title && (
                          <span className="inline-flex items-center gap-1 text-indigo-600">
                            <Link2 className="h-3 w-3" />
                            {reminder.relatedTask.title}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5 pl-11 sm:pl-0">
                    {reminder.status === 'pending' && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleStatusChange(reminder, 'completed')}
                          disabled={mutatingId === reminder.id}
                          title="Mark completed"
                          className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-emerald-50 hover:text-emerald-600"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStatusChange(reminder, 'dismissed')}
                          disabled={mutatingId === reminder.id}
                          title="Dismiss"
                          className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700"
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
                      className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(reminder)}
                      aria-label={`Delete ${reminder.title}`}
                      className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-rose-50 hover:text-rose-600"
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
