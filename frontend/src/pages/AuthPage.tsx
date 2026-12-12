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
    <div className="flex min-h-screen items-center justify-center bg-[#fdf8f5] px-6 py-12 text-black">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-[16px] border border-black bg-[#fdf8f5] lg:grid-cols-12">
        {/* Left studio orange showcase panel */}
        <div className="flex flex-col justify-between border-b border-black bg-[#ff5400] p-8 text-black lg:col-span-6 lg:border-b-0 lg:border-r lg:p-10">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-[8px] border border-black bg-[#fdf8f5]">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 20 20"
                    fill="none"
                    aria-hidden="true"
                    className="text-black"
                  >
                    <path
                      d="M2.5 5.5A1.5 1.5 0 0 1 4 4h12a1.5 1.5 0 0 1 1.5 1.5v2.25a2.25 2.25 0 0 0 0 4.5v2.25A1.5 1.5 0 0 1 16 16H4a1.5 1.5 0 0 1-1.5-1.5v-2.25a2.25 2.25 0 0 0 0-4.5V5.5Z"
                      stroke="currentColor"
                      strokeWidth="1.6"
                    />
                    <path
                      d="M12.5 4.5v11"
                      stroke="currentColor"
                      strokeWidth="1.4"
                      strokeDasharray="2 2"
                    />
                  </svg>
                </span>
                <span className="font-display text-[20px] font-bold tracking-tight">
                  TicketPulse
                </span>
              </div>

              <span className="rounded-[6px] border border-black bg-[#fdf8f5] px-2.5 py-1 font-mono text-[12px] font-medium">
                Box Office
              </span>
            </div>

            <h1 className="font-display mt-10 text-[34px] leading-[38px] font-bold tracking-[-0.02em] text-black">
              Live events, seat maps, and instant passes
            </h1>
            <p className="mt-4 max-w-md text-[15px] leading-[22px] text-black/85">
              Reserve tickets for concerts, conferences, sports fixtures, and theatre shows with
              price-locked bookings and instant cancellations.
            </p>
          </div>

          <div className="mt-10 space-y-4">
            {/* Tactile paper pass preview */}
            <div className="rounded-[12px] border border-black bg-[#fdf8f5]">
              <div className="flex items-center justify-between px-4 py-3">
                <div className="flex items-center gap-2 text-[12px] font-medium text-black">
                  <span className="h-2 w-2 rounded-full bg-[#ff5400]" />
                  <span>Concert</span>
                </div>
                <span className="font-mono text-[12px] text-black/65">CONC-2027-01</span>
              </div>
              <div className="border-t border-dashed border-black/25 px-4 py-3.5">
                <p className="font-display text-[16px] font-semibold text-black">
                  Neon Horizons Live Tour
                </p>
                <div className="mt-1 flex items-center justify-between text-[13px] text-black/70">
                  <span>Madison Square Arena</span>
                  <span className="font-mono font-medium tabular-nums text-black">$89.00</span>
                </div>
              </div>
            </div>

            {/* Demo quick-fill */}
            <div className="rounded-[12px] border border-black bg-[#f8eee8] p-4">
              <p className="text-[12px] font-medium text-black/75">Quick demo credentials</p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => fillDemo('alex@ticketpulse.com', 'User@123')}
                  className="h-8 rounded-[8px] border border-black bg-[#fdf8f5] px-3 text-[12px] font-medium text-black transition-colors duration-150 ease-ui hover:bg-[#f9e2e1]"
                >
                  Fill member account
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo('admin@ticketpulse.com', 'Admin@123')}
                  className="h-8 rounded-[8px] border border-black bg-black px-3 text-[12px] font-medium text-[#fdf8f5] transition-colors duration-150 ease-ui hover:bg-[#222222]"
                >
                  Fill admin account
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right auth form */}
        <div className="flex flex-col justify-center bg-[#fdf8f5] p-8 lg:col-span-6 lg:p-10">
          <div className="mb-6 grid grid-cols-2 rounded-[10px] border border-black/20 bg-[#f8eee8] p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`h-9 rounded-[8px] text-[13px] font-medium transition-colors duration-150 ease-ui ${
                mode === 'login'
                  ? 'border border-black bg-[#fdf8f5] text-black'
                  : 'text-black/60 hover:text-black'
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
              className={`h-9 rounded-[8px] text-[13px] font-medium transition-colors duration-150 ease-ui ${
                mode === 'register'
                  ? 'border border-black bg-[#fdf8f5] text-black'
                  : 'text-black/60 hover:text-black'
              }`}
            >
              Create account
            </button>
          </div>

          <h2 className="font-display text-[24px] leading-[30px] font-bold text-black">
            {mode === 'login' ? 'Sign in to TicketPulse' : 'Create a member account'}
          </h2>
          <p className="mt-1 text-[14px] leading-[20px] text-black/65">
            {mode === 'login'
              ? 'Access upcoming events and your ticket reservations'
              : 'Register with your email to start booking seats'}
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'register' && (
              <div>
                <label htmlFor="auth-name" className="block text-[13px] font-medium text-black/80">
                  Full name
                </label>
                <div className="relative mt-1.5">
                  <User
                    className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-black/45"
                    strokeWidth={1.5}
                  />
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Jane Doe"
                    className="h-10 w-full rounded-[8px] border border-black/25 bg-white pl-9 pr-3.5 text-[14px] text-black placeholder-black/40 focus:border-[#ff5400] focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-[13px] font-medium text-black/80">
                Email
              </label>
              <div className="relative mt-1.5">
                <Mail
                  className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-black/45"
                  strokeWidth={1.5}
                />
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="h-10 w-full rounded-[8px] border border-black/25 bg-white pl-9 pr-3.5 text-[14px] text-black placeholder-black/40 focus:border-[#ff5400] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-[13px] font-medium text-black/80"
              >
                Password
              </label>
              <div className="relative mt-1.5">
                <Lock
                  className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-black/45"
                  strokeWidth={1.5}
                />
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="h-10 w-full rounded-[8px] border border-black/25 bg-white pl-9 pr-3.5 text-[14px] text-black placeholder-black/40 focus:border-[#ff5400] focus:outline-none"
                />
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-[8px] border border-[#dc2626] bg-[#f9e2e1] px-3.5 py-2.5 text-[13px] text-[#991b1b]"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="h-11 w-full rounded-[8px] border border-black bg-black text-[14px] font-medium text-[#fdf8f5] transition-colors duration-150 ease-ui hover:bg-[#ff5400] hover:text-black active:scale-[0.98] disabled:opacity-50"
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
