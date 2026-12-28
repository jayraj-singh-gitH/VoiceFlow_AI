import { Link } from 'react-router-dom';
import { Mic } from 'lucide-react';

export function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="flex min-h-screen flex-col justify-center bg-zinc-50 px-4 py-12">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <Link to="/" className="mb-4 inline-flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <Mic className="h-4.5 w-4.5" />
            </div>
            <span className="text-lg font-semibold tracking-tight text-zinc-900">
              Voiceflow AI
            </span>
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">{title}</h1>
          <p className="mt-1.5 text-sm text-zinc-500">{subtitle}</p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs sm:p-7">
          {children}
        </div>

        {footer && <div className="mt-5 text-center text-sm text-zinc-500">{footer}</div>}
      </div>
    </div>
  );
}
