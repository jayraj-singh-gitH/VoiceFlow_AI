import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Calendar,
  Loader2,
  Pencil,
  Plus,
  Search,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { Badge, MOOD_META } from '../components/ui/Badge.jsx';
import { Card } from '../components/ui/Card.jsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { extractApiError, extractApiFieldErrors } from '../services/api.js';
import {
  createJournalEntry,
  deleteJournalEntry,
  listJournalEntries,
  updateJournalEntry,
} from '../services/journal.service.js';
import { formatDateShort, getTodayDateInput, toDateKeyInTz } from '../utils/date.js';

const MOOD_KEYS = ['happy', 'productive', 'neutral', 'stressed', 'sad', 'grateful'];

export function JournalPage() {
  const { user } = useAuth();
  const toast = useToast();
  const timezone = user?.timezone || 'UTC';

  const [entries, setEntries] = useState([]);
  const [availableTags, setAvailableTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [moodFilter, setMoodFilter] = useState('');
  const [tagFilter, setTagFilter] = useState('');
  const [sortOrder, setSortOrder] = useState('desc');

  // Editor state: mode = 'view' | 'create' | 'edit'
  const [selectedEntry, setSelectedEntry] = useState(null);
  const [mode, setMode] = useState('view');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [mood, setMood] = useState('');
  const [entryDate, setEntryDate] = useState(() => getTodayDateInput(timezone));
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(searchInput.trim()), 280);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadEntries = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { sortOrder, limit: 50 };
      if (moodFilter) params.mood = moodFilter;
      if (tagFilter) params.tag = tagFilter;
      if (debouncedSearch) params.search = debouncedSearch;

      const data = await listJournalEntries(params);
      const list = data.entries || [];
      setEntries(list);
      setAvailableTags(data.tags || []);
      setSelectedEntry((prev) => {
        if (!prev) return null;
        return list.find((item) => item.id === prev.id) || null;
      });
    } catch (err) {
      setError(extractApiError(err, 'Failed to load journal entries.'));
    } finally {
      setLoading(false);
    }
  }, [moodFilter, tagFilter, debouncedSearch, sortOrder]);

  useEffect(() => {
    loadEntries();
  }, [loadEntries]);

  const startNewEntry = () => {
    setMode('create');
    setSelectedEntry(null);
    setTitle('');
    setContent('');
    setMood('');
    setTags([]);
    setTagInput('');
    setEntryDate(getTodayDateInput(timezone));
    setFormError('');
    setFieldErrors({});
  };

  const startEditEntry = (entry) => {
    setMode('edit');
    setSelectedEntry(entry);
    setTitle(entry.title || '');
    setContent(entry.content || '');
    setMood(entry.mood || '');
    setTags(entry.tags || []);
    setTagInput('');
    setEntryDate(entry.entryDate ? toDateKeyInTz(entry.entryDate, timezone) : getTodayDateInput(timezone));
    setFormError('');
    setFieldErrors({});
  };

  const selectEntry = (entry) => {
    setSelectedEntry(entry);
    setMode('view');
    setFormError('');
    setFieldErrors({});
  };

  const addTag = () => {
    const cleaned = tagInput.trim().toLowerCase();
    if (!cleaned) return;
    if (cleaned.length > 32) {
      setFormError('Tags must be 32 characters or fewer.');
      return;
    }
    if (tags.includes(cleaned)) {
      setTagInput('');
      return;
    }
    if (tags.length >= 15) {
      setFormError('Maximum 15 tags per entry.');
      return;
    }
    setTags((prev) => [...prev, cleaned]);
    setTagInput('');
    setFormError('');
  };

  const removeTag = (target) => {
    setTags((prev) => prev.filter((t) => t !== target));
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setFormError('');
    setFieldErrors({});

    const nextErrors = {};
    if (title.trim().length < 3) nextErrors.title = 'Title must be at least 3 characters';
    if (!content.trim()) nextErrors.content = 'Write something before saving';
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        content: content.trim(),
        mood: mood || null,
        tags,
        entryDate: entryDate || getTodayDateInput(timezone),
      };

      let saved;
      if (mode === 'edit' && selectedEntry) {
        saved = await updateJournalEntry(selectedEntry.id, payload);
        toast.success('Journal entry updated.');
      } else {
        saved = await createJournalEntry(payload);
        toast.success('Journal entry saved.');
      }
      await loadEntries();
      setSelectedEntry(saved);
      setMode('view');
    } catch (err) {
      setFieldErrors(extractApiFieldErrors(err));
      setFormError(extractApiError(err, 'Could not save journal entry.'));
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteJournalEntry(deleteTarget.id);
      toast.success('Journal entry deleted.');
      if (selectedEntry?.id === deleteTarget.id) {
        setSelectedEntry(null);
        setMode('view');
      }
      setDeleteTarget(null);
      await loadEntries();
    } catch (err) {
      toast.error(extractApiError(err, 'Could not delete journal entry.'));
    } finally {
      setDeleting(false);
    }
  };

  const hasFilters = Boolean(moodFilter || tagFilter || debouncedSearch);

  return (
    <div className="animate-fade-in space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Journal</h1>
          <p className="mt-1 text-sm text-zinc-500">
            A private, distraction-free space for reflections, ideas, and daily logs.
          </p>
        </div>

        <button
          type="button"
          onClick={startNewEntry}
          className="inline-flex w-fit items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white shadow-xs transition hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          New Entry
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search journal entries..."
            aria-label="Search journal entries"
            className="block w-full rounded-lg border border-zinc-200 bg-white py-2 pr-3 pl-9 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={moodFilter}
            onChange={(e) => setMoodFilter(e.target.value)}
            aria-label="Filter by mood"
            className="rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs font-medium text-zinc-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            <option value="">All moods</option>
            {MOOD_KEYS.map((key) => (
              <option key={key} value={key}>
                {MOOD_META[key].label}
              </option>
            ))}
          </select>

          {availableTags.length > 0 && (
            <select
              value={tagFilter}
              onChange={(e) => setTagFilter(e.target.value)}
              aria-label="Filter by tag"
              className="rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs font-medium text-zinc-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="">All tags</option>
              {availableTags.map((t) => (
                <option key={t} value={t}>
                  #{t}
                </option>
              ))}
            </select>
          )}

          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            aria-label="Sort journal entries"
            className="rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs font-medium text-zinc-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            <option value="desc">Newest first</option>
            <option value="asc">Oldest first</option>
          </select>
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
          <button type="button" onClick={loadEntries} className="font-medium underline">
            Retry
          </button>
        </div>
      )}

      {/* Split pane: history list + editor/reader */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* History column */}
        <Card className="lg:col-span-5 xl:col-span-4">
          <div className="border-b border-zinc-100 px-4 py-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Entry History ({entries.length})
            </h2>
          </div>

          {loading ? (
            <div className="space-y-3 p-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="space-y-2">
                  <div className="h-4 w-2/3 animate-pulse rounded bg-zinc-100" />
                  <div className="h-3 w-full animate-pulse rounded bg-zinc-100" />
                </div>
              ))}
            </div>
          ) : entries.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              compact
              title={hasFilters ? 'No matching entries' : 'No journal entries yet'}
              description={
                hasFilters
                  ? 'Try adjusting your search or filters.'
                  : 'Click "New Entry" to write your first reflection.'
              }
            />
          ) : (
            <ul className="max-h-[540px] divide-y divide-zinc-100 overflow-y-auto">
              {entries.map((entry) => {
                const isSelected = selectedEntry?.id === entry.id && mode !== 'create';
                const moodMeta = entry.mood ? MOOD_META[entry.mood] : null;
                return (
                  <li key={entry.id}>
                    <button
                      type="button"
                      onClick={() => selectEntry(entry)}
                      className={`w-full px-4 py-3.5 text-left transition ${
                        isSelected
                          ? 'bg-indigo-50/70 shadow-[inset_3px_0_0_#4f46e5]'
                          : 'hover:bg-zinc-50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="truncate text-sm font-medium text-zinc-900">{entry.title}</p>
                        {moodMeta && <Badge label={moodMeta.label} className={moodMeta.className} />}
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-zinc-500">
                        {entry.content}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-zinc-400">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {formatDateShort(entry.entryDate, timezone)}
                        </span>
                        {entry.tags?.slice(0, 2).map((tag) => (
                          <span key={tag} className="font-mono text-zinc-500">
                            #{tag}
                          </span>
                        ))}
                        {entry.tags?.length > 2 && <span>+{entry.tags.length - 2}</span>}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        {/* Reader / Editor column */}
        <Card className="lg:col-span-7 xl:col-span-8">
          {mode === 'create' || mode === 'edit' ? (
            <form onSubmit={handleSave} noValidate className="flex h-full flex-col p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between gap-3 border-b border-zinc-100 pb-3">
                <h2 className="text-sm font-semibold text-zinc-900">
                  {mode === 'edit' ? 'Edit Entry' : 'New Journal Entry'}
                </h2>
                <button
                  type="button"
                  onClick={() => setMode('view')}
                  className="text-xs font-medium text-zinc-500 hover:text-zinc-800"
                >
                  Cancel
                </button>
              </div>

              {formError && (
                <div
                  role="alert"
                  className="mb-4 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
                >
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  {formError}
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Entry title..."
                    aria-label="Journal title"
                    maxLength={150}
                    className="block w-full border-0 border-b border-zinc-200 bg-transparent pb-2 text-xl font-semibold tracking-tight text-zinc-900 placeholder:text-zinc-300 focus:border-indigo-500 focus:outline-none"
                  />
                  {fieldErrors.title && (
                    <p className="mt-1 text-xs text-rose-600">{fieldErrors.title}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-1.5">
                    <label htmlFor="journal-date" className="text-xs font-medium text-zinc-500">
                      Date
                    </label>
                    <input
                      id="journal-date"
                      type="date"
                      value={entryDate}
                      onChange={(e) => setEntryDate(e.target.value)}
                      className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-800 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-medium text-zinc-500">Mood</span>
                    {MOOD_KEYS.map((key) => {
                      const active = mood === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setMood(active ? '' : key)}
                          className={`rounded-full px-2.5 py-1 text-[11px] font-medium ring-1 ring-inset transition ${
                            active
                              ? MOOD_META[key].className
                              : 'bg-white text-zinc-500 ring-zinc-200 hover:bg-zinc-50'
                          }`}
                        >
                          {MOOD_META[key].label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <textarea
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Write freely about your day, ideas, wins, or reflections..."
                    aria-label="Journal content"
                    rows={11}
                    maxLength={20000}
                    className="block w-full resize-y rounded-xl border border-zinc-200 bg-zinc-50/40 p-4 text-sm leading-relaxed text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
                  />
                  {fieldErrors.content && (
                    <p className="mt-1 text-xs text-rose-600">{fieldErrors.content}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="journal-tag-input" className="mb-1.5 flex items-center gap-1 text-xs font-medium text-zinc-500">
                    <Tag className="h-3.5 w-3.5" />
                    Tags
                  </label>
                  <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5">
                    {tags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700"
                      >
                        #{tag}
                        <button
                          type="button"
                          onClick={() => removeTag(tag)}
                          aria-label={`Remove tag ${tag}`}
                          className="rounded-full hover:text-indigo-900"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                    <input
                      id="journal-tag-input"
                      type="text"
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ',') {
                          e.preventDefault();
                          addTag();
                        }
                      }}
                      placeholder="Add tag and press Enter..."
                      className="min-w-[140px] flex-1 bg-transparent py-1 text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-zinc-100 pt-4">
                <span className="text-[11px] text-zinc-400">
                  {content.length} / 20000 characters
                </span>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {mode === 'edit' ? 'Save changes' : 'Save entry'}
                </button>
              </div>
            </form>
          ) : selectedEntry ? (
            <article className="p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-100 pb-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      {formatDateShort(selectedEntry.entryDate, timezone)}
                    </span>
                    {selectedEntry.mood && MOOD_META[selectedEntry.mood] && (
                      <Badge
                        label={MOOD_META[selectedEntry.mood].label}
                        className={MOOD_META[selectedEntry.mood].className}
                      />
                    )}
                  </div>
                  <h2 className="mt-2 text-xl font-semibold tracking-tight text-zinc-900">
                    {selectedEntry.title}
                  </h2>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => startEditEntry(selectedEntry)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(selectedEntry)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-rose-600 transition hover:border-rose-200 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>

              <div className="mt-5 whitespace-pre-wrap text-sm leading-7 text-zinc-700">
                {selectedEntry.content}
              </div>

              {selectedEntry.tags?.length > 0 && (
                <div className="mt-6 flex flex-wrap gap-1.5 border-t border-zinc-100 pt-4">
                  {selectedEntry.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-600"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </article>
          ) : (
            <EmptyState
              icon={BookOpen}
              title="Select an entry or start writing"
              description="Your journal entries are private to your account and stored securely in MongoDB."
              action={
                <button
                  type="button"
                  onClick={startNewEntry}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white shadow-xs hover:bg-indigo-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Write new entry
                </button>
              }
            />
          )}
        </Card>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete journal entry?"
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
