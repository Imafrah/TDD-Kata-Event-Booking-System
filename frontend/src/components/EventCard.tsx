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
    <article className="flex flex-col justify-between rounded-[12px] border border-[#efe9de]/8 bg-[#1c1a18] transition-colors duration-150 ease-ui hover:border-[#efe9de]/16">
      <div className="p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 text-[12px] text-[#aaa398]">
            <span
              className={`h-1.5 w-1.5 rounded-full ${getCategoryDotClass(event.category)}`}
              aria-hidden="true"
            />
            <span>{formatCategoryLabel(event.category)}</span>
          </div>
          <span className="font-mono text-[12px] tabular-nums text-[#8a847a]">
            {event.eventCode}
          </span>
        </div>

        <h3 className="mt-3 text-[18px] leading-[24px] font-medium text-[#efe9de]">
          {event.name}
        </h3>

        <div className="mt-4 space-y-2 text-[13px] leading-[20px] text-[#aaa398]">
          <div className="flex items-center gap-2.5">
            <MapPin className="h-4 w-4 shrink-0 text-[#8a847a]" strokeWidth={1.5} />
            <span className="truncate">{event.venue}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <Calendar className="h-4 w-4 shrink-0 text-[#8a847a]" strokeWidth={1.5} />
            <span className="tabular-nums">{formatDateTime(event.dateTime)}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <Users className="h-4 w-4 shrink-0 text-[#8a847a]" strokeWidth={1.5} />
            {isSoldOut ? (
              <span className="tabular-nums text-[#e5484d]">0 seats remaining</span>
            ) : event.seatsAvailable <= 10 ? (
              <span className="tabular-nums text-[#e86f3a]">
                {event.seatsAvailable} seats remaining
              </span>
            ) : (
              <span className="tabular-nums text-[#4cc38a]">
                {event.seatsAvailable} seats available
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Box-office ticket stub divider */}
      <div className="relative border-t border-dashed border-[#efe9de]/12 px-5 py-4">
        <span
          aria-hidden="true"
          className="absolute -left-[5px] -top-[5px] h-2.5 w-2.5 rounded-full border-r border-[#efe9de]/12 bg-[#161513]"
        />
        <span
          aria-hidden="true"
          className="absolute -right-[5px] -top-[5px] h-2.5 w-2.5 rounded-full border-l border-[#efe9de]/12 bg-[#161513]"
        />

        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-[12px] leading-[16px] text-[#8a847a]">Ticket price</p>
            <p className="mt-0.5 font-mono text-[20px] leading-[24px] font-medium tabular-nums text-[#efe9de]">
              {formatCurrency(event.ticketPrice)}
            </p>
          </div>

          <button
            type="button"
            disabled={isDisabled}
            onClick={() => onBookClick(event)}
            className={`h-9 rounded-[8px] px-4 text-[14px] font-medium transition-colors duration-150 ease-ui focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e86f3a]/60 ${
              isDisabled
                ? 'cursor-not-allowed border border-[#efe9de]/8 bg-[#262421] text-[#8a847a]'
                : 'bg-[#efe9de] text-[#161513] hover:bg-[#e4ddd0] active:scale-[0.98]'
            }`}
          >
            {buttonLabel}
          </button>
        </div>
      </div>
    </article>
  );
}
