import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  BookOpen,
  CheckCircle2,
  CheckSquare,
  Circle,
  Clock,
  Database,
  Mic,
  Moon,
  RefreshCw,
  Server,
  Sun,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { fetchHealth } from '../services/api.js';

const THEME_STORAGE_KEY = 'vf-theme';

function getInitialTheme() {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'dark' || stored === 'light') return stored;
    if (window.matchMedia?.('(prefers-color-scheme: dark)').matches) return 'dark';
  } catch {
    // Ignore storage access errors and fall back to light theme.
  }
  return 'light';
}

function StatusDot({ tone }) {
  const color =
    tone === 'ok'
      ? 'bg-emerald-500'
      : tone === 'warn'
        ? 'bg-amber-500'
        : tone === 'error'
          ? 'bg-rose-500'
          : 'bg-slate-400';
  return <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${color}`} />;
}

function StatusPill({ tone, label }) {
  const classes =
    tone === 'ok'
      ? 'bg-emerald-50 text-emerald-700 ring-emerald-200/80 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/25'
      : tone === 'warn'
        ? 'bg-amber-50 text-amber-700 ring-amber-200/80 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/25'
        : tone === 'error'
          ? 'bg-rose-50 text-rose-700 ring-rose-200/80 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/25'
          : 'bg-slate-100 text-slate-600 ring-slate-200/80 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ring-1 ring-inset ${classes}`}
    >
      <StatusDot tone={tone} />
      {label}
    </span>
  );
}

const CORE_PILLARS = [
  {
    icon: CheckSquare,
    title: 'Task Management',
    description:
      'Organise priorities, statuses, categories, and due dates across Today, Upcoming, and Overdue views.',
  },
  {
    icon: Bell,
    title: 'Reminders',
    description:
      'Schedule time-aware reminders, link them to related tasks, and track pending, completed, or dismissed items.',
  },
  {
    icon: BookOpen,
    title: 'Personal Journal',
    description:
      'Keep private reflections with mood indicators, tags, chronological history, and fast keyword search.',
  },
];

export function LandingPage() {
  const { isAuthenticated, user } = useAuth();
  const [theme, setTheme] = useState(getInitialTheme);
  const [healthState, setHealthState] = useState({
    loading: true,
    error: null,
    payload: null,
    checkedAt: null,
  });

  // Scope the dark class strictly to the landing page so other routes remain unaffected.
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    return () => {
      root.classList.remove('dark');
    };
  }, [theme]);

  // Follow OS theme changes only if the user hasn't stored an explicit preference.
  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (event) => {
      try {
        if (!window.localStorage.getItem(THEME_STORAGE_KEY)) {
          setTheme(event.matches ? 'dark' : 'light');
        }
      } catch {
        setTheme(event.matches ? 'dark' : 'light');
      }
    };
    media.addEventListener?.('change', handleChange);
    return () => media.removeEventListener?.('change', handleChange);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // Ignore storage write errors.
      }
      return next;
    });
  }, []);

  const checkApi = useCallback(async () => {
    setHealthState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const result = await fetchHealth();
      setHealthState({
        loading: false,
        error: null,
        payload: result,
        checkedAt: new Date(),
      });
    } catch (err) {
      setHealthState({
        loading: false,
        error: err?.response?.data?.message || err?.message || 'Unable to reach backend API',
        payload: null,
        checkedAt: new Date(),
      });
    }
  }, []);

  useEffect(() => {
    checkApi();
  }, [checkApi]);

  const health = healthState.payload?.data;
  const apiOnline = Boolean(health);
  const dbState = health?.database?.state || 'unknown';
  const dbConnected = dbState === 'connected';
  const envName = health?.environment || null;

  const overallTone = healthState.loading
    ? 'neutral'
    : apiOnline && dbConnected
      ? 'ok'
      : apiOnline
        ? 'warn'
        : 'error';

  const overallLabel = healthState.loading
    ? 'Checking status'
    : apiOnline && dbConnected
      ? 'Systems online'
      : apiOnline
        ? `DB: ${dbState}`
        : 'API offline';

  const firstName = user?.name?.trim()?.split(/\s+/)[0];

  return (
    <div className="flex min-h-screen flex-col bg-[#fafafb] text-slate-900 transition-colors duration-200 dark:bg-[#0b1120] dark:text-slate-100">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-sm transition-colors duration-200 dark:border-slate-800/80 dark:bg-[#0b1120]/90">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs dark:bg-indigo-500">
              <Mic className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold tracking-tight text-slate-900 dark:text-white">
                Voiceflow AI
              </p>
              <p className="hidden truncate text-[11px] text-slate-500 sm:block dark:text-slate-400">
                Your personal productivity workspace
              </p>
            </div>
          </Link>

          <nav aria-label="Header actions" className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <a
              href="#system-status"
              className="hidden items-center gap-1.5 rounded-full border border-slate-200/80 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600 transition hover:bg-slate-100 md:inline-flex dark:border-slate-700/80 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <StatusDot tone={overallTone} />
              <span>{overallLabel}</span>
            </a>

            <button
              type="button"
              onClick={checkApi}
              disabled={healthState.loading}
              aria-label="Recheck system status"
              className="hidden h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 sm:inline-flex dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${healthState.loading ? 'animate-spin' : ''}`}
              />
              <span className="hidden lg:inline">Recheck</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-pressed={theme === 'dark'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            {isAuthenticated ? (
              <Link
                to="/app"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-indigo-600 px-3 text-xs font-medium text-white shadow-xs transition hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
              >
                <span>Dashboard{firstName ? ` (${firstName})` : ''}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="hidden h-8 items-center rounded-lg px-2.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 sm:inline-flex dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="inline-flex h-8 items-center gap-1 rounded-lg bg-indigo-600 px-3 text-xs font-medium text-white shadow-xs transition hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                >
                  Get started
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="mx-auto max-w-6xl px-4 pt-14 pb-16 sm:px-6 sm:pt-20 sm:pb-20 lg:px-8 lg:pt-24">
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
            <div className="animate-fade-in lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200/80 bg-indigo-50/70 px-3 py-1 text-xs font-medium text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300">
                <span>Tasks</span>
                <span className="h-1 w-1 rounded-full bg-indigo-400 dark:bg-indigo-500" />
                <span>Reminders</span>
                <span className="h-1 w-1 rounded-full bg-indigo-400 dark:bg-indigo-500" />
                <span>Journal</span>
              </div>

              <h1 className="mt-5 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl lg:text-[2.75rem] lg:leading-[1.12] dark:text-white">
                Your thoughts, organised. Your day, under control.
              </h1>

              <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
                Capture tasks, manage reminders and maintain your journal in one intelligent
                workspace. Spend less time organising and more time getting things done.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                {isAuthenticated ? (
                  <Link
                    to="/app"
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 text-sm font-medium text-white shadow-xs transition hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                  >
                    Open Dashboard
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/register"
                      className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 text-sm font-medium text-white shadow-xs transition hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                    >
                      Get started
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link
                      to="/login"
                      className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-200 bg-white px-5 text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white"
                    >
                      Sign in
                    </Link>
                  </>
                )}
              </div>
            </div>

            {/* Restrained illustrative workspace preview */}
            <div className="animate-fade-in lg:col-span-6">
              <div className="rounded-2xl border border-slate-200/90 bg-white shadow-[0_8px_30px_rgba(15,23,42,0.06)] dark:border-slate-800 dark:bg-[#111a2e] dark:shadow-[0_10px_36px_rgba(0,0,0,0.35)]">
                {/* Preview window header */}
                <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-200 dark:bg-slate-700" />
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-200 dark:bg-slate-700" />
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-200 dark:bg-slate-700" />
                  </div>
                  <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
                    Workspace preview
                  </span>
                </div>

                <div className="space-y-4 p-4 sm:p-5">
                  {/* Illustrative tasks */}
                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                        <CheckSquare className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                        Today&apos;s Tasks
                      </span>
                      <span className="text-[11px] text-slate-400 dark:text-slate-500">
                        Priority view
                      </span>
                    </div>

                    <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200/70 bg-slate-50/50 dark:divide-slate-800 dark:border-slate-800 dark:bg-[#0d1526]">
                      <li className="flex items-center justify-between gap-2 px-3 py-2.5">
                        <span className="flex min-w-0 items-center gap-2.5">
                          <Circle className="h-4 w-4 shrink-0 text-slate-300 dark:text-slate-600" />
                          <span className="truncate text-xs font-medium text-slate-800 dark:text-slate-200">
                            Finish project documentation
                          </span>
                        </span>
                        <span className="shrink-0 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-700 ring-1 ring-inset ring-amber-200/80 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/25">
                          High
                        </span>
                      </li>
                      <li className="flex items-center justify-between gap-2 px-3 py-2.5">
                        <span className="flex min-w-0 items-center gap-2.5">
                          <Circle className="h-4 w-4 shrink-0 text-slate-300 dark:text-slate-600" />
                          <span className="truncate text-xs font-medium text-slate-800 dark:text-slate-200">
                            Prepare weekly study plan
                          </span>
                        </span>
                        <span className="shrink-0 rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-medium text-sky-700 ring-1 ring-inset ring-sky-200/80 dark:bg-sky-500/10 dark:text-sky-300 dark:ring-sky-500/25">
                          Medium
                        </span>
                      </li>
                      <li className="flex items-center justify-between gap-2 px-3 py-2.5">
                        <span className="flex min-w-0 items-center gap-2.5">
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                          <span className="truncate text-xs text-slate-400 line-through dark:text-slate-500">
                            Organise reading notes
                          </span>
                        </span>
                        <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200/80 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/25">
                          Done
                        </span>
                      </li>
                    </ul>
                  </div>

                  {/* Illustrative reminder + journal row */}
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-slate-200/70 bg-slate-50/50 p-3 dark:border-slate-800 dark:bg-[#0d1526]">
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                        <Bell className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                        Reminder
                      </div>
                      <p className="mt-1.5 text-xs font-medium text-slate-800 dark:text-slate-200">
                        Check in with team lead
                      </p>
                      <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                        <Clock className="h-3 w-3" />
                        Scheduled for 5:00 PM
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-200/70 bg-slate-50/50 p-3 dark:border-slate-800 dark:bg-[#0d1526]">
                      <div className="flex items-center justify-between gap-1">
                        <span className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                          <BookOpen className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                          Journal
                        </span>
                        <span className="rounded-full bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                          Productive
                        </span>
                      </div>
                      <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                        Mapped out key priorities for the week and cleared pending notes.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="border-t border-slate-100 px-4 py-2 text-right dark:border-slate-800">
                  <span className="text-[10px] text-slate-400 dark:text-slate-500">
                    Illustrative example &mdash; sign in to manage your own workspace
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Core Pillars */}
        <section className="border-t border-slate-200/70 bg-white/60 py-14 dark:border-slate-800/80 dark:bg-[#0d1526]/60">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-5 md:grid-cols-3">
              {CORE_PILLARS.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <div
                    key={pillar.title}
                    className="rounded-xl border border-slate-200/80 bg-white p-5 transition hover:border-slate-300 dark:border-slate-800 dark:bg-[#111a2e] dark:hover:border-slate-700"
                  >
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
                      <Icon className="h-4.5 w-4.5" />
                    </div>
                    <h2 className="mt-4 text-sm font-semibold tracking-tight text-slate-900 dark:text-white">
                      {pillar.title}
                    </h2>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {pillar.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Compact System Status Section */}
        <section
          id="system-status"
          aria-labelledby="system-status-heading"
          className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8"
        >
          <div className="rounded-xl border border-slate-200/80 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-[#111a2e]">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2
                    id="system-status-heading"
                    className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                  >
                    System Status
                  </h2>
                  <StatusPill tone={overallTone} label={overallLabel} />
                  {envName && (
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {envName}
                    </span>
                  )}
                </div>
                {healthState.error && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400">
                    <XCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>{healthState.error}</span>
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={checkApi}
                disabled={healthState.loading}
                className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${healthState.loading ? 'animate-spin' : ''}`}
                />
                {healthState.loading ? 'Checking...' : 'Recheck'}
              </button>
            </div>

            <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 dark:border-slate-800">
              <div className="flex items-center justify-between gap-3 rounded-lg bg-slate-50/80 px-3.5 py-2.5 dark:bg-[#0d1526]">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-xs font-medium text-slate-800 dark:text-slate-200">
                    <Server className="h-3.5 w-3.5 text-slate-400" />
                    Backend API
                  </p>
                  {health?.service && (
                    <p className="mt-0.5 truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      {health.service}
                    </p>
                  )}
                </div>
                {healthState.loading ? (
                  <span className="text-[11px] text-slate-400">Checking...</span>
                ) : apiOnline ? (
                  <StatusPill tone="ok" label="Connected" />
                ) : (
                  <StatusPill tone="error" label="Unreachable" />
                )}
              </div>

              <div className="flex items-center justify-between gap-3 rounded-lg bg-slate-50/80 px-3.5 py-2.5 dark:bg-[#0d1526]">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-xs font-medium text-slate-800 dark:text-slate-200">
                    <Database className="h-3.5 w-3.5 text-slate-400" />
                    MongoDB Database
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                    {healthState.loading
                      ? 'Verifying connection...'
                      : dbConnected
                        ? 'Database connected'
                        : dbState === 'unconfigured'
                          ? 'Not configured'
                          : apiOnline
                            ? 'Connection unavailable'
                            : 'Waiting for API'}
                  </p>
                </div>
                {healthState.loading ? (
                  <span className="text-[11px] text-slate-400">Checking...</span>
                ) : apiOnline ? (
                  <StatusPill
                    tone={dbConnected ? 'ok' : 'warn'}
                    label={dbState}
                  />
                ) : (
                  <StatusPill tone="neutral" label="Unknown" />
                )}
              </div>
            </div>

            {healthState.checkedAt && (
              <p className="mt-3 text-[11px] text-slate-400 dark:text-slate-500">
                Last checked at {healthState.checkedAt.toLocaleTimeString()}
              </p>
            )}
          </div>
        </section>
      </main>

      {/* Restrained Footer */}
      <footer className="border-t border-slate-200/80 bg-white dark:border-slate-800/80 dark:bg-[#0b1120]">
        <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex h-6 w-6 items-center justify-center rounded-md bg-indigo-600 text-white dark:bg-indigo-500">
                <Mic className="h-3 w-3" />
              </div>
              <span className="text-sm font-semibold tracking-tight text-slate-900 dark:text-white">
                Voiceflow AI
              </span>
            </div>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              Personal task management, reminders, and journaling in one clean workspace.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-slate-600 dark:text-slate-400">
            {isAuthenticated ? (
              <Link
                to="/app"
                className="transition hover:text-slate-900 dark:hover:text-white"
              >
                Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="transition hover:text-slate-900 dark:hover:text-white"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="transition hover:text-slate-900 dark:hover:text-white"
                >
                  Get started
                </Link>
              </>
            )}
            <span className="font-normal text-slate-400 dark:text-slate-500">
              &copy; {new Date().getFullYear()} Voiceflow AI
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
