import { CalendarDays, LogOut, ShieldCheck, Ticket } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, logout } = useAuth();

  if (!user) return null;

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex h-9 items-center gap-2 rounded-[8px] px-3 text-[14px] font-medium transition-colors duration-150 ease-ui ${
      isActive
        ? 'bg-[#262421] text-[#efe9de] border border-[#efe9de]/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
        : 'text-[#aaa398] hover:bg-[#1c1a18] hover:text-[#efe9de] border border-transparent'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-[#efe9de]/8 bg-[#12110f]">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <NavLink
            to="/"
            className="flex items-center gap-2.5 text-[#efe9de] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e86f3a]/60 rounded-[8px]"
          >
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
          </NavLink>

          <nav className="flex items-center gap-1" aria-label="Primary">
            <NavLink to="/" end className={linkClass}>
              <CalendarDays className="h-4 w-4 text-[#8a847a]" strokeWidth={1.5} />
              <span>Upcoming events</span>
            </NavLink>
            <NavLink to="/bookings" className={linkClass}>
              <Ticket className="h-4 w-4 text-[#8a847a]" strokeWidth={1.5} />
              <span>My bookings</span>
            </NavLink>
            {user.role === 'admin' && (
              <NavLink to="/admin" className={linkClass}>
                <ShieldCheck className="h-4 w-4 text-[#8a847a]" strokeWidth={1.5} />
                <span>Admin console</span>
              </NavLink>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden items-center gap-2.5 text-[13px] sm:flex">
            <span className="text-[#efe9de] font-medium">{user.name}</span>
            <span className="rounded-[6px] border border-[#efe9de]/10 bg-[#1c1a18] px-2 py-0.5 font-mono text-[12px] text-[#aaa398]">
              {user.role === 'admin' ? 'Admin' : 'Member'}
            </span>
          </div>
          <button
            type="button"
            onClick={logout}
            className="inline-flex h-9 items-center gap-2 rounded-[8px] border border-[#efe9de]/10 bg-[#1c1a18] px-3 text-[13px] font-medium text-[#aaa398] transition-colors duration-150 ease-ui hover:border-[#efe9de]/20 hover:text-[#efe9de]"
          >
            <LogOut className="h-4 w-4 text-[#8a847a]" strokeWidth={1.5} />
            <span>Sign out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
