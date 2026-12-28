import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, Route, Routes } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Database,
  Mic,
  RefreshCw,
  Server,
  XCircle,
} from 'lucide-react';
import { ProtectedRoute } from './components/ProtectedRoute.jsx';
import { PublicOnlyRoute } from './components/PublicOnlyRoute.jsx';
import { useAuth } from './context/AuthContext.jsx';
import { AppLayout } from './layouts/AppLayout.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { JournalPage } from './pages/JournalPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';
import { RemindersPage } from './pages/RemindersPage.jsx';
import { SettingsPage } from './pages/SettingsPage.jsx';
import { TasksPage } from './pages/TasksPage.jsx';
import { VoiceAssistantPage } from './pages/VoiceAssistantPage.jsx';
import { fetchHealth } from './services/api.js';

function StatusBadge({ ok, label }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
        ok
          ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
          : 'bg-amber-50 text-amber-700 ring-amber-200'
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${ok ? 'bg-emerald-500' : 'bg-amber-500'}`} />
      {label}
    </span>
  );
}

function SystemHome() {
  const { isAuthenticated, user } = useAuth();
  const [state, setState] = useState({
    loading: true,
    error: null,
    payload: null,
  });

  const checkApi = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const result = await fetchHealth();
      setState({ loading: false, error: null, payload: result });
    } catch (err) {
      setState({
        loading: false,
        error: err.response?.data?.message || err.message || 'Unable to reach backend API',
        payload: null,
      });
    }
  }, []);

  useEffect(() => {
    checkApi();
  }, [checkApi]);

  const health = state.payload?.data;
  const dbState = health?.database?.state || 'unknown';
  const dbConnected = dbState === 'connected';

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900">
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm">
              <Mic className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold tracking-tight text-zinc-900">Voiceflow AI</p>
              <p className="text-xs text-zinc-500">Phase 4 &middot; Tasks, Journal &amp; Reminders</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={checkApi}
              disabled={state.loading}
              className="hidden items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 shadow-xs transition hover:bg-zinc-50 disabled:opacity-50 sm:inline-flex"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${state.loading ? 'animate-spin' : ''}`} />
              Recheck
            </button>
            {isAuthenticated ? (
              <Link
                to="/app"
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white shadow-xs transition hover:bg-indigo-700"
              >
                Dashboard ({user?.name?.split(' ')[0]})
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-lg px-3 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-100"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white shadow-xs transition hover:bg-indigo-700"
                >
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="mb-8">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 ring-1 ring-inset ring-indigo-200">
            <Activity className="h-3 w-3" />
            Live System Check
          </span>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-zinc-900">
            Voice-driven task management &amp; journaling
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-600">
            Sign in or create an account to explore the responsive Voiceflow AI app shell,
            dashboard overview, navigation modules, and account settings.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-medium text-zinc-900">
                <Server className="h-4 w-4 text-zinc-500" />
                Backend API
              </div>
              {state.loading ? (
                <span className="text-xs text-zinc-400">Checking...</span>
              ) : health ? (
                <StatusBadge ok label="Connected" />
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-medium text-rose-700 ring-1 ring-inset ring-rose-200">
                  <XCircle className="h-3 w-3" />
                  Unreachable
                </span>
              )}
            </div>

            {state.error ? (
              <p className="mt-3 text-xs text-rose-600">{state.error}</p>
            ) : health ? (
              <dl className="mt-4 space-y-2 text-xs">
                <div className="flex justify-between">
                  <dt className="text-zinc-500">Service</dt>
                  <dd className="font-mono text-zinc-800">{health.service}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-zinc-500">Environment</dt>
                  <dd className="font-mono text-zinc-800">{health.environment}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-zinc-500">Uptime</dt>
                  <dd className="font-mono text-zinc-800">{health.uptimeSeconds}s</dd>
                </div>
              </dl>
            ) : (
              <p className="mt-3 text-xs text-zinc-500">Waiting for response from /api/health...</p>
            )}
          </div>

          <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-medium text-zinc-900">
                <Database className="h-4 w-4 text-zinc-500" />
                MongoDB Database
              </div>
              {state.loading ? (
                <span className="text-xs text-zinc-400">Checking...</span>
              ) : health ? (
                <StatusBadge ok={dbConnected} label={dbState} />
              ) : (
                <span className="text-xs text-zinc-400">Unknown</span>
              )}
            </div>

            <p className="mt-4 text-xs leading-relaxed text-zinc-600">
              {dbConnected
                ? 'MongoDB Atlas is connected and serving authenticated sessions.'
                : dbState === 'unconfigured'
                  ? 'MONGODB_URI is not set in backend/.env. Add it to enable authentication and persistence.'
                  : state.error
                    ? 'Cannot determine database state while the backend is unreachable.'
                    : `Current Mongoose connection state: ${dbState}.`}
            </p>
          </div>
        </div>

        <section className="mt-6 rounded-xl border border-zinc-200 bg-white p-5 shadow-xs">
          <h2 className="text-sm font-medium text-zinc-900">Implementation Roadmap</h2>
          <ul className="mt-3 grid gap-2 text-xs text-zinc-600 sm:grid-cols-2">
            {[
              { label: 'Phase 1: Monorepo, Express API & health check', done: true },
              { label: 'Phase 2: JWT authentication & user isolation', done: true },
              { label: 'Phase 3: App shell, dashboard & UI system', done: true },
              { label: 'Phase 4: Tasks, journals & reminders CRUD', done: true },
              { label: 'Phase 5: Whisper STT & LLM intent extraction', done: false },
              { label: 'Phase 6: Embeddings & semantic search', done: false },
            ].map((item) => (
              <li key={item.label} className="flex items-center gap-2">
                <CheckCircle2
                  className={`h-3.5 w-3.5 shrink-0 ${
                    item.done ? 'text-emerald-600' : 'text-zinc-300'
                  }`}
                />
                <span className={item.done ? 'font-medium text-zinc-900' : 'text-zinc-500'}>
                  {item.label}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<SystemHome />} />
      <Route
        path="/login"
        element={
          <PublicOnlyRoute>
            <LoginPage />
          </PublicOnlyRoute>
        }
      />
      <Route
        path="/register"
        element={
          <PublicOnlyRoute>
            <RegisterPage />
          </PublicOnlyRoute>
        }
      />
      <Route
        path="/app"
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="tasks" element={<TasksPage />} />
        <Route path="journal" element={<JournalPage />} />
        <Route path="reminders" element={<RemindersPage />} />
        <Route path="voice" element={<VoiceAssistantPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
