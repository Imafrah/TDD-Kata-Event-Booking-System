import React, { useState } from 'react';
import { Lock, Mail, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function AuthPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register(name, email, password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (demoEmail: string, demoPass: string) => {
    setMode('login');
    setEmail(demoEmail);
    setPassword(demoPass);
    setError(null);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#013900] px-6 py-12 text-[#16110a]">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-[16px] border-2 border-[#16110a] bg-[#fff8e7] shadow-[6px_6px_0_#16110a] lg:grid-cols-12">
        {/* Left stage orange sticker-book showcase */}
        <div className="relative flex flex-col justify-between border-b-2 border-[#16110a] bg-[#ff7e00] p-8 text-[#16110a] lg:col-span-6 lg:border-b-0 lg:border-r-2 lg:p-10">
          <div>
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 -rotate-3 items-center justify-center rounded-[8px] border-2 border-[#16110a] bg-[#b6fe00] shadow-[2px_2px_0_#16110a]">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 20 20"
                    fill="none"
                    aria-hidden="true"
                    className="text-[#16110a]"
                  >
                    <path
                      d="M2.5 5.5A1.5 1.5 0 0 1 4 4h12a1.5 1.5 0 0 1 1.5 1.5v2.25a2.25 2.25 0 0 0 0 4.5v2.25A1.5 1.5 0 0 1 16 16H4a1.5 1.5 0 0 1-1.5-1.5v-2.25a2.25 2.25 0 0 0 0-4.5V5.5Z"
                      stroke="currentColor"
                      strokeWidth="1.75"
                    />
                    <path
                      d="M12.5 4.5v11"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeDasharray="2 2"
                    />
                  </svg>
                </span>
                <span className="font-heading text-[28px] leading-none font-extrabold tracking-[-0.02em] uppercase">
                  TicketPulse
                </span>
              </div>

              <span className="rotate-2 rounded-[6px] border-2 border-[#16110a] bg-[#fcd805] px-2.5 py-0.5 font-mono text-[12px] font-medium shadow-[2px_2px_0_#16110a]">
                Box Office
              </span>
            </div>

            <h1 className="font-heading mt-8 text-[50px] leading-[46px] font-extrabold tracking-[-0.02em] uppercase text-[#16110a]">
              Stick with live moments
            </h1>
            <p className="font-note mt-2 -rotate-1 text-[20px] text-[#16110a]">
              grab your seat before doors open
            </p>
            <p className="mt-4 max-w-md text-[15px] leading-[22px] text-[#16110a]/85">
              Browse concerts, conferences, sports fixtures, and theatre dates. Book passes with
              locked prices and atomic seat inventory.
            </p>
          </div>

          <div className="mt-10 space-y-5">
            {/* Taped sample ticket sticker */}
            <div className="relative rounded-[12px] border-2 border-[#16110a] bg-[#fff8e7] shadow-[4px_4px_0_#16110a]">
              {/* Masking tape strip */}
              <span
                aria-hidden="true"
                className="absolute -top-3 left-6 h-5 w-20 -rotate-2 border border-[#16110a]/40 bg-[#fff1a2]/95"
              />
              <div className="flex items-center justify-between px-4 pt-4 pb-2.5">
                <span className="rounded-[6px] border border-[#16110a] bg-[#b6fe00] px-2 py-0.5 text-[12px] font-semibold">
                  Concert
                </span>
                <span className="rounded-[6px] border border-[#16110a] bg-[#fcd805] px-2 py-0.5 font-mono text-[11px] font-medium">
                  CONC-2027-01
                </span>
              </div>
              <div className="border-t-2 border-dashed border-[#16110a]/25 px-4 py-3">
                <p className="font-heading text-[22px] leading-none font-bold uppercase text-[#16110a]">
                  Neon Horizons Live Tour
                </p>
                <div className="mt-1.5 flex items-center justify-between text-[13px] text-[#16110a]/75">
                  <span>Madison Square Arena</span>
                  <span className="font-mono font-semibold tabular-nums text-[#16110a]">
                    $89.00
                  </span>
                </div>
              </div>
            </div>

            {/* Demo quick-fill */}
            <div className="rounded-[12px] border-2 border-[#16110a] bg-[#fff1a2] p-4 shadow-[3px_3px_0_#16110a]">
              <p className="font-mono text-[12px] font-medium text-[#16110a]">
                Demo credentials
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => fillDemo('alex@ticketpulse.com', 'User@123')}
                  className="h-9 rounded-[8px] border-2 border-[#16110a] bg-[#b6fe00] px-3 text-[12px] font-semibold text-[#16110a] shadow-[2px_2px_0_#16110a] transition-colors duration-150 ease-ui hover:bg-[#fcd805]"
                >
                  Fill member account
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo('admin@ticketpulse.com', 'Admin@123')}
                  className="h-9 rounded-[8px] border-2 border-[#16110a] bg-[#013900] px-3 text-[12px] font-semibold text-[#fff8e7] shadow-[2px_2px_0_#16110a] transition-colors duration-150 ease-ui hover:bg-[#16110a]"
                >
                  Fill admin account
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right auth form */}
        <div className="flex flex-col justify-center bg-[#fff8e7] p-8 lg:col-span-6 lg:p-10">
          <div className="mb-6 grid grid-cols-2 gap-1.5 rounded-[10px] border-2 border-[#16110a] bg-[#fff1a2] p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`h-9 rounded-[7px] text-[13px] font-semibold transition-colors duration-150 ease-ui ${
                mode === 'login'
                  ? 'border-2 border-[#16110a] bg-[#b6fe00] text-[#16110a]'
                  : 'text-[#16110a]/70 hover:text-[#16110a]'
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`h-9 rounded-[7px] text-[13px] font-semibold transition-colors duration-150 ease-ui ${
                mode === 'register'
                  ? 'border-2 border-[#16110a] bg-[#b6fe00] text-[#16110a]'
                  : 'text-[#16110a]/70 hover:text-[#16110a]'
              }`}
            >
              Create account
            </button>
          </div>

          <h2 className="font-heading text-[34px] leading-[34px] font-bold uppercase text-[#16110a]">
            {mode === 'login' ? 'Sign in to TicketPulse' : 'Create member account'}
          </h2>
          <p className="mt-1.5 text-[14px] leading-[20px] text-[#16110a]/70">
            {mode === 'login'
              ? 'Access upcoming events and your ticket reservations'
              : 'Register with your email to reserve seats'}
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'register' && (
              <div>
                <label htmlFor="auth-name" className="block text-[13px] font-semibold text-[#16110a]">
                  Full name
                </label>
                <div className="relative mt-1.5">
                  <User
                    className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#16110a]/50"
                    strokeWidth={1.75}
                  />
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Jane Doe"
                    className="h-10 w-full rounded-[8px] border-2 border-[#16110a] bg-white pl-9 pr-3.5 text-[14px] text-[#16110a] placeholder-[#16110a]/40 focus:bg-[#fff1a2]/40 focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-[13px] font-semibold text-[#16110a]">
                Email
              </label>
              <div className="relative mt-1.5">
                <Mail
                  className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#16110a]/50"
                  strokeWidth={1.75}
                />
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="h-10 w-full rounded-[8px] border-2 border-[#16110a] bg-white pl-9 pr-3.5 text-[14px] text-[#16110a] placeholder-[#16110a]/40 focus:bg-[#fff1a2]/40 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-[13px] font-semibold text-[#16110a]"
              >
                Password
              </label>
              <div className="relative mt-1.5">
                <Lock
                  className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#16110a]/50"
                  strokeWidth={1.75}
                />
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="h-10 w-full rounded-[8px] border-2 border-[#16110a] bg-white pl-9 pr-3.5 text-[14px] text-[#16110a] placeholder-[#16110a]/40 focus:bg-[#fff1a2]/40 focus:outline-none"
                />
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-[8px] border-2 border-[#16110a] bg-[#ff7e00]/25 px-3.5 py-2.5 text-[13px] font-medium text-[#16110a]"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="h-11 w-full rounded-[8px] border-2 border-[#16110a] bg-[#b6fe00] text-[14px] font-semibold text-[#16110a] shadow-[3px_3px_0_#16110a] transition-colors duration-150 ease-ui hover:bg-[#ff7e00] active:translate-x-[1px] active:translate-y-[1px] disabled:opacity-50"
            >
              {loading
                ? 'Signing in'
                : mode === 'login'
                  ? 'Sign in'
                  : 'Create account'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
