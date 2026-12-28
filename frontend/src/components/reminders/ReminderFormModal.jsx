import { useEffect, useState } from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';
import { Modal } from '../ui/Modal.jsx';
import { extractApiError, extractApiFieldErrors } from '../../services/api.js';
import { toDateTimeLocalInput } from '../../utils/date.js';

const getDefaultScheduledLocal = () => {
  const next = new Date(Date.now() + 60 * 60 * 1000);
  next.setMinutes(0, 0, 0);
  return toDateTimeLocalInput(next);
};

export function ReminderFormModal({ open, onClose, onSubmit, initialReminder, tasks = [], timezone }) {
  const isEditing = Boolean(initialReminder);
  const [form, setForm] = useState({
    title: '',
    description: '',
    scheduledAt: '',
    relatedTaskId: '',
    status: 'pending',
  });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    if (!open) return;
    setFormError('');
    setFieldErrors({});
    if (initialReminder) {
      setForm({
        title: initialReminder.title || '',
        description: initialReminder.description || '',
        scheduledAt: toDateTimeLocalInput(initialReminder.scheduledAt),
        relatedTaskId: initialReminder.relatedTaskId || '',
        status: initialReminder.status || 'pending',
      });
    } else {
      setForm({
        title: '',
        description: '',
        scheduledAt: getDefaultScheduledLocal(),
        relatedTaskId: '',
        status: 'pending',
      });
    }
  }, [open, initialReminder]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    setFieldErrors({});

    const nextErrors = {};
    if (form.title.trim().length < 3) nextErrors.title = 'Title must be at least 3 characters';
    if (!form.scheduledAt) nextErrors.scheduledAt = 'Date and time are required';
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    const parsedDate = new Date(form.scheduledAt);
    if (Number.isNaN(parsedDate.getTime())) {
      setFieldErrors({ scheduledAt: 'Please enter a valid date and time' });
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        title: form.title.trim(),
        description: form.description.trim(),
        scheduledAt: parsedDate.toISOString(),
        timezone: timezone || 'UTC',
        relatedTaskId: form.relatedTaskId || null,
        status: form.status,
      });
      onClose();
    } catch (err) {
      setFieldErrors(extractApiFieldErrors(err));
      setFormError(extractApiError(err, 'Unable to save reminder.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Edit Reminder' : 'New Reminder'}
      description="Reminders are persisted in MongoDB. Delivery notifications (push/email) are planned as a future integration."
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
          >
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <div>
          <label htmlFor="reminder-title" className="mb-1 block text-xs font-medium text-zinc-700">
            Title <span className="text-rose-500">*</span>
          </label>
          <input
            id="reminder-title"
            type="text"
            value={form.title}
            onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
            placeholder="e.g. Call project manager"
            maxLength={150}
            className="block w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          {fieldErrors.title && <p className="mt-1 text-xs text-rose-600">{fieldErrors.title}</p>}
        </div>

        <div>
          <label htmlFor="reminder-desc" className="mb-1 block text-xs font-medium text-zinc-700">
            Description
          </label>
          <textarea
            id="reminder-desc"
            rows={2}
            value={form.description}
            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            placeholder="Optional context..."
            maxLength={1000}
            className="block w-full resize-y rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="reminder-when" className="mb-1 block text-xs font-medium text-zinc-700">
              Date &amp; time <span className="text-rose-500">*</span>
            </label>
            <input
              id="reminder-when"
              type="datetime-local"
              value={form.scheduledAt}
              onChange={(e) => setForm((p) => ({ ...p, scheduledAt: e.target.value }))}
              className="block w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            {fieldErrors.scheduledAt && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.scheduledAt}</p>
            )}
          </div>

          <div>
            <label htmlFor="reminder-status" className="mb-1 block text-xs font-medium text-zinc-700">
              Status
            </label>
            <select
              id="reminder-status"
              value={form.status}
              onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
              className="block w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-2 text-sm text-zinc-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="pending">Pending</option>
              <option value="completed">Completed</option>
              <option value="dismissed">Dismissed</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="reminder-task" className="mb-1 block text-xs font-medium text-zinc-700">
            Link to task (optional)
          </label>
          <select
            id="reminder-task"
            value={form.relatedTaskId}
            onChange={(e) => setForm((p) => ({ ...p, relatedTaskId: e.target.value }))}
            className="block w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-2 text-sm text-zinc-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            <option value="">No linked task</option>
            {tasks.map((task) => (
              <option key={task.id} value={task.id}>
                {task.title}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-zinc-100 pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {isEditing ? 'Save changes' : 'Create reminder'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
