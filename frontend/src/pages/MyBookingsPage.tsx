import { useCallback, useEffect, useState } from 'react';
import { Calendar, Check, MapPin, Ticket } from 'lucide-react';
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
      setNotice('Booking cancelled and seats returned to inventory');
      await loadBookings();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to cancel booking');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-[1120px] px-6 py-8 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-black/15 pb-6">
        <div>
          <h1 className="font-display text-[36px] leading-[40px] font-bold tracking-[-0.02em] text-black">
            My bookings
          </h1>
          <p className="mt-2 text-[14px] leading-[20px] text-black/65">
            Reserved passes with locked booking prices and cancellation eligibility
          </p>
        </div>
        <Link
          to="/"
          className="inline-flex h-9 items-center rounded-[8px] border border-black bg-[#f8eee8] px-3.5 text-[13px] font-medium text-black transition-colors duration-150 ease-ui hover:bg-[#ff5400]"
        >
          Browse events
        </Link>
      </div>

      {notice && (
        <div className="mt-6 flex items-center gap-2.5 rounded-[10px] border border-black bg-[#f9e2e1] px-4 py-3 text-[14px] text-black">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#ff5400]">
            <Check className="h-3.5 w-3.5 text-black" strokeWidth={2} />
          </span>
          <span className="font-medium">{notice}</span>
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

      <div className="mt-8 space-y-4">
        {loading ? (
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="h-32 rounded-[12px] border border-black/10 bg-[#f8eee8]"
              />
            ))}
          </div>
        ) : bookings.length === 0 ? (
          <div className="rounded-[12px] border border-black/15 bg-[#f8eee8] p-12 text-center">
            <Ticket className="mx-auto h-5 w-5 text-black/55" strokeWidth={1.5} />
            <p className="font-display mt-3 text-[18px] font-semibold text-black">
              No bookings recorded
            </p>
            <p className="mt-1 text-[13px] text-black/60">
              Reserve seats from the upcoming events schedule to see passes here
            </p>
          </div>
        ) : (
          bookings.map((booking) => {
            const eventStarted = new Date(booking.event.dateTime).getTime() <= Date.now();
            const canCancel = booking.status === 'confirmed' && !eventStarted;

            return (
              <article
                key={booking.id}
                className="grid overflow-hidden rounded-[12px] border border-black/15 bg-[#f8eee8] sm:grid-cols-12"
              >
                <div className="p-5 sm:col-span-9">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="rounded-[6px] border border-black/10 bg-[#fdf8f5] px-2 py-0.5 font-mono text-[12px] tabular-nums text-black/75">
                      {booking.event.eventCode}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 text-[12px] font-medium ${
                        booking.status === 'confirmed' ? 'text-[#15803d]' : 'text-[#dc2626]'
                      }`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${
                          booking.status === 'confirmed' ? 'bg-[#16a34a]' : 'bg-[#dc2626]'
                        }`}
                      />
                      <span>{booking.status === 'confirmed' ? 'Confirmed' : 'Cancelled'}</span>
                    </span>
                  </div>

                  <h2 className="font-display mt-2.5 text-[20px] leading-[26px] font-semibold text-black">
                    {booking.event.name}
                  </h2>

                  <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1.5 text-[13px] text-black/75">
                    <span className="inline-flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-black/50" strokeWidth={1.5} />
                      {booking.event.venue}
                    </span>
                    <span className="inline-flex items-center gap-2 tabular-nums">
                      <Calendar className="h-4 w-4 text-black/50" strokeWidth={1.5} />
                      {formatDateTime(booking.event.dateTime)}
                    </span>
                  </div>

                  <p className="mt-3 text-[12px] tabular-nums text-black/55">
                    Booked {formatDateTime(booking.bookedAt)} · {booking.tickets}{' '}
                    {booking.tickets === 1 ? 'ticket' : 'tickets'}
                  </p>
                </div>

                {/* Perforated stub right panel */}
                <div className="flex flex-row items-center justify-between border-t border-dashed border-black/20 bg-[#fdf8f5] p-5 sm:col-span-3 sm:flex-col sm:items-end sm:justify-between sm:border-l sm:border-t-0">
                  <div className="sm:text-right">
                    <p className="text-[12px] text-black/55">Total paid</p>
                    <p className="mt-0.5 font-mono text-[20px] leading-[24px] font-medium tabular-nums text-black">
                      {formatCurrency(booking.totalPrice)}
                    </p>
                  </div>

                  {canCancel ? (
                    <button
                      type="button"
                      disabled={cancellingId === booking.id}
                      onClick={() => handleCancel(booking.id)}
                      className="h-9 rounded-[8px] border border-[#dc2626] bg-[#f9e2e1] px-3.5 text-[13px] font-medium text-[#991b1b] transition-colors duration-150 ease-ui hover:bg-[#dc2626] hover:text-white disabled:opacity-50"
                    >
                      {cancellingId === booking.id ? 'Cancelling' : 'Cancel'}
                    </button>
                  ) : (
                    <span className="text-[12px] text-black/50">
                      {booking.status === 'cancelled'
                        ? 'Cancelled'
                        : 'Event started'}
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
