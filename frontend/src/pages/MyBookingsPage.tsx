import { useCallback, useEffect, useState } from 'react';
import { Calendar, CheckCircle2, MapPin, Ticket, XCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { BookingItem } from '../types/api';
import { formatCurrency, formatDateTime } from '../utils/format';

export function MyBookingsPage() {
  const { token } = useAuth();
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.getMyBookings(token);
      setBookings(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load bookings');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleCancel = async (bookingId: string) => {
    if (!token) return;
    setCancellingId(bookingId);
    setError(null);
    setNotice(null);
    try {
      await apiClient.cancelBooking(token, bookingId);
      setNotice('Booking cancelled and seats returned to the event.');
      await loadBookings();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to cancel booking');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            My Bookings
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Review your ticket reservations or cancel eligible bookings before an event starts.
          </p>
        </div>
        <Link
          to="/"
          className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-semibold text-slate-200 hover:bg-slate-800"
        >
          Browse Events
        </Link>
      </div>

      {notice && (
        <div className="mt-6 flex items-center gap-2.5 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 px-5 py-3.5 text-sm text-emerald-200">
          <CheckCircle2 className="h-5 w-5 text-emerald-400" />
          <span>{notice}</span>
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

      <div className="mt-8 space-y-4">
        {loading ? (
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="h-32 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/60"
              />
            ))}
          </div>
        ) : bookings.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-12 text-center">
            <Ticket className="mx-auto h-10 w-10 text-slate-600" />
            <p className="mt-3 text-lg font-semibold text-slate-200">No bookings yet</p>
            <p className="mt-1 text-sm text-slate-400">
              Head over to Upcoming Events to reserve your first tickets.
            </p>
          </div>
        ) : (
          bookings.map((booking) => {
            const eventStarted = new Date(booking.event.dateTime).getTime() <= Date.now();
            const canCancel = booking.status === 'confirmed' && !eventStarted;

            return (
              <article
                key={booking.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/80 p-5 sm:flex-row sm:items-center"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-slate-800 px-2 py-0.5 font-mono text-xs text-slate-300">
                      {booking.event.eventCode}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                        booking.status === 'confirmed'
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-rose-500/15 text-rose-300'
                      }`}
                    >
                      {booking.status === 'confirmed' ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <XCircle className="h-3 w-3" />
                      )}
                      {booking.status}
                    </span>
                  </div>

                  <h2 className="text-lg font-bold text-white">{booking.event.name}</h2>

                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-300">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-4 w-4 text-indigo-400" />
                      {booking.event.venue}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 text-indigo-400" />
                      {formatDateTime(booking.event.dateTime)}
                    </span>
                  </div>

                  <p className="text-xs text-slate-400">
                    Booked on {formatDateTime(booking.bookedAt)} &middot; {booking.tickets} ticket
                    {booking.tickets > 1 ? 's' : ''} &middot; Total paid:{' '}
                    <span className="font-semibold text-white">
                      {formatCurrency(booking.totalPrice)}
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  {canCancel ? (
                    <button
                      type="button"
                      disabled={cancellingId === booking.id}
                      onClick={() => handleCancel(booking.id)}
                      className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-sm font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                    >
                      {cancellingId === booking.id ? 'Cancelling...' : 'Cancel'}
                    </button>
                  ) : (
                    <span className="text-xs font-medium text-slate-500">
                      {booking.status === 'cancelled'
                        ? 'Cancelled'
                        : 'Event already started'}
                    </span>
                  )}
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
