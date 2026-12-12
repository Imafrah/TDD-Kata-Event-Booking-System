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
    <div className="flex min-h-screen items-center justify-center bg-[#161513] px-6 py-12">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-[16px] border border-[#efe9de]/10 bg-[#1c1a18] lg:grid-cols-12">
        {/* Left box-office desk preview */}
        <div className="flex flex-col justify-between border-b border-[#efe9de]/8 bg-[#12110f] p-8 lg:col-span-6 lg:border-b-0 lg:border-r">
          <div>
            <div className="flex items-center gap-2.5 text-[#efe9de]">
              <svg
                width="20"
                height="20"
                viewBox="0 0 20 20"
                fill="none"
                aria-hidden="true"
                className="text-[#e86f3a]"
              >
                <path
                  d="M2.5 5.5A1.5 1.5 0 0 1 4 4h12a1.5 1.5 0 0 1 1.5 1.5v2.25a2.25 2.25 0 0 0 0 4.5v2.25A1.5 1.5 0 0 1 16 16H4a1.5 1.5 0 0 1-1.5-1.5v-2.25a2.25 2.25 0 0 0 0-4.5V5.5Z"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                <path
                  d="M12.5 4.5v11"
                  stroke="currentColor"
                  strokeWidth="1.25"
                  strokeDasharray="2 2"
                />
              </svg>
              <span className="text-[17px] font-medium tracking-tight">TicketPulse</span>
            </div>

            <h1 className="mt-8 text-[28px] leading-[34px] font-medium tracking-[-0.02em] text-[#efe9de]">
              Box office and seat reservations for live events
            </h1>
            <p className="mt-3 text-[14px] leading-[22px] text-[#aaa398]">
              Browse upcoming concerts, conferences, sports fixtures, and theatre performances.
              Reserve exact seat counts with price-locked booking records and cancel before doors open.
            </p>
          </div>

          {/* Concrete sample pass stub */}
          <div className="mt-8 space-y-4">
            <div className="rounded-[12px] border border-[#efe9de]/8 bg-[#1c1a18]">
              <div className="flex items-center justify-between px-4 py-3">
                <div className="flex items-center gap-2 text-[12px] text-[#aaa398]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#e86f3a]" />
                  <span>Concert</span>
                </div>
                <span className="font-mono text-[12px] text-[#8a847a]">CONC-2027-01</span>
              </div>
              <div className="border-t border-dashed border-[#efe9de]/10 px-4 py-3">
                <p className="text-[14px] font-medium text-[#efe9de]">Neon Horizons Live Tour</p>
                <div className="mt-1 flex items-center justify-between text-[12px] text-[#8a847a]">
                  <span>Madison Square Arena</span>
                  <span className="font-mono tabular-nums text-[#efe9de]">$89.00</span>
                </div>
              </div>
            </div>

            <div className="rounded-[10px] border border-[#efe9de]/8 bg-[#161513] p-4">
              <p className="text-[12px] text-[#aaa398]">Demo credentials</p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => fillDemo('alex@ticketpulse.com', 'User@123')}
                  className="h-8 rounded-[6px] border border-[#efe9de]/10 bg-[#262421] px-3 text-[12px] font-medium text-[#efe9de] transition-colors duration-150 ease-ui hover:border-[#efe9de]/20"
                >
                  Fill member account
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo('admin@ticketpulse.com', 'Admin@123')}
                  className="h-8 rounded-[6px] border border-[#efe9de]/10 bg-[#262421] px-3 text-[12px] font-medium text-[#e86f3a] transition-colors duration-150 ease-ui hover:border-[#efe9de]/20"
                >
                  Fill admin account
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right auth form */}
        <div className="flex flex-col justify-center p-8 lg:col-span-6">
          <div className="mb-6 grid grid-cols-2 rounded-[10px] border border-[#efe9de]/8 bg-[#12110f] p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`h-9 rounded-[8px] text-[13px] font-medium transition-colors duration-150 ease-ui ${
                mode === 'login'
                  ? 'bg-[#262421] text-[#efe9de] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                  : 'text-[#8a847a] hover:text-[#efe9de]'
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
                  ? 'bg-[#262421] text-[#efe9de] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                  : 'text-[#8a847a] hover:text-[#efe9de]'
              }`}
            >
              Create account
            </button>
          </div>

          <h2 className="text-[22px] leading-[28px] font-medium text-[#efe9de]">
            {mode === 'login' ? 'Sign in to TicketPulse' : 'Create a member account'}
          </h2>
          <p className="mt-1 text-[13px] leading-[20px] text-[#aaa398]">
            {mode === 'login'
              ? 'Access upcoming events and your ticket reservations'
              : 'Register with your email to reserve seats'}
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'register' && (
              <div>
                <label htmlFor="auth-name" className="block text-[13px] font-medium text-[#aaa398]">
                  Full name
                </label>
                <div className="relative mt-1.5">
                  <User
                    className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#8a847a]"
                    strokeWidth={1.5}
                  />
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Jane Doe"
                    className="h-10 w-full rounded-[8px] border border-[#efe9de]/10 bg-[#12110f] pl-9 pr-3.5 text-[14px] text-[#efe9de] placeholder-[#8a847a] focus:border-[#e86f3a] focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-[13px] font-medium text-[#aaa398]">
                Email
              </label>
              <div className="relative mt-1.5">
                <Mail
                  className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#8a847a]"
                  strokeWidth={1.5}
                />
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="h-10 w-full rounded-[8px] border border-[#efe9de]/10 bg-[#12110f] pl-9 pr-3.5 text-[14px] text-[#efe9de] placeholder-[#8a847a] focus:border-[#e86f3a] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-[13px] font-medium text-[#aaa398]"
              >
                Password
              </label>
              <div className="relative mt-1.5">
                <Lock
                  className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#8a847a]"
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
                  className="h-10 w-full rounded-[8px] border border-[#efe9de]/10 bg-[#12110f] pl-9 pr-3.5 text-[14px] text-[#efe9de] placeholder-[#8a847a] focus:border-[#e86f3a] focus:outline-none"
                />
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-[8px] border border-[#e5484d]/30 bg-[#e5484d]/10 px-3.5 py-2.5 text-[13px] text-[#e5484d]"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="h-10 w-full rounded-[8px] bg-[#efe9de] text-[14px] font-medium text-[#161513] transition-colors duration-150 ease-ui hover:bg-[#e4ddd0] active:scale-[0.98] disabled:opacity-50"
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
