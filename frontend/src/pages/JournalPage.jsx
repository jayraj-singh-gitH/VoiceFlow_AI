import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Calendar,
  Loader2,
  Lock,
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
    setEntryDate(
      entry.entryDate ? toDateKeyInTz(entry.entryDate, timezone) : getTodayDateInput(timezone)
    );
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
    if (saving) return;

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

  const selectControlClass =
    'h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition hover:border-slate-300 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-[#111a2e] dark:text-slate-200 dark:hover:border-slate-600 dark:focus:border-indigo-400 dark:focus:ring-indigo-400/20';

  return (
    <div className="animate-fade-in space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Journal
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            A private, distraction-free space for reflections, ideas, and daily logs.
          </p>
        </div>

        <button
          type="button"
          onClick={startNewEntry}
          className="inline-flex h-9 w-fit items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 text-xs font-medium text-white shadow-xs transition hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
        >
          <Plus className="h-4 w-4" />
          <span>New Entry</span>
        </button>
      </div>

      {/* Filters toolbar — aligned with Tasks page */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search journal entries..."
            aria-label="Search journal entries"
            className="block h-9 w-full rounded-lg border border-slate-200 bg-white pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 transition hover:border-slate-300 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-[#111a2e] dark:text-slate-100 dark:placeholder:text-slate-500 dark:hover:border-slate-600 dark:focus:border-indigo-400 dark:focus:ring-indigo-400/20"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={moodFilter}
            onChange={(e) => setMoodFilter(e.target.value)}
            aria-label="Filter by mood"
            className={selectControlClass}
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
              className={selectControlClass}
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
            className={selectControlClass}
          >
            <option value="desc">Newest first</option>
            <option value="asc">Oldest first</option>
          </select>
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
          <button type="button" onClick={loadEntries} className="font-medium underline">
            Retry
          </button>
        </div>
      )}

      {/* Split pane: history list + reader/editor */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* History column */}
        <Card className="flex flex-col lg:col-span-5 xl:col-span-4">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Entry History
            </h2>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium tabular-nums text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {entries.length}
            </span>
          </div>

          {loading ? (
            <div className="space-y-3 p-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="space-y-2">
                  <div className="h-4 w-2/3 animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
                  <div className="h-3 w-full animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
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
                  : 'Start a new entry to capture your first reflection.'
              }
            />
          ) : (
            <ul className="max-h-[560px] divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800/80">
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
                          ? 'bg-indigo-50/70 shadow-[inset_3px_0_0_#4f46e5] dark:bg-indigo-500/10 dark:shadow-[inset_3px_0_0_#6366f1]'
                          : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p
                          className={`truncate text-sm font-medium ${
                            isSelected
                              ? 'text-indigo-900 dark:text-indigo-200'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {entry.title}
                        </p>
                        {moodMeta && <Badge label={moodMeta.label} className={moodMeta.className} />}
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                        {entry.content}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-slate-400 dark:text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {formatDateShort(entry.entryDate, timezone)}
                        </span>
                        {entry.tags?.slice(0, 2).map((tag) => (
                          <span key={tag} className="font-mono text-slate-500 dark:text-slate-400">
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
        <Card className="min-h-[420px] lg:col-span-7 xl:col-span-8">
          {mode === 'create' || mode === 'edit' ? (
            <form onSubmit={handleSave} noValidate className="flex h-full flex-col p-5 sm:p-7">
              <div className="mb-5 flex items-center justify-between gap-3 border-b border-slate-100 pb-3 dark:border-slate-800">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  {mode === 'edit' ? 'Edit Entry' : 'New Journal Entry'}
                </h2>
                <button
                  type="button"
                  onClick={() => setMode('view')}
                  className="rounded-md px-2 py-1 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  Cancel
                </button>
              </div>

              {formError && (
                <div
                  role="alert"
                  className="mb-4 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
                >
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  {formError}
                </div>
              )}

              <div className="flex-1 space-y-4">
                <div>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Entry title..."
                    aria-label="Journal title"
                    maxLength={150}
                    className="block w-full border-0 border-b border-slate-200 bg-transparent pb-2.5 text-xl font-semibold tracking-tight text-slate-900 placeholder:text-slate-300 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:text-white dark:placeholder:text-slate-600 dark:focus:border-indigo-400"
                  />
                  {fieldErrors.title && (
                    <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                      {fieldErrors.title}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor="journal-date"
                      className="text-xs font-medium text-slate-500 dark:text-slate-400"
                    >
                      Date
                    </label>
                    <input
                      id="journal-date"
                      type="date"
                      value={entryDate}
                      onChange={(e) => setEntryDate(e.target.value)}
                      className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-[#0d1526] dark:text-slate-200"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Mood
                    </span>
                    {MOOD_KEYS.map((key) => {
                      const active = mood === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setMood(active ? '' : key)}
                          aria-pressed={active}
                          className={`rounded-full px-2.5 py-1 text-[11px] font-medium ring-1 ring-inset transition ${
                            active
                              ? MOOD_META[key].className
                              : 'bg-white text-slate-500 ring-slate-200 hover:bg-slate-50 dark:bg-[#0d1526] dark:text-slate-400 dark:ring-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200'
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
                    rows={12}
                    maxLength={20000}
                    className="block min-h-[260px] w-full resize-y rounded-xl border border-slate-200 bg-slate-50/50 p-4 text-sm leading-7 text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/15 dark:border-slate-800 dark:bg-[#0d1526] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:focus:bg-[#0d1526] dark:focus:ring-indigo-400/20"
                  />
                  {fieldErrors.content && (
                    <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                      {fieldErrors.content}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="journal-tag-input"
                    className="mb-1.5 flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400"
                  >
                    <Tag className="h-3.5 w-3.5" />
                    Tags
                  </label>
                  <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20 dark:border-slate-700 dark:bg-[#0d1526] dark:focus-within:border-indigo-400 dark:focus-within:ring-indigo-400/20">
                    {tags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300"
                      >
                        #{tag}
                        <button
                          type="button"
                          onClick={() => removeTag(tag)}
                          aria-label={`Remove tag ${tag}`}
                          className="rounded-full hover:text-indigo-900 dark:hover:text-white"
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
                      className="min-w-[140px] flex-1 bg-transparent py-1 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100 dark:placeholder:text-slate-500"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                <span className="text-[11px] tabular-nums text-slate-400 dark:text-slate-500">
                  {content.length} / 20000 characters
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMode('view')}
                    disabled={saving}
                    className="h-9 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-indigo-600 px-4 text-xs font-medium text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-60 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                  >
                    {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    {mode === 'edit' ? 'Save changes' : 'Save entry'}
                  </button>
                </div>
              </div>
            </form>
          ) : selectedEntry ? (
            <article className="p-5 sm:p-7">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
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
                  <h2 className="mt-2 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
                    {selectedEntry.title}
                  </h2>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => startEditEntry(selectedEntry)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(selectedEntry)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-rose-600 transition hover:border-rose-200 hover:bg-rose-50 dark:border-slate-700 dark:bg-slate-900 dark:text-rose-400 dark:hover:border-rose-500/30 dark:hover:bg-rose-500/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>

              <div className="mt-6 max-w-prose whitespace-pre-wrap text-[15px] leading-7 text-slate-700 dark:text-slate-300">
                {selectedEntry.content}
              </div>

              {selectedEntry.tags?.length > 0 && (
                <div className="mt-6 flex flex-wrap gap-1.5 border-t border-slate-100 pt-4 dark:border-slate-800">
                  {selectedEntry.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}

              <p className="mt-6 flex items-center gap-1.5 text-[11px] text-slate-400 dark:text-slate-500">
                <Lock className="h-3 w-3 shrink-0" />
                <span>Your journal entries are private to your account.</span>
              </p>
            </article>
          ) : (
            <div className="flex h-full flex-col items-center justify-center">
              <EmptyState
                icon={BookOpen}
                title="Select an entry or start writing"
                description="Your journal entries are private to your account."
                action={
                  <button
                    type="button"
                    onClick={startNewEntry}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 text-xs font-medium text-white shadow-xs transition hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Write new entry
                  </button>
                }
              />
            </div>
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
