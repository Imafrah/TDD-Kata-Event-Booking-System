import { CalendarDays, LogOut, ShieldCheck, Ticket } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, logout } = useAuth();

  if (!user) return null;

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex h-9 items-center gap-2 rounded-[8px] px-3.5 text-[14px] font-medium transition-colors duration-150 ease-ui ${
      isActive
        ? 'border-2 border-[#16110a] bg-[#b6fe00] text-[#16110a] shadow-[2px_2px_0_#16110a]'
        : 'border border-transparent text-[#fff1a2] hover:border-[#b6fe00]/40 hover:bg-[#034102] hover:text-[#b6fe00]'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b-2 border-[#16110a] bg-[#013900]">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <NavLink
            to="/"
            className="flex items-center gap-2.5 rounded-[8px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#b6fe00]"
          >
            <span className="flex h-9 w-9 -rotate-3 items-center justify-center rounded-[8px] border-2 border-[#16110a] bg-[#ff7e00] shadow-[2px_2px_0_#16110a]">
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
            <span className="font-heading text-[26px] leading-none font-extrabold tracking-[-0.02em] uppercase text-[#fff8e7]">
              TicketPulse
            </span>
          </NavLink>

          <nav className="flex items-center gap-2" aria-label="Primary">
            <NavLink to="/" end className={linkClass}>
              <CalendarDays className="h-4 w-4" strokeWidth={1.75} />
              <span>Upcoming events</span>
            </NavLink>
            <NavLink to="/bookings" className={linkClass}>
              <Ticket className="h-4 w-4" strokeWidth={1.75} />
              <span>My bookings</span>
            </NavLink>
            {user.role === 'admin' && (
              <NavLink to="/admin" className={linkClass}>
                <ShieldCheck className="h-4 w-4" strokeWidth={1.75} />
                <span>Admin console</span>
              </NavLink>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2 text-[13px] sm:flex">
            <span className="font-medium text-[#fff8e7]">{user.name}</span>
            <span className="rounded-[6px] border border-[#16110a] bg-[#fcd805] px-2 py-0.5 font-mono text-[11px] font-medium text-[#16110a]">
              {user.role === 'admin' ? 'Admin' : 'Member'}
            </span>
          </div>
          <button
            type="button"
            onClick={logout}
            className="inline-flex h-9 items-center gap-2 rounded-[8px] border-2 border-[#16110a] bg-[#fff1a2] px-3 text-[13px] font-medium text-[#16110a] shadow-[2px_2px_0_#16110a] transition-colors duration-150 ease-ui hover:bg-[#ff7e00]"
          >
            <LogOut className="h-4 w-4" strokeWidth={1.75} />
            <span>Sign out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
