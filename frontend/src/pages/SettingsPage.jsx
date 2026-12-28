import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  Clock,
  Loader2,
  LogOut,
  Mail,
  RefreshCw,
  ShieldCheck,
  User,
} from 'lucide-react';
import { Card, CardBody, CardHeader } from '../components/ui/Card.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { getInitials } from '../utils/date.js';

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
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Settings</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Review your account profile and active session security.
        </p>
      </div>

      {/* Profile card */}
      <Card>
        <CardHeader
          title="User Profile"
          description="Live account data retrieved from GET /api/auth/me"
          action={
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 shadow-xs transition hover:bg-zinc-50 disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          }
        />
        <CardBody className="space-y-5">
          {refreshMessage && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
              {refreshMessage}
            </div>
          )}
          {refreshError && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              {refreshError}
            </div>
          )}

          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-sm font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200">
              {getInitials(user?.name)}
            </div>
            <div className="min-w-0">
              <p className="truncate text-base font-semibold text-zinc-900">{user?.name}</p>
              <p className="truncate text-sm text-zinc-500">{user?.email}</p>
            </div>
          </div>

          <dl className="grid gap-4 border-t border-zinc-100 pt-5 text-sm sm:grid-cols-2">
            <div className="flex items-start gap-2.5">
              <User className="mt-0.5 h-4 w-4 text-zinc-400" />
              <div>
                <dt className="text-xs text-zinc-500">Full name</dt>
                <dd className="font-medium text-zinc-900">{user?.name || '—'}</dd>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Mail className="mt-0.5 h-4 w-4 text-zinc-400" />
              <div>
                <dt className="text-xs text-zinc-500">Email address</dt>
                <dd className="font-medium text-zinc-900">{user?.email || '—'}</dd>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Clock className="mt-0.5 h-4 w-4 text-zinc-400" />
              <div>
                <dt className="text-xs text-zinc-500">Timezone</dt>
                <dd className="font-mono text-xs text-zinc-800">{user?.timezone || 'UTC'}</dd>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Calendar className="mt-0.5 h-4 w-4 text-zinc-400" />
              <div>
                <dt className="text-xs text-zinc-500">Member since</dt>
                <dd className="text-zinc-800">
                  {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'}
                </dd>
              </div>
            </div>
          </dl>

          <p className="text-xs text-zinc-400">
            Profile editing and application preferences will be added after core CRUD modules.
          </p>
        </CardBody>
      </Card>

      {/* Session & Security card */}
      <Card>
        <CardHeader
          title="Session & Security"
          description="How your Voiceflow AI session is protected"
        />
        <CardBody className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-medium text-zinc-900">HttpOnly JWT session active</p>
              <p className="mt-0.5 text-xs text-zinc-500">
                Tokens are stored in an HttpOnly cookie (not localStorage) and revoked server-side
                when you sign out.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            disabled={signingOut}
            className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-xs font-medium text-zinc-700 shadow-xs transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-60"
          >
            {signingOut ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <LogOut className="h-3.5 w-3.5" />
            )}
            {signingOut ? 'Signing out...' : 'Sign out'}
          </button>
        </CardBody>
      </Card>
    </div>
  );
}
