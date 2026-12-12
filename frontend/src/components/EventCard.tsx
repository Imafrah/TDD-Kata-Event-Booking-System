import { Calendar, MapPin, Tag, Ticket, Users } from 'lucide-react';
import { EventItem } from '../types/api';
import { formatCurrency, formatDateTime, getCategoryBadgeStyle } from '../utils/format';

interface EventCardProps {
  event: EventItem;
  onBookClick: (event: EventItem) => void;
}

export function EventCard({ event, onBookClick }: EventCardProps) {
  const isPast = new Date(event.dateTime).getTime() <= Date.now();
  const isSoldOut = event.seatsAvailable <= 0;
  const isDisabled = isPast || isSoldOut;

  const buttonLabel = isPast
    ? 'Event Started'
    : isSoldOut
      ? 'Sold Out'
      : 'Book';

  return (
    <article className="group flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/75 p-5 shadow-lg shadow-black/20 transition-all hover:border-indigo-500/40 hover:bg-slate-900">
      <div>
        <div className="mb-3 flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${getCategoryBadgeStyle(
              event.category
            )}`}
          >
            <Tag className="h-3 w-3" />
            {event.category}
          </span>
          <span className="rounded-md bg-slate-800/90 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-400">
            {event.eventCode}
          </span>
        </div>

        <h3 className="text-lg font-bold tracking-tight text-white group-hover:text-indigo-300 transition-colors">
          {event.name}
        </h3>

        <div className="mt-3 space-y-2 text-sm text-slate-300">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-indigo-400" />
            <span className="truncate">{event.venue}</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-indigo-400" />
            <span>{formatDateTime(event.dateTime)}</span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0 text-indigo-400" />
            {isSoldOut ? (
              <span className="font-semibold text-rose-400">0 seats remaining</span>
            ) : event.seatsAvailable <= 10 ? (
              <span className="font-semibold text-amber-400">
                Only {event.seatsAvailable} seats left!
              </span>
            ) : (
              <span className="text-emerald-400">{event.seatsAvailable} seats available</span>
            )}
          </div>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-800/80 pt-4">
        <div>
          <p className="text-[11px] uppercase tracking-wider text-slate-400">Ticket Price</p>
          <p className="text-xl font-extrabold text-white">{formatCurrency(event.ticketPrice)}</p>
        </div>

        <button
          type="button"
          disabled={isDisabled}
          onClick={() => onBookClick(event)}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
            isDisabled
              ? 'cursor-not-allowed border border-slate-700 bg-slate-800/70 text-slate-500'
              : 'bg-indigo-600 text-white shadow-md shadow-indigo-500/25 hover:bg-indigo-500 active:scale-[0.99]'
          }`}
        >
          <Ticket className="h-4 w-4" />
          <span>{buttonLabel}</span>
        </button>
      </div>
    </article>
  );
}
