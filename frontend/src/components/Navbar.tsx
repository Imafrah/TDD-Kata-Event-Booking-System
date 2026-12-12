import { CalendarDays, LogOut, ShieldCheck, Ticket } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, logout } = useAuth();

  if (!user) return null;

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex h-9 items-center gap-2 rounded-[8px] px-3.5 text-[14px] font-medium transition-colors duration-150 ease-ui ${
      isActive
        ? 'bg-[#ff5400] text-black border border-black'
        : 'text-black/70 hover:bg-[#f8eee8] hover:text-black border border-transparent'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-black/15 bg-[#fdf8f5]">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <NavLink
            to="/"
            className="flex items-center gap-2.5 text-black focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5400] rounded-[8px]"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-[8px] border border-black bg-[#ff5400]">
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
            <span className="font-display text-[19px] font-bold tracking-tight text-black">
              TicketPulse
            </span>
          </NavLink>

          <nav className="flex items-center gap-1.5" aria-label="Primary">
            <NavLink to="/" end className={linkClass}>
              <CalendarDays className="h-4 w-4" strokeWidth={1.5} />
              <span>Upcoming events</span>
            </NavLink>
            <NavLink to="/bookings" className={linkClass}>
              <Ticket className="h-4 w-4" strokeWidth={1.5} />
              <span>My bookings</span>
            </NavLink>
            {user.role === 'admin' && (
              <NavLink to="/admin" className={linkClass}>
                <ShieldCheck className="h-4 w-4" strokeWidth={1.5} />
                <span>Admin console</span>
              </NavLink>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2 text-[13px] sm:flex">
            <span className="font-medium text-black">{user.name}</span>
            <span className="rounded-[6px] border border-black/15 bg-[#f9e2e1] px-2 py-0.5 font-mono text-[12px] text-black">
              {user.role === 'admin' ? 'Admin' : 'Member'}
            </span>
          </div>
          <button
            type="button"
            onClick={logout}
            className="inline-flex h-9 items-center gap-2 rounded-[8px] border border-black/20 bg-[#f8eee8] px-3 text-[13px] font-medium text-black transition-colors duration-150 ease-ui hover:border-black hover:bg-[#f9e2e1]"
          >
            <LogOut className="h-4 w-4" strokeWidth={1.5} />
            <span>Sign out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
