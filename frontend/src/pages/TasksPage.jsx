import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Check,
  CheckSquare,
  Clock,
  Pencil,
  Plus,
  Search,
  Tag,
  Trash2,
} from 'lucide-react';
import { TaskFormModal } from '../components/tasks/TaskFormModal.jsx';
import { Badge, PRIORITY_META, TASK_STATUS_META } from '../components/ui/Badge.jsx';
import { Card } from '../components/ui/Card.jsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { extractApiError } from '../services/api.js';
import {
  createTask,
  deleteTask,
  listTasks,
  updateTask,
  updateTaskStatus,
} from '../services/task.service.js';
import { formatDateShort, isTaskOverdueInTz } from '../utils/date.js';

const VIEW_TABS = [
  { id: 'all', label: 'All Tasks' },
  { id: 'today', label: 'Today' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'overdue', label: 'Overdue' },
  { id: 'completed', label: 'Completed' },
];

const EMPTY_VIEW_COPY = {
  all: {
    title: 'No tasks yet',
    description: 'Create your first task to start tracking deadlines and progress.',
  },
  today: {
    title: 'No tasks due today',
    description: 'Tasks scheduled for today in your timezone will appear here.',
  },
  upcoming: {
    title: 'No upcoming tasks',
    description: 'Schedule future tasks to plan ahead clearly.',
  },
  overdue: {
    title: 'No overdue tasks',
    description: 'You are caught up with all past due dates.',
  },
  completed: {
    title: 'No completed tasks yet',
    description: 'Tasks you mark as completed will be listed here.',
  },
};

export function TasksPage() {
  const { user } = useAuth();
  const toast = useToast();
  const timezone = user?.timezone || 'UTC';

  const [view, setView] = useState('all');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [sortValue, setSortValue] = useState('createdAt:desc');
  const [page, setPage] = useState(1);

  const [tasks, setTasks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 280);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [sortBy, sortOrder] = sortValue.split(':');
      const params = {
        view,
        sortBy,
        sortOrder,
        page,
        limit: 20,
      };
      if (statusFilter) params.status = statusFilter;
      if (priorityFilter) params.priority = priorityFilter;
      if (categoryFilter) params.category = categoryFilter;
      if (debouncedSearch) params.search = debouncedSearch;

      const data = await listTasks(params);
      setTasks(data.tasks || []);
      setCategories(data.categories || []);
      setPagination(data.pagination || { page: 1, total: 0, totalPages: 1 });
    } catch (err) {
      setError(extractApiError(err, 'Failed to load tasks.'));
    } finally {
      setLoading(false);
    }
  }, [view, statusFilter, priorityFilter, categoryFilter, debouncedSearch, sortValue, page]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const handleSaveTask = async (payload) => {
    if (editingTask) {
      await updateTask(editingTask.id, payload);
      toast.success('Task updated.');
    } else {
      await createTask(payload);
      toast.success('Task created.');
    }
    setEditingTask(null);
    await loadTasks();
  };

  const handleToggleComplete = async (task) => {
    const nextStatus = task.status === 'completed' ? 'pending' : 'completed';
    setTogglingId(task.id);
    try {
      await updateTaskStatus(task.id, nextStatus);
      toast.success(nextStatus === 'completed' ? 'Task completed.' : 'Task reopened.');
      await loadTasks();
    } catch (err) {
      toast.error(extractApiError(err, 'Could not update task status.'));
    } finally {
      setTogglingId(null);
    }
  };

  const handleStatusChange = async (task, nextStatus) => {
    setTogglingId(task.id);
    try {
      await updateTaskStatus(task.id, nextStatus);
      toast.success('Task status updated.');
      await loadTasks();
    } catch (err) {
      toast.error(extractApiError(err, 'Could not update task status.'));
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteTask(deleteTarget.id);
      toast.success('Task deleted.');
      setDeleteTarget(null);
      await loadTasks();
    } catch (err) {
      toast.error(extractApiError(err, 'Could not delete task.'));
    } finally {
      setDeleting(false);
    }
  };

  const openCreateModal = () => {
    setEditingTask(null);
    setModalOpen(true);
  };

  const openEditModal = (task) => {
    setEditingTask(task);
    setModalOpen(true);
  };

  const clearFilters = () => {
    setStatusFilter('');
    setPriorityFilter('');
    setCategoryFilter('');
    setSearchInput('');
    setDebouncedSearch('');
    setPage(1);
  };

  const hasFilters = Boolean(statusFilter || priorityFilter || categoryFilter || debouncedSearch);
  const emptyCopy = hasFilters
    ? {
        title: 'No matching tasks',
        description: 'No tasks match your current search or filter criteria.',
      }
    : EMPTY_VIEW_COPY[view] || EMPTY_VIEW_COPY.all;

  const selectControlClass =
    'h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition hover:border-slate-300 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-[#111a2e] dark:text-slate-200 dark:hover:border-slate-600 dark:focus:border-indigo-400 dark:focus:ring-indigo-400/20';

  return (
    <div className="animate-fade-in space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Tasks
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Organise deadlines, priorities, and progress across your workspace.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex h-9 w-fit items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 text-xs font-medium text-white shadow-xs transition hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
        >
          <Plus className="h-4 w-4" />
          <span>New Task</span>
        </button>
      </div>

      {/* View tabs */}
      <div className="flex items-center gap-1 overflow-x-auto border-b border-slate-200 pb-px dark:border-slate-800">
        {VIEW_TABS.map((tab) => {
          const active = view === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setView(tab.id);
                setPage(1);
              }}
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

      {/* Search & Filters toolbar */}
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search tasks by title or description..."
            aria-label="Search tasks"
            className="block h-9 w-full rounded-lg border border-slate-200 bg-white pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 transition hover:border-slate-300 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-[#111a2e] dark:text-slate-100 dark:placeholder:text-slate-500 dark:hover:border-slate-600 dark:focus:border-indigo-400 dark:focus:ring-indigo-400/20"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by status"
            className={selectControlClass}
          >
            <option value="">All statuses</option>
            <option value="pending">Pending</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => {
              setPriorityFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by priority"
            className={selectControlClass}
          >
            <option value="">All priorities</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          {categories.length > 0 && (
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by category"
              className={selectControlClass}
            >
              <option value="">All categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          )}

          <select
            value={sortValue}
            onChange={(e) => {
              setSortValue(e.target.value);
              setPage(1);
            }}
            aria-label="Sort tasks"
            className={selectControlClass}
          >
            <option value="createdAt:desc">Newest first</option>
            <option value="createdAt:asc">Oldest first</option>
            <option value="dueDate:asc">Due date (soonest)</option>
            <option value="dueDate:desc">Due date (latest)</option>
            <option value="priority:desc">Priority (highest)</option>
            <option value="priority:asc">Priority (lowest)</option>
          </select>

          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="h-9 rounded-lg px-2.5 text-xs font-medium text-indigo-600 transition hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-500/10"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Error */}
      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
        >
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </span>
          <button
            type="button"
            onClick={loadTasks}
            className="font-medium underline hover:opacity-80"
          >
            Retry
          </button>
        </div>
      )}

      {/* Compact task list */}
      <Card>
        {loading ? (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {[1, 2, 3, 4].map((row) => (
              <div key={row} className="flex items-center gap-3 px-5 py-3.5">
                <div className="h-4.5 w-4.5 animate-pulse rounded-md bg-slate-100 dark:bg-slate-800" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-1/3 animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
                  <div className="h-3 w-1/2 animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
                </div>
                <div className="h-5 w-16 animate-pulse rounded-full bg-slate-100 dark:bg-slate-800" />
              </div>
            ))}
          </div>
        ) : tasks.length === 0 ? (
          <EmptyState
            icon={CheckSquare}
            title={emptyCopy.title}
            description={emptyCopy.description}
            action={
              hasFilters ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="h-8 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Clear filters
                </button>
              ) : (
                view !== 'overdue' &&
                view !== 'completed' && (
                  <button
                    type="button"
                    onClick={openCreateModal}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 text-xs font-medium text-white shadow-xs transition hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    New Task
                  </button>
                )
              )
            }
          />
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {tasks.map((task) => {
              const completed = task.status === 'completed';
              const overdue = isTaskOverdueInTz(task, timezone);
              const priority = PRIORITY_META[task.priority] || PRIORITY_META.medium;
              const statusMeta = TASK_STATUS_META[task.status] || TASK_STATUS_META.pending;

              return (
                <li
                  key={task.id}
                  className="group flex flex-col gap-2.5 px-4 py-3 transition hover:bg-slate-50/70 sm:flex-row sm:items-center sm:px-5 dark:hover:bg-slate-800/40"
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <button
                      type="button"
                      onClick={() => handleToggleComplete(task)}
                      disabled={togglingId === task.id}
                      aria-label={completed ? `Reopen ${task.title}` : `Complete ${task.title}`}
                      className={`mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] border transition disabled:opacity-50 ${
                        completed
                          ? 'border-emerald-500 bg-emerald-500 text-white dark:border-emerald-500 dark:bg-emerald-500'
                          : 'border-slate-300 bg-white text-transparent hover:border-indigo-500 dark:border-slate-600 dark:bg-[#0d1526] dark:hover:border-indigo-400'
                      }`}
                    >
                      <Check className="h-3 w-3 stroke-[3]" />
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p
                          className={`truncate text-sm font-medium ${
                            completed
                              ? 'text-slate-500 line-through decoration-slate-400 dark:text-slate-400 dark:decoration-slate-500'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {task.title}
                        </p>
                        {overdue && (
                          <Badge
                            label="Overdue"
                            className="bg-rose-50 text-rose-700 ring-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/25"
                          />
                        )}
                      </div>

                      {task.description && (
                        <p
                          className={`mt-0.5 line-clamp-1 text-xs ${
                            completed
                              ? 'text-slate-400 dark:text-slate-500'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {task.description}
                        </p>
                      )}

                      {(task.dueDate || task.dueTime || task.category) && (
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                          {task.dueDate && (
                            <span
                              className={`inline-flex items-center gap-1 ${
                                overdue ? 'font-medium text-rose-600 dark:text-rose-400' : ''
                              }`}
                            >
                              <Calendar className="h-3 w-3" />
                              {formatDateShort(task.dueDate, timezone)}
                            </span>
                          )}
                          {task.dueTime && (
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {task.dueTime}
                            </span>
                          )}
                          {task.category && (
                            <span className="inline-flex items-center gap-1">
                              <Tag className="h-3 w-3" />
                              {task.category}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2 pl-7 sm:flex-nowrap sm:pl-0">
                    <Badge label={priority.label} className={priority.className} />

                    <select
                      value={task.status}
                      onChange={(e) => handleStatusChange(task, e.target.value)}
                      disabled={togglingId === task.id}
                      aria-label={`Change status for ${task.title}`}
                      className={`cursor-pointer rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset focus:outline-none ${statusMeta.className}`}
                    >
                      <option className="bg-white text-slate-900 dark:bg-[#111a2e] dark:text-slate-100" value="pending">
                        Pending
                      </option>
                      <option className="bg-white text-slate-900 dark:bg-[#111a2e] dark:text-slate-100" value="in_progress">
                        In Progress
                      </option>
                      <option className="bg-white text-slate-900 dark:bg-[#111a2e] dark:text-slate-100" value="completed">
                        Completed
                      </option>
                    </select>

                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(task)}
                        aria-label={`Edit ${task.title}`}
                        title="Edit task"
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(task)}
                        aria-label={`Delete ${task.title}`}
                        title="Delete task"
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:text-slate-500 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>
            Page {pagination.page} of {pagination.totalPages} ({pagination.total} tasks)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={pagination.page <= 1}
              className="h-8 rounded-lg border border-slate-200 bg-white px-3 font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-[#111a2e] dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Previous
            </button>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
              disabled={pagination.page >= pagination.totalPages}
              className="h-8 rounded-lg border border-slate-200 bg-white px-3 font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-[#111a2e] dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Next
            </button>
          </div>
        </div>
      )}

      <TaskFormModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingTask(null);
        }}
        onSubmit={handleSaveTask}
        initialTask={editingTask}
        timezone={timezone}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete task?"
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
