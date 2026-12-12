import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Filter, RotateCcw, Search, Sparkles } from 'lucide-react';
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

export function EventsPage() {
  const { token } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] = useState<EventSearchParams>(EMPTY_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [bookingBanner, setBookingBanner] = useState<string | null>(null);

  const hasActiveFilters = Object.values(filters).some((v) => v && v.trim() !== '');

  const fetchEvents = useCallback(
    async (activeFilters: EventSearchParams) => {
      if (!token) return;
      setLoading(true);
      setError(null);
      try {
        const anyFilter = Object.values(activeFilters).some((v) => v && v.trim() !== '');
        const data = anyFilter
          ? await apiClient.searchEvents(token, activeFilters)
          : await apiClient.getUpcomingEvents(token);
        setEvents(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load events');
      } finally {
        setLoading(false);
      }
    },
    [token]
  );

  useEffect(() => {
    fetchEvents(EMPTY_FILTERS);
  }, [fetchEvents]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchEvents(filters);
  };

  const handleReset = () => {
    setFilters(EMPTY_FILTERS);
    fetchEvents(EMPTY_FILTERS);
  };

  const handleConfirmBooking = async (eventId: string, tickets: number) => {
    if (!token) return;
    await apiClient.bookTickets(token, eventId, tickets);
    const bookedEvent = events.find((e) => e.id === eventId);
    setBookingBanner(
      `Booked ${tickets} ticket${tickets > 1 ? 's' : ''} for ${bookedEvent?.name ?? 'event'}!`
    );
    await fetchEvents(filters);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Hero Banner */}
      <section className="rounded-3xl border border-slate-800 bg-gradient-to-r from-indigo-950/90 via-slate-900 to-violet-950/80 p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/15 px-3 py-1 text-xs font-semibold text-indigo-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Upcoming Live Experiences</span>
            </div>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Discover &amp; Book Upcoming Events
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              Search by event name, venue, category, date range, or ticket budget.
            </p>
          </div>
          <div className="flex items-center gap-4 rounded-2xl border border-slate-800 bg-slate-950/70 px-5 py-3">
            <div>
              <p className="text-xs text-slate-400">Showing Events</p>
              <p className="text-2xl font-extrabold text-indigo-400">{events.length}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Search & Filter Panel */}
      <section className="mt-6 rounded-2xl border border-slate-800 bg-slate-900/75 p-5">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
            <Filter className="h-4 w-4 text-indigo-400" />
            <span>Search &amp; Filter Events</span>
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset filters</span>
            </button>
          )}
        </div>

        <form onSubmit={handleSearch} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            type="text"
            aria-label="Filter by event name"
            placeholder="Event name (e.g. Symphony)"
            value={filters.name ?? ''}
            onChange={(e) => setFilters((f) => ({ ...f, name: e.target.value }))}
            className="rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
          />

          <input
            type="text"
            aria-label="Filter by venue"
            placeholder="Venue (e.g. Stadium)"
            value={filters.venue ?? ''}
            onChange={(e) => setFilters((f) => ({ ...f, venue: e.target.value }))}
            className="rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
          />

          <select
            aria-label="Filter by category"
            value={filters.category ?? ''}
            onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value }))}
            className="rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
          >
            <option value="">All Categories</option>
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
              className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
            <input
              type="number"
              min={0}
              aria-label="Maximum price"
              placeholder="Max $"
              value={filters.maxPrice ?? ''}
              onChange={(e) => setFilters((f) => ({ ...f, maxPrice: e.target.value }))}
              className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-400">From Date</label>
            <input
              type="date"
              aria-label="Start date"
              value={filters.startDate ?? ''}
              onChange={(e) => setFilters((f) => ({ ...f, startDate: e.target.value }))}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-400">To Date</label>
            <input
              type="date"
              aria-label="End date"
              value={filters.endDate ?? ''}
              onChange={(e) => setFilters((f) => ({ ...f, endDate: e.target.value }))}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex items-end sm:col-span-2">
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:bg-indigo-500"
            >
              <Search className="h-4 w-4" />
              <span>Apply Filters</span>
            </button>
          </div>
        </form>
      </section>

      {bookingBanner && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 px-5 py-3.5 text-sm text-emerald-200">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-5 w-5 text-emerald-400" />
            <span>{bookingBanner}</span>
          </div>
          <Link
            to="/bookings"
            className="rounded-lg bg-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/30"
          >
            View My Bookings &rarr;
          </Link>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-6 rounded-2xl border border-rose-500/40 bg-rose-500/10 px-5 py-3.5 text-sm text-rose-300"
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
                className="h-64 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/60"
              />
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-12 text-center">
            <p className="text-lg font-semibold text-slate-200">No upcoming events found</p>
            <p className="mt-1 text-sm text-slate-400">
              Try adjusting your search filters or check back soon for new events.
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
