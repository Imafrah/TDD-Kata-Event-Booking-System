import { Calendar, MapPin, Users } from 'lucide-react';
import { EventItem } from '../types/api';
import {
  formatCategoryLabel,
  formatCurrency,
  formatDateTime,
  getCategoryDotClass
} from '../utils/format';

interface EventCardProps {
  event: EventItem;
  onBookClick: (event: EventItem) => void;
}

export function EventCard({ event, onBookClick }: EventCardProps) {
  const isPast = new Date(event.dateTime).getTime() <= Date.now();
  const isSoldOut = event.seatsAvailable <= 0;
  const isDisabled = isPast || isSoldOut;

  const buttonLabel = isPast
    ? 'Event started'
    : isSoldOut
      ? 'Sold out'
      : 'Book';

  return (
    <article className="flex flex-col justify-between rounded-[12px] border border-black/15 bg-[#f8eee8] transition-colors duration-150 ease-ui hover:border-black">
      <div className="p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 rounded-[6px] border border-black/10 bg-[#fdf8f5] px-2 py-0.5 text-[12px] font-medium text-black">
            <span
              className={`h-2 w-2 rounded-full ${getCategoryDotClass(event.category)}`}
              aria-hidden="true"
            />
            <span>{formatCategoryLabel(event.category)}</span>
          </div>
          <span className="font-mono text-[12px] tabular-nums text-black/60">
            {event.eventCode}
          </span>
        </div>

        <h3 className="font-display mt-3.5 text-[20px] leading-[26px] font-semibold text-black">
          {event.name}
        </h3>

        <div className="mt-4 space-y-2 text-[13px] leading-[20px] text-black/75">
          <div className="flex items-center gap-2.5">
            <MapPin className="h-4 w-4 shrink-0 text-black/50" strokeWidth={1.5} />
            <span className="truncate">{event.venue}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <Calendar className="h-4 w-4 shrink-0 text-black/50" strokeWidth={1.5} />
            <span className="tabular-nums">{formatDateTime(event.dateTime)}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <Users className="h-4 w-4 shrink-0 text-black/50" strokeWidth={1.5} />
            {isSoldOut ? (
              <span className="font-medium tabular-nums text-[#dc2626]">0 seats remaining</span>
            ) : event.seatsAvailable <= 10 ? (
              <span className="font-medium tabular-nums text-[#c2410c]">
                {event.seatsAvailable} seats remaining
              </span>
            ) : (
              <span className="font-medium tabular-nums text-[#15803d]">
                {event.seatsAvailable} seats available
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Perforated box-office ticket stub */}
      <div className="relative border-t border-dashed border-black/20 px-5 py-4">
        <span
          aria-hidden="true"
          className="absolute -left-[6px] -top-[6px] h-3 w-3 rounded-full border-r border-black/20 bg-[#fdf8f5]"
        />
        <span
          aria-hidden="true"
          className="absolute -right-[6px] -top-[6px] h-3 w-3 rounded-full border-l border-black/20 bg-[#fdf8f5]"
        />

        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-[12px] leading-[16px] text-black/55">Ticket price</p>
            <p className="mt-0.5 font-mono text-[20px] leading-[24px] font-medium tabular-nums text-black">
              {formatCurrency(event.ticketPrice)}
            </p>
          </div>

          <button
            type="button"
            disabled={isDisabled}
            onClick={() => onBookClick(event)}
            className={`h-9 rounded-[8px] px-4 text-[14px] font-medium transition-colors duration-150 ease-ui focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5400] ${
              isDisabled
                ? 'cursor-not-allowed border border-black/15 bg-[#f9e2e1] text-black/45'
                : 'border border-black bg-[#ff5400] text-black hover:bg-black hover:text-[#fdf8f5] active:scale-[0.98]'
            }`}
          >
            {buttonLabel}
          </button>
        </div>
      </div>
    </article>
  );
}
