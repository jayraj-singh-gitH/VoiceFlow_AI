import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Bell,
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  LogOut,
  Mail,
  RefreshCw,
  ShieldCheck,
  Sliders,
  User,
  UserPen,
} from 'lucide-react';
import { Card, CardBody, CardHeader } from '../components/ui/Card.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { getInitials } from '../utils/date.js';

const FUTURE_SETTINGS = [
  {
    icon: UserPen,
    title: 'Profile editing',
    description: 'Update your display name and timezone directly from Settings.',
  },
  {
    icon: Sliders,
    title: 'Application preferences',
    description: 'Customise default task views, sorting behaviour, and workspace layout options.',
  },
  {
    icon: Bell,
    title: 'Notification preferences',
    description: 'Configure delivery channels and reminder timing once notifications are added.',
  },
];

export function SettingsPage() {
  const { user, refreshUser, logout } = useAuth();
  const navigate = useNavigate();

  const [refreshing, setRefreshing] = useState(false);
  const [refreshMessage, setRefreshMessage] = useState('');
  const [refreshError, setRefreshError] = useState('');
  const [signingOut, setSigningOut] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    setRefreshMessage('');
    setRefreshError('');
    const updated = await refreshUser();
    setRefreshing(false);
    if (updated) {
      setRefreshMessage('Profile synced with backend.');
    } else {
      setRefreshError('Could not refresh your session. Please sign in again.');
    }
  };

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } catch {
      navigate('/login', { replace: true });
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <div className="animate-fade-in space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
          Settings
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Manage your account information and review your active session.
        </p>
      </div>

      {/* User profile card */}
      <Card>
        <CardHeader
          title="User Profile"
          description="Live account information retrieved from your authenticated session"
          action={
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 shadow-xs transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          }
        />
        <CardBody className="space-y-5">
          {refreshMessage && (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              <span>{refreshMessage}</span>
            </div>
          )}
          {refreshError && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{refreshError}</span>
            </div>
          )}

          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-sm font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200/80 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-500/30">
              {getInitials(user?.name)}
            </div>
            <div className="min-w-0">
              <p className="truncate text-base font-semibold text-slate-900 dark:text-white">
                {user?.name || 'User'}
              </p>
              <p className="truncate text-sm text-slate-500 dark:text-slate-400">
                {user?.email || '—'}
              </p>
            </div>
          </div>

          <dl className="grid gap-3 border-t border-slate-100 pt-5 sm:grid-cols-2 dark:border-slate-800">
            <div className="flex items-start gap-2.5 rounded-lg bg-slate-50/80 px-3.5 py-2.5 dark:bg-[#0d1526]">
              <User className="mt-0.5 h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500" />
              <div className="min-w-0">
                <dt className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Full name
                </dt>
                <dd className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                  {user?.name || '—'}
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-lg bg-slate-50/80 px-3.5 py-2.5 dark:bg-[#0d1526]">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500" />
              <div className="min-w-0">
                <dt className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Email address
                </dt>
                <dd className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                  {user?.email || '—'}
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-lg bg-slate-50/80 px-3.5 py-2.5 dark:bg-[#0d1526]">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500" />
              <div className="min-w-0">
                <dt className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Timezone
                </dt>
                <dd className="truncate font-mono text-xs text-slate-800 dark:text-slate-200">
                  {user?.timezone || 'UTC'}
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-lg bg-slate-50/80 px-3.5 py-2.5 dark:bg-[#0d1526]">
              <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500" />
              <div className="min-w-0">
                <dt className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Member since
                </dt>
                <dd className="text-sm text-slate-800 dark:text-slate-200">
                  {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'}
                </dd>
              </div>
            </div>
          </dl>
        </CardBody>
      </Card>

      {/* Session & Security card */}
      <Card>
        <CardHeader
          title="Session & Security"
          description="Current authentication method and active session controls"
          action={
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/25">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Active session
            </span>
          }
        />
        <CardBody className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
              <ShieldCheck className="h-4.5 w-4.5" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                HttpOnly JWT session
              </p>
              <p className="mt-0.5 max-w-xl text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Your session token is stored in an HttpOnly cookie (not browser storage) and is
                revoked server-side when you sign out.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            disabled={signingOut}
            className="inline-flex h-9 w-fit shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 shadow-xs transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-rose-500/30 dark:hover:bg-rose-500/10 dark:hover:text-rose-300"
          >
            {signingOut ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <LogOut className="h-3.5 w-3.5" />
            )}
            <span>{signingOut ? 'Signing out...' : 'Sign out'}</span>
          </button>
        </CardBody>
      </Card>

      {/* Subtle coming-later section */}
      <Card>
        <CardHeader
          title="Coming later"
          description="Planned settings controls — not yet implemented"
        />
        <CardBody className="grid gap-3 sm:grid-cols-3">
          {FUTURE_SETTINGS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-lg border border-slate-200/70 bg-slate-50/60 p-3.5 dark:border-slate-800 dark:bg-[#0d1526]"
              >
                <Icon className="h-4 w-4 text-slate-400 dark:text-slate-500" />
                <p className="mt-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
                  {item.title}
                </p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                  {item.description}
                </p>
              </div>
            );
          })}
        </CardBody>
      </Card>
    </div>
  );
}
