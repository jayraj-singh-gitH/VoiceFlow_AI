import { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Loader2,
  LogOut,
  Menu,
  Mic,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useScopedTheme } from '../hooks/useScopedTheme.js';
import { fetchHealth } from '../services/api.js';
import { getInitials } from '../utils/date.js';
import {
  getPageTitle,
  PRIMARY_NAV_ITEMS,
  SECONDARY_NAV_ITEMS,
} from '../utils/navigation.js';

function SidebarLink({ item, collapsed, onClick }) {
  const Icon = item.icon;
  const badgeLabel = item.badge;
  return (
    <NavLink
      to={item.to}
      end={item.end}
      onClick={onClick}
      title={
        collapsed
          ? badgeLabel
            ? `${item.label} (${badgeLabel})`
            : item.label
          : undefined
      }
      className={({ isActive }) =>
        `group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition duration-150 ${
          collapsed ? 'justify-center' : ''
        } ${
          isActive
            ? 'bg-indigo-50/80 text-indigo-700 ring-1 ring-inset ring-indigo-200/70 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-500/25'
            : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
        }`
      }
    >
      {({ isActive }) => (
        <>
          <Icon
            className={`h-4 w-4 shrink-0 transition ${
              isActive
                ? 'text-indigo-600 dark:text-indigo-400'
                : 'text-slate-400 group-hover:text-slate-600 dark:text-slate-500 dark:group-hover:text-slate-300'
            }`}
          />
          {!collapsed && (
            <>
              <span className="truncate">{item.label}</span>
              {badgeLabel && (
                <span className="ml-auto rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium tracking-wide text-slate-500 ring-1 ring-inset ring-slate-200/80 dark:bg-slate-800 dark:text-slate-400 dark:ring-slate-700">
                  {badgeLabel}
                </span>
              )}
            </>
          )}
        </>
      )}
    </NavLink>
  );
}

function SidebarContent({ collapsed, onToggleCollapse, onCloseMobile, user, onLogout, loggingOut }) {
  return (
    <div className="flex h-full flex-col bg-white transition-colors duration-200 dark:bg-[#0d1526]">
      {/* Brand header */}
      <div
        className={`flex h-14 shrink-0 items-center border-b border-slate-100 px-3 dark:border-slate-800/80 ${
          collapsed ? 'justify-center' : 'justify-between'
        }`}
      >
        <Link
          to="/app"
          onClick={onCloseMobile}
          className="flex min-w-0 items-center gap-2.5 overflow-hidden"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs dark:bg-indigo-500">
            <Mic className="h-4 w-4" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold tracking-tight text-slate-900 dark:text-white">
                Voiceflow AI
              </p>
              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">Workspace</p>
            </div>
          )}
        </Link>

        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-transparent text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 lg:hidden dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        )}

        {onToggleCollapse && !collapsed && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
            className="hidden h-7 w-7 items-center justify-center rounded-lg border border-slate-200/70 bg-slate-50/70 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 lg:inline-flex dark:border-slate-700/80 dark:bg-slate-800/60 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <PanelLeftClose className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto px-3 py-4">
        {!collapsed && (
          <p className="mb-2 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Workspace
          </p>
        )}
        <div className="space-y-1">
          {PRIMARY_NAV_ITEMS.map((item) => (
            <SidebarLink
              key={item.id}
              item={item}
              collapsed={collapsed}
              onClick={onCloseMobile}
            />
          ))}
        </div>

        <div className="my-5 border-t border-slate-100 dark:border-slate-800/80" />

        {!collapsed && (
          <p className="mb-2 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Account
          </p>
        )}
        <div className="space-y-1">
          {SECONDARY_NAV_ITEMS.map((item) => (
            <SidebarLink
              key={item.id}
              item={item}
              collapsed={collapsed}
              onClick={onCloseMobile}
            />
          ))}
        </div>

        {onToggleCollapse && collapsed && (
          <div className="mt-5 hidden justify-center lg:flex">
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200/80 bg-slate-50 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700/80 dark:bg-slate-800/70 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              <PanelLeftOpen className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </nav>

      {/* User profile footer */}
      <div className="shrink-0 border-t border-slate-100 p-3 dark:border-slate-800/80">
        <div
          className={`flex items-center gap-2.5 rounded-xl bg-slate-50/80 p-2 ring-1 ring-inset ring-slate-200/60 dark:bg-[#111a2e] dark:ring-slate-800 ${
            collapsed ? 'justify-center' : ''
          }`}
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200/80 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-500/30">
            {getInitials(user?.name)}
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                {user?.name || 'User'}
              </p>
              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                {user?.email || ''}
              </p>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onLogout}
          disabled={loggingOut}
          title={collapsed ? 'Sign out' : undefined}
          className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200/80 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 hover:text-slate-900 disabled:opacity-60 dark:border-slate-700/80 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
        >
          {loggingOut ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <LogOut className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
          )}
          {!collapsed && <span>{loggingOut ? 'Signing out...' : 'Sign out'}</span>}
        </button>
      </div>
    </div>
  );
}

export function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Share dark/light preference consistently across all authenticated workspace routes.
  const { isDark, toggleTheme } = useScopedTheme({ enabled: true });

  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [apiHealth, setApiHealth] = useState({
    loading: true,
    ok: false,
    dbState: 'unknown',
    error: null,
    data: null,
  });

  const loadHealth = useCallback(async () => {
    setApiHealth((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const response = await fetchHealth();
      const data = response?.data || null;
      const dbState = data?.database?.state || 'unknown';
      setApiHealth({
        loading: false,
        ok: Boolean(data),
        dbState,
        error: null,
        data,
      });
    } catch (err) {
      setApiHealth({
        loading: false,
        ok: false,
        dbState: 'unknown',
        error: err?.response?.data?.message || err?.message || 'API unreachable',
        data: null,
      });
    }
  }, []);

  useEffect(() => {
    loadHealth();
  }, [loadHealth]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen]);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } catch {
      navigate('/login', { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  const pageTitle = getPageTitle(location.pathname);

  return (
    <div className="flex min-h-screen bg-[#fafafb] text-slate-900 transition-colors duration-200 dark:bg-[#0b1120] dark:text-slate-100">
      {/* Desktop sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-slate-200/80 transition-[width] duration-200 ease-out lg:sticky lg:top-0 lg:block lg:h-screen dark:border-slate-800/80 ${
          sidebarCollapsed ? 'w-[72px]' : 'w-60'
        }`}
      >
        <SidebarContent
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
          user={user}
          onLogout={handleLogout}
          loggingOut={loggingOut}
        />
      </aside>

      {/* Mobile drawer overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-50 w-72 max-w-[82vw] border-r border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-[#0d1526]">
            <SidebarContent
              collapsed={false}
              onCloseMobile={() => setMobileOpen(false)}
              user={user}
              onLogout={handleLogout}
              loggingOut={loggingOut}
            />
          </aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-sm transition-colors duration-200 sm:px-6 lg:px-8 dark:border-slate-800/80 dark:bg-[#0b1120]/90">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 lg:hidden dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden text-slate-400 sm:inline dark:text-slate-500">
                Voiceflow AI
              </span>
              <span className="hidden text-slate-300 sm:inline dark:text-slate-700">/</span>
              <span className="truncate font-medium text-slate-900 dark:text-white">
                {pageTitle}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={loadHealth}
              title="Refresh API & database status"
              className="hidden items-center gap-1.5 rounded-full border border-slate-200/80 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600 transition hover:bg-slate-100 sm:inline-flex dark:border-slate-700/80 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  apiHealth.loading
                    ? 'bg-slate-400'
                    : apiHealth.ok && apiHealth.dbState === 'connected'
                      ? 'bg-emerald-500'
                      : apiHealth.ok
                        ? 'bg-amber-500'
                        : 'bg-rose-500'
                }`}
              />
              {apiHealth.loading
                ? 'Checking...'
                : apiHealth.ok && apiHealth.dbState === 'connected'
                  ? 'API & DB live'
                  : apiHealth.ok
                    ? `DB: ${apiHealth.dbState}`
                    : 'API offline'}
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-pressed={isDark}
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {/* Page outlet */}
        <main className="flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
          <div className="mx-auto w-full max-w-6xl">
            <Outlet context={{ apiHealth, reloadHealth: loadHealth }} />
          </div>
        </main>
      </div>
    </div>
  );
}
