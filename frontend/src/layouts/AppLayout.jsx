import { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Loader2,
  LogOut,
  Menu,
  Mic,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { fetchHealth } from '../services/api.js';
import { getInitials } from '../utils/date.js';
import {
  getPageTitle,
  PRIMARY_NAV_ITEMS,
  SECONDARY_NAV_ITEMS,
} from '../utils/navigation.js';

function SidebarLink({ item, collapsed, onClick }) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.to}
      end={item.end}
      onClick={onClick}
      title={collapsed ? item.label : undefined}
      className={({ isActive }) =>
        `group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition duration-150 ${
          collapsed ? 'justify-center' : ''
        } ${
          isActive
            ? 'bg-zinc-100 text-zinc-900 shadow-[inset_0_0_0_1px_rgba(228,228,231,0.9)]'
            : 'text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900'
        }`
      }
    >
      {({ isActive }) => (
        <>
          <Icon
            className={`h-4 w-4 shrink-0 transition ${
              isActive ? 'text-indigo-600' : 'text-zinc-400 group-hover:text-zinc-600'
            }`}
          />
          {!collapsed && (
            <>
              <span className="truncate">{item.label}</span>
              {item.badge && (
                <span className="ml-auto rounded px-1.5 py-0.5 text-[10px] font-medium tracking-wide text-zinc-400 ring-1 ring-inset ring-zinc-200">
                  {item.badge}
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
    <div className="flex h-full flex-col bg-white">
      {/* Brand header */}
      <div
        className={`flex h-14 shrink-0 items-center border-b border-zinc-100 px-3 ${
          collapsed ? 'justify-center' : 'justify-between'
        }`}
      >
        <Link
          to="/app"
          onClick={onCloseMobile}
          className="flex items-center gap-2.5 overflow-hidden"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs">
            <Mic className="h-4 w-4" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold tracking-tight text-zinc-900">
                Voiceflow AI
              </p>
              <p className="truncate text-[11px] text-zinc-400">Workspace</p>
            </div>
          )}
        </Link>

        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        )}

        {onToggleCollapse && !collapsed && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Collapse sidebar"
            className="hidden rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700 lg:inline-flex"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto px-3 py-4">
        {!collapsed && (
          <p className="mb-2 px-2.5 text-[11px] font-medium uppercase tracking-wider text-zinc-400">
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

        <div className="my-5 border-t border-zinc-100" />

        {!collapsed && (
          <p className="mb-2 px-2.5 text-[11px] font-medium uppercase tracking-wider text-zinc-400">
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
          <div className="mt-4 hidden justify-center lg:flex">
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="rounded-lg p-2 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          </div>
        )}
      </nav>

      {/* User profile footer */}
      <div className="shrink-0 border-t border-zinc-100 p-3">
        <div
          className={`flex items-center gap-2.5 rounded-lg p-1.5 ${
            collapsed ? 'justify-center' : ''
          }`}
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200/70">
            {getInitials(user?.name)}
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-zinc-900">
                {user?.name || 'User'}
              </p>
              <p className="truncate text-[11px] text-zinc-500">{user?.email || ''}</p>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onLogout}
          disabled={loggingOut}
          title={collapsed ? 'Sign out' : undefined}
          className={`mt-2 inline-flex w-full items-center gap-2 rounded-lg border border-zinc-200/80 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 hover:text-zinc-900 disabled:opacity-60 ${
            collapsed ? 'justify-center' : 'justify-center'
          }`}
        >
          {loggingOut ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <LogOut className="h-3.5 w-3.5 text-zinc-500" />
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
    <div className="flex min-h-screen bg-zinc-50 text-zinc-900">
      {/* Desktop sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-zinc-200/80 transition-[width] duration-200 ease-out lg:sticky lg:top-0 lg:block lg:h-screen ${
          sidebarCollapsed ? 'w-[72px]' : 'w-64'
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
            className="fixed inset-0 bg-zinc-900/30 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-50 w-72 max-w-[82vw] border-r border-zinc-200 bg-white shadow-xl">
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
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-4 border-b border-zinc-200/80 bg-white/90 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition hover:bg-zinc-50 hover:text-zinc-900 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden text-zinc-400 sm:inline">Voiceflow AI</span>
              <span className="hidden text-zinc-300 sm:inline">/</span>
              <span className="truncate font-medium text-zinc-900">{pageTitle}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={loadHealth}
              title="Refresh API & database status"
              className="hidden items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-600 transition hover:bg-zinc-50 sm:inline-flex"
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  apiHealth.loading
                    ? 'bg-zinc-300'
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

            <Link
              to="/app/voice"
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white shadow-xs transition hover:bg-indigo-700"
            >
              <Mic className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Voice Assistant</span>
              <span className="sm:hidden">Voice</span>
            </Link>
          </div>
        </header>

        {/* Page outlet */}
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto w-full max-w-6xl">
            <Outlet context={{ apiHealth, reloadHealth: loadHealth }} />
          </div>
        </main>
      </div>
    </div>
  );
}
