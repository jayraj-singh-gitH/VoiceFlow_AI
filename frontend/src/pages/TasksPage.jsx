import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  CheckSquare,
  Circle,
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

  return (
    <div className="animate-fade-in space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Tasks</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Organize deadlines, priorities, and status across your workspace.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex w-fit items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white shadow-xs transition hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          New Task
        </button>
      </div>

      {/* View tabs */}
      <div className="flex items-center gap-1 overflow-x-auto border-b border-zinc-200 pb-px">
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
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-zinc-500 hover:border-zinc-300 hover:text-zinc-800'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Filters & search */}
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search tasks by title or description..."
            aria-label="Search tasks"
            className="block w-full rounded-lg border border-zinc-200 bg-white py-2 pr-3 pl-9 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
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
            className="rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs font-medium text-zinc-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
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
            className="rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs font-medium text-zinc-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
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
              className="rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs font-medium text-zinc-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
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
            className="rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs font-medium text-zinc-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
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
              className="rounded-lg px-2.5 py-2 text-xs font-medium text-indigo-600 hover:bg-indigo-50"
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
          className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700"
        >
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </span>
          <button
            type="button"
            onClick={loadTasks}
            className="font-medium underline hover:text-rose-900"
          >
            Retry
          </button>
        </div>
      )}

      {/* List */}
      <Card>
        {loading ? (
          <div className="divide-y divide-zinc-100">
            {[1, 2, 3, 4].map((row) => (
              <div key={row} className="flex items-center gap-3 px-5 py-4">
                <div className="h-5 w-5 animate-pulse rounded-full bg-zinc-100" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-1/3 animate-pulse rounded bg-zinc-100" />
                  <div className="h-3 w-1/2 animate-pulse rounded bg-zinc-100" />
                </div>
                <div className="h-5 w-16 animate-pulse rounded-full bg-zinc-100" />
              </div>
            ))}
          </div>
        ) : tasks.length === 0 ? (
          <EmptyState
            icon={CheckSquare}
            title={hasFilters || view !== 'all' ? 'No matching tasks' : 'No tasks yet'}
            description={
              hasFilters || view !== 'all'
                ? 'Try switching views or clearing your filters.'
                : 'Create your first task to start tracking your deadlines and progress.'
            }
            action={
              hasFilters ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                >
                  Clear filters
                </button>
              ) : (
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white shadow-xs hover:bg-indigo-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Create task
                </button>
              )
            }
          />
        ) : (
          <ul className="divide-y divide-zinc-100">
            {tasks.map((task) => {
              const completed = task.status === 'completed';
              const overdue = isTaskOverdueInTz(task, timezone);
              const priority = PRIORITY_META[task.priority] || PRIORITY_META.medium;
              const statusMeta = TASK_STATUS_META[task.status] || TASK_STATUS_META.pending;

              return (
                <li
                  key={task.id}
                  className="group flex flex-col gap-3 px-4 py-3.5 transition hover:bg-zinc-50/70 sm:flex-row sm:items-center sm:px-5"
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <button
                      type="button"
                      onClick={() => handleToggleComplete(task)}
                      disabled={togglingId === task.id}
                      aria-label={completed ? `Reopen ${task.title}` : `Complete ${task.title}`}
                      className="mt-0.5 shrink-0 text-zinc-300 transition hover:text-indigo-600 disabled:opacity-50"
                    >
                      {completed ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                      ) : (
                        <Circle className="h-5 w-5" />
                      )}
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p
                          className={`truncate text-sm font-medium ${
                            completed ? 'text-zinc-400 line-through' : 'text-zinc-900'
                          }`}
                        >
                          {task.title}
                        </p>
                        {overdue && (
                          <Badge
                            label="Overdue"
                            className="bg-rose-50 text-rose-700 ring-rose-200/80"
                          />
                        )}
                      </div>

                      {task.description && (
                        <p className="mt-0.5 line-clamp-1 text-xs text-zinc-500">
                          {task.description}
                        </p>
                      )}

                      <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] text-zinc-500">
                        {task.dueDate && (
                          <span
                            className={`inline-flex items-center gap-1 ${
                              overdue ? 'font-medium text-rose-600' : ''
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
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2 pl-8 sm:pl-0">
                    <Badge label={priority.label} className={priority.className} />

                    <select
                      value={task.status}
                      onChange={(e) => handleStatusChange(task, e.target.value)}
                      disabled={togglingId === task.id}
                      aria-label={`Change status for ${task.title}`}
                      className={`rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset focus:outline-none ${statusMeta.className}`}
                    >
                      <option value="pending">Pending</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                    </select>

                    <button
                      type="button"
                      onClick={() => openEditModal(task)}
                      aria-label={`Edit ${task.title}`}
                      className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(task)}
                      aria-label={`Delete ${task.title}`}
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

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-zinc-500">
          <span>
            Page {pagination.page} of {pagination.totalPages} ({pagination.total} tasks)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={pagination.page <= 1}
              className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
              disabled={pagination.page >= pagination.totalPages}
              className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-40"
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
