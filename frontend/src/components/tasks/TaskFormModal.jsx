import { useEffect, useState } from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';
import { Modal } from '../ui/Modal.jsx';
import { extractApiError, extractApiFieldErrors } from '../../services/api.js';
import { toDateKeyInTz } from '../../utils/date.js';

const EMPTY_FORM = {
  title: '',
  description: '',
  status: 'pending',
  priority: 'medium',
  category: '',
  dueDate: '',
  dueTime: '',
};

export function TaskFormModal({ open, onClose, onSubmit, initialTask, timezone }) {
  const isEditing = Boolean(initialTask);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    if (!open) return;
    setFormError('');
    setFieldErrors({});
    if (initialTask) {
      setForm({
        title: initialTask.title || '',
        description: initialTask.description || '',
        status: initialTask.status || 'pending',
        priority: initialTask.priority || 'medium',
        category: initialTask.category || '',
        dueDate: initialTask.dueDate ? toDateKeyInTz(initialTask.dueDate, timezone) : '',
        dueTime: initialTask.dueTime || '',
      });
    } else {
      setForm(EMPTY_FORM);
    }
  }, [open, initialTask, timezone]);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    setFormError('');
    setFieldErrors({});

    const nextErrors = {};
    if (form.title.trim().length < 3) {
      nextErrors.title = 'Title must be at least 3 characters';
    }
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        title: form.title.trim(),
        description: form.description.trim(),
        status: form.status,
        priority: form.priority,
        category: form.category.trim(),
        dueDate: form.dueDate || null,
        dueTime: form.dueTime || null,
      });
      setForm(EMPTY_FORM);
      onClose();
    } catch (err) {
      setFieldErrors(extractApiFieldErrors(err));
      setFormError(extractApiError(err, 'Unable to save task.'));
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = (hasError) =>
    `block h-9 w-full rounded-lg border bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 transition focus:outline-none focus:ring-2 dark:bg-[#0d1526] dark:text-slate-100 dark:placeholder:text-slate-500 ${
      hasError
        ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20 dark:border-rose-500/60'
        : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-500/20 dark:border-slate-700 dark:focus:border-indigo-400 dark:focus:ring-indigo-400/20'
    }`;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Edit Task' : 'New Task'}
      description={
        isEditing
          ? 'Update task details, schedule, or priority.'
          : 'Create a task stored securely in your workspace.'
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
          >
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <div>
          <label
            htmlFor="task-title"
            className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            Title <span className="text-rose-500">*</span>
          </label>
          <input
            id="task-title"
            type="text"
            value={form.title}
            onChange={(e) => updateField('title', e.target.value)}
            aria-invalid={Boolean(fieldErrors.title)}
            placeholder="e.g. Complete Python assignment"
            maxLength={150}
            className={inputClass(Boolean(fieldErrors.title))}
          />
          {fieldErrors.title && (
            <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{fieldErrors.title}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="task-description"
            className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            Description
          </label>
          <textarea
            id="task-description"
            rows={3}
            value={form.description}
            onChange={(e) => updateField('description', e.target.value)}
            placeholder="Optional notes, requirements, or links..."
            maxLength={2000}
            className="block w-full resize-y rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-[#0d1526] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:focus:ring-indigo-400/20"
          />
          {fieldErrors.description && (
            <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
              {fieldErrors.description}
            </p>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label
              htmlFor="task-status"
              className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Status
            </label>
            <select
              id="task-status"
              value={form.status}
              onChange={(e) => updateField('status', e.target.value)}
              className={`${inputClass(false)} px-2.5`}
            >
              <option value="pending">Pending</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="task-priority"
              className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Priority
            </label>
            <select
              id="task-priority"
              value={form.priority}
              onChange={(e) => updateField('priority', e.target.value)}
              className={`${inputClass(false)} px-2.5`}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="task-category"
              className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Category
            </label>
            <input
              id="task-category"
              type="text"
              value={form.category}
              onChange={(e) => updateField('category', e.target.value)}
              placeholder="e.g. Work, Study"
              maxLength={60}
              className={inputClass(false)}
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="task-due-date"
              className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Due Date
            </label>
            <input
              id="task-due-date"
              type="date"
              value={form.dueDate}
              onChange={(e) => updateField('dueDate', e.target.value)}
              className={inputClass(Boolean(fieldErrors.dueDate))}
            />
            {fieldErrors.dueDate && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{fieldErrors.dueDate}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="task-due-time"
              className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Due Time
            </label>
            <input
              id="task-due-time"
              type="time"
              value={form.dueTime}
              onChange={(e) => updateField('dueTime', e.target.value)}
              className={inputClass(Boolean(fieldErrors.dueTime))}
            />
            {fieldErrors.dueTime && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{fieldErrors.dueTime}</p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-indigo-600 px-4 text-xs font-medium text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-60 dark:bg-indigo-500 dark:hover:bg-indigo-400"
          >
            {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {isEditing ? 'Save changes' : 'Create task'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
