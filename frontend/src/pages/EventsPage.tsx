import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, RotateCcw, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiClient } from '../api/client';
import { BookModal } from '../components/BookModal';
import { EventCard } from '../components/EventCard';
import { useAuth } from '../context/AuthContext';
import { EventItem, EventSearchParams } from '../types/api';

const EMPTY_FILTERS: EventSearchParams = {
  name: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: ''
};

function buildApiSearchParams(filters: EventSearchParams): EventSearchParams {
  const params: EventSearchParams = {};
  if (filters.name?.trim()) params.name = filters.name.trim();
  if (filters.venue?.trim()) params.venue = filters.venue.trim();
  if (filters.category?.trim()) params.category = filters.category.trim();
  if (filters.minPrice?.trim()) params.minPrice = filters.minPrice.trim();
  if (filters.maxPrice?.trim()) params.maxPrice = filters.maxPrice.trim();

  if (filters.startDate?.trim()) {
    const start = new Date(`${filters.startDate.trim()}T00:00:00`);
    if (!Number.isNaN(start.getTime())) {
      params.startDate = start.toISOString();
    }
  }
  if (filters.endDate?.trim()) {
    const end = new Date(`${filters.endDate.trim()}T23:59:59.999`);
    if (!Number.isNaN(end.getTime())) {
      params.endDate = end.toISOString();
    }
  }
  return params;
}

export function EventsPage() {
  const { token } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] = useState<EventSearchParams>(EMPTY_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [bookingBanner, setBookingBanner] = useState<string | null>(null);
  const hasMountedRef = useRef(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  const hasActiveFilters = Object.values(filters).some((v) => v && v.trim() !== '');

  const fetchEvents = useCallback(
    async (activeFilters: EventSearchParams) => {
      if (!token) return;
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setLoading(true);
      setError(null);
      try {
        const apiParams = buildApiSearchParams(activeFilters);
        const anyFilter = Object.keys(apiParams).length > 0;
        const data = anyFilter
          ? await apiClient.searchEvents(token, apiParams, controller.signal)
          : await apiClient.getUpcomingEvents(token, false, controller.signal);
        setEvents(data);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        setError(err instanceof Error ? err.message : 'Failed to load events');
      } finally {
        if (abortControllerRef.current === controller) {
          setLoading(false);
        }
      }
    },
    [token]
  );

  // Initial load & cleanup on unmount
  useEffect(() => {
    fetchEvents(EMPTY_FILTERS);
    return () => {
      abortControllerRef.current?.abort();
    };
  }, [fetchEvents]);

  // Live debounced filtering whenever filter fields change
  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    const timer = window.setTimeout(() => {
      fetchEvents(filters);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [filters, fetchEvents]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchEvents(filters);
  };

  const handleReset = () => {
    setFilters(EMPTY_FILTERS);
  };

  const handleConfirmBooking = async (eventId: string, tickets: number) => {
    if (!token) return;
    await apiClient.bookTickets(token, eventId, tickets);
    const bookedEvent = events.find((e) => e.id === eventId);
    setBookingBanner(
      `Reserved ${tickets} ${tickets === 1 ? 'ticket' : 'tickets'} for ${bookedEvent?.name ?? 'event'}`
    );
    await fetchEvents(filters);
  };

  const inputClass =
    'h-10 w-full rounded-[8px] border-2 border-[#16110a] bg-white px-3 text-[14px] text-[#16110a] placeholder-[#16110a]/45 transition-colors duration-150 ease-ui focus:bg-[#fff1a2]/40 focus:outline-none';

  return (
    <div className="mx-auto max-w-[1440px] px-6 py-8 lg:px-8">
      {/* Condensed industrial stage header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-[#b6fe00]/25 pb-6">
        <div>
          <p className="font-note -rotate-1 text-[18px] text-[#b6fe00]">
            live box office schedule
          </p>
          <h1 className="font-heading mt-1 text-[48px] leading-[46px] font-extrabold tracking-[-0.02em] uppercase text-[#fff8e7]">
            Upcoming events
          </h1>
          <p className="mt-2 text-[14px] leading-[20px] text-[#fff1a2]/85">
            Filter scheduled dates and reserve seats directly from available box-office inventory
          </p>
        </div>

        <div className="flex items-baseline gap-2.5 rounded-[10px] border-2 border-[#16110a] bg-[#fcd805] px-4 py-2 text-[#16110a] shadow-[3px_3px_0_#16110a]">
          <span className="font-mono text-[24px] leading-none font-semibold tabular-nums">
            {events.length}
          </span>
          <span className="text-[13px] font-semibold">
            {events.length === 1 ? 'event listed' : 'events listed'}
          </span>
        </div>
      </div>

      {/* Tactile sticker filter panel */}
      <section className="mt-6 rounded-[14px] border-2 border-[#16110a] bg-[#fff8e7] p-5 text-[#16110a] shadow-[4px_4px_0_#16110a]">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h2 className="font-heading text-[22px] leading-none font-bold uppercase text-[#16110a]">
              Filter schedule
            </h2>
            <span className="font-note text-[15px] text-[#16110a]/70">
              updates as you type
            </span>
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#16110a] bg-[#fff1a2] px-2.5 py-1 text-[12px] font-semibold text-[#16110a] transition-colors duration-150 ease-ui hover:bg-[#ff7e00]"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Reset</span>
            </button>
          )}
        </div>

        <form onSubmit={handleSearch} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#16110a]/50"
              strokeWidth={1.75}
            />
            <input
              type="text"
              aria-label="Filter by event name"
              placeholder="Event name"
              value={filters.name ?? ''}
              onChange={(e) => setFilters((f) => ({ ...f, name: e.target.value }))}
              className={`${inputClass} pl-9`}
            />
          </div>

          <input
            type="text"
            aria-label="Filter by venue"
            placeholder="Venue"
            value={filters.venue ?? ''}
            onChange={(e) => setFilters((f) => ({ ...f, venue: e.target.value }))}
            className={inputClass}
          />

          <select
            aria-label="Filter by category"
            value={filters.category ?? ''}
            onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value }))}
            className={inputClass}
          >
            <option value="">All categories</option>
            <option value="concert">Concert</option>
            <option value="conference">Conference</option>
            <option value="sports">Sports</option>
            <option value="theatre">Theatre</option>
          </select>

          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min={0}
              aria-label="Minimum price"
              placeholder="Min $"
              value={filters.minPrice ?? ''}
              onChange={(e) => setFilters((f) => ({ ...f, minPrice: e.target.value }))}
              className={`${inputClass} font-mono tabular-nums`}
            />
            <input
              type="number"
              min={0}
              aria-label="Maximum price"
              placeholder="Max $"
              value={filters.maxPrice ?? ''}
              onChange={(e) => setFilters((f) => ({ ...f, maxPrice: e.target.value }))}
              className={`${inputClass} font-mono tabular-nums`}
            />
          </div>

          <div>
            <label htmlFor="filter-start-date" className="mb-1 block text-[12px] font-semibold text-[#16110a]/75">
              From date
            </label>
            <input
              id="filter-start-date"
              type="date"
              aria-label="Start date"
              value={filters.startDate ?? ''}
              onChange={(e) => setFilters((f) => ({ ...f, startDate: e.target.value }))}
              className={`${inputClass} font-mono text-[13px]`}
            />
          </div>

          <div>
            <label htmlFor="filter-end-date" className="mb-1 block text-[12px] font-semibold text-[#16110a]/75">
              To date
            </label>
            <input
              id="filter-end-date"
              type="date"
              aria-label="End date"
              value={filters.endDate ?? ''}
              onChange={(e) => setFilters((f) => ({ ...f, endDate: e.target.value }))}
              className={`${inputClass} font-mono text-[13px]`}
            />
          </div>

          <div className="flex items-end sm:col-span-2">
            <button
              type="submit"
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-[8px] border-2 border-[#16110a] bg-[#ff7e00] px-4 text-[14px] font-semibold text-[#16110a] shadow-[2px_2px_0_#16110a] transition-colors duration-150 ease-ui hover:bg-[#b6fe00]"
            >
              <Search className="h-4 w-4" strokeWidth={1.75} />
              <span>Search</span>
            </button>
          </div>
        </form>
      </section>

      {bookingBanner && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-[10px] border-2 border-[#16110a] bg-[#b6fe00] px-4 py-3 text-[14px] font-semibold text-[#16110a] shadow-[3px_3px_0_#16110a]">
          <div className="flex items-center gap-2.5">
            <Check className="h-4 w-4" strokeWidth={2} />
            <span>{bookingBanner}</span>
          </div>
          <Link
            to="/bookings"
            className="rounded-[6px] border border-[#16110a] bg-[#fff8e7] px-3 py-1 text-[12px] font-semibold text-[#16110a] hover:bg-[#fcd805]"
          >
            View my bookings
          </Link>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-6 rounded-[10px] border-2 border-[#16110a] bg-[#ff7e00] px-4 py-3 text-[14px] font-semibold text-[#16110a]"
        >
          {error}
        </div>
      )}

      {/* Event Grid */}
      <section className="mt-8">
        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-60 rounded-[12px] border-2 border-[#16110a] bg-[#034102]"
              />
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="rounded-[12px] border-2 border-[#16110a] bg-[#fff8e7] p-12 text-center text-[#16110a] shadow-[4px_4px_0_#16110a]">
            <p className="font-heading text-[28px] font-bold uppercase">
              No upcoming events match
            </p>
            <p className="mt-1 text-[13px] text-[#16110a]/70">
              Clear or adjust the filters above to see scheduled dates
            </p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((evt) => (
              <EventCard key={evt.id} event={evt} onBookClick={setSelectedEvent} />
            ))}
          </div>
        )}
      </section>

      <BookModal
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
        onConfirm={handleConfirmBooking}
      />
    </div>
  );
}
