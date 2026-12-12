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
    'h-10 w-full rounded-[8px] border border-black/20 bg-white px-3 text-[14px] text-black placeholder-black/40 transition-colors duration-150 ease-ui focus:border-[#ff5400] focus:outline-none';

  return (
    <div className="mx-auto max-w-[1440px] px-6 py-8 lg:px-8">
      {/* Bold editorial header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-black/15 pb-6">
        <div>
          <h1 className="font-display text-[36px] leading-[40px] font-bold tracking-[-0.02em] text-black">
            Upcoming events
          </h1>
          <p className="mt-2 text-[14px] leading-[20px] text-black/65">
            Browse scheduled dates and reserve seats directly from available box-office inventory
          </p>
        </div>

        <div className="flex items-baseline gap-2.5 rounded-[10px] border border-black bg-[#f9e2e1] px-4 py-2">
          <span className="font-mono text-[24px] leading-none font-medium tabular-nums text-[#ff5400]">
            {events.length}
          </span>
          <span className="text-[13px] font-medium text-black">
            {events.length === 1 ? 'event listed' : 'events listed'}
          </span>
        </div>
      </div>

      {/* Filter ledger */}
      <section className="mt-6 rounded-[12px] border border-black/15 bg-[#f8eee8] p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-[15px] font-semibold text-black">Filter schedule</h2>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-black/70 transition-colors duration-150 ease-ui hover:text-[#ff5400]"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Reset</span>
            </button>
          )}
        </div>

        <form onSubmit={handleSearch} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-black/45"
              strokeWidth={1.5}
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
            <label htmlFor="filter-start-date" className="mb-1 block text-[12px] text-black/65">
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
            <label htmlFor="filter-end-date" className="mb-1 block text-[12px] text-black/65">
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
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-[8px] border border-black bg-black px-4 text-[14px] font-medium text-[#fdf8f5] transition-colors duration-150 ease-ui hover:bg-[#ff5400] hover:text-black"
            >
              <Search className="h-4 w-4" strokeWidth={1.5} />
              <span>Search</span>
            </button>
          </div>
        </form>
      </section>

      {bookingBanner && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-black bg-[#f9e2e1] px-4 py-3 text-[14px] text-black">
          <div className="flex items-center gap-2.5">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#ff5400]">
              <Check className="h-3.5 w-3.5 text-black" strokeWidth={2} />
            </span>
            <span className="font-medium">{bookingBanner}</span>
          </div>
          <Link
            to="/bookings"
            className="text-[13px] font-medium text-black underline underline-offset-4 hover:text-[#ff5400]"
          >
            View my bookings
          </Link>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-6 rounded-[10px] border border-[#dc2626] bg-[#f9e2e1] px-4 py-3 text-[14px] text-[#991b1b]"
        >
          {error}
        </div>
      )}

      {/* Event Grid */}
      <section className="mt-8">
        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-60 rounded-[12px] border border-black/10 bg-[#f8eee8]"
              />
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="rounded-[12px] border border-black/15 bg-[#f8eee8] p-12 text-center">
            <p className="font-display text-[18px] font-semibold text-black">
              No upcoming events match
            </p>
            <p className="mt-1 text-[13px] text-black/60">
              Clear or adjust the filters above to see scheduled dates
            </p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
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
