import { Calendar, MapPin, Users } from 'lucide-react';
import { EventItem } from '../types/api';
import {
  formatCategoryLabel,
  formatCurrency,
  formatDateTime,
  getCategoryTagClass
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
    <article className="relative flex flex-col justify-between rounded-[12px] border-2 border-[#16110a] bg-[#fff8e7] text-[#16110a] shadow-[4px_4px_0_#16110a] transition-colors duration-150 ease-ui hover:bg-[#fff1a2]">
      {/* Subtle masking tape strip */}
      <span
        aria-hidden="true"
        className="absolute -top-2.5 left-5 h-4 w-16 -rotate-2 border border-[#16110a]/40 bg-[#fff1a2]"
      />

      <div className="p-5 pt-6">
        <div className="flex items-center justify-between gap-3">
          <span
            className={`inline-flex items-center rounded-[6px] border border-[#16110a] px-2.5 py-0.5 text-[12px] font-semibold ${getCategoryTagClass(
              event.category
            )}`}
          >
            {formatCategoryLabel(event.category)}
          </span>
          <span className="rounded-[6px] border border-[#16110a] bg-[#fcd805] px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums text-[#16110a]">
            {event.eventCode}
          </span>
        </div>

        <h3 className="font-heading mt-3.5 text-[23px] leading-[28px] font-semibold tracking-[-0.015em] text-[#16110a]">
          {event.name}
        </h3>

        <div className="mt-4 space-y-2 text-[13px] leading-[20px] text-[#16110a]/80">
          <div className="flex items-center gap-2.5">
            <MapPin className="h-4 w-4 shrink-0 text-[#16110a]/60" strokeWidth={1.75} />
            <span className="truncate font-medium">{event.venue}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <Calendar className="h-4 w-4 shrink-0 text-[#16110a]/60" strokeWidth={1.75} />
            <span className="tabular-nums">{formatDateTime(event.dateTime)}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <Users className="h-4 w-4 shrink-0 text-[#16110a]/60" strokeWidth={1.75} />
            {isSoldOut ? (
              <span className="font-semibold tabular-nums text-[#b91c1c]">
                0 seats remaining
              </span>
            ) : event.seatsAvailable <= 10 ? (
              <span className="inline-flex items-center gap-2">
                <span className="font-semibold tabular-nums text-[#c2410c]">
                  {event.seatsAvailable} seats left
                </span>
                <span className="font-note text-[14px] text-[#16110a]">going fast</span>
              </span>
            ) : (
              <span className="font-semibold tabular-nums text-[#034102]">
                {event.seatsAvailable} seats available
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Perforated box-office stub */}
      <div className="relative border-t-2 border-dashed border-[#16110a]/25 px-5 py-4">
        <span
          aria-hidden="true"
          className="absolute -left-[8px] -top-[8px] h-3.5 w-3.5 rounded-full border-r-2 border-[#16110a] bg-[#013900]"
        />
        <span
          aria-hidden="true"
          className="absolute -right-[8px] -top-[8px] h-3.5 w-3.5 rounded-full border-l-2 border-[#16110a] bg-[#013900]"
        />

        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-[12px] leading-[16px] text-[#16110a]/60">Ticket price</p>
            <p className="mt-0.5 font-mono text-[20px] leading-[24px] font-semibold tabular-nums text-[#16110a]">
              {formatCurrency(event.ticketPrice)}
            </p>
          </div>

          <button
            type="button"
            disabled={isDisabled}
            onClick={() => onBookClick(event)}
            className={`h-9 rounded-[8px] border-2 border-[#16110a] px-4 text-[14px] font-semibold transition-colors duration-150 ease-ui focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff7e00] ${
              isDisabled
                ? 'cursor-not-allowed bg-[#16110a]/10 text-[#16110a]/45'
                : 'bg-[#b6fe00] text-[#16110a] shadow-[2px_2px_0_#16110a] hover:bg-[#ff7e00] active:translate-x-[1px] active:translate-y-[1px]'
            }`}
          >
            {buttonLabel}
          </button>
        </div>
      </div>
    </article>
  );
}
