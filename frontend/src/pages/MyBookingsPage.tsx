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
      <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-[#b6fe00]/25 pb-6">
        <div>
          <p className="font-note -rotate-1 text-[18px] text-[#b6fe00]">
            your saved passes
          </p>
          <h1 className="font-heading mt-1 text-[44px] leading-[48px] font-semibold tracking-[-0.02em] text-[#fff8e7]">
            My bookings
          </h1>
          <p className="mt-2 text-[14px] leading-[20px] text-[#fff1a2]/85">
            Reserved passes with locked booking prices and cancellation eligibility
          </p>
        </div>
        <Link
          to="/"
          className="inline-flex h-10 items-center rounded-[8px] border-2 border-[#16110a] bg-[#b6fe00] px-4 text-[13px] font-semibold text-[#16110a] shadow-[3px_3px_0_#16110a] transition-colors duration-150 ease-ui hover:bg-[#ff7e00]"
        >
          Browse events
        </Link>
      </div>

      {notice && (
        <div className="mt-6 flex items-center gap-2.5 rounded-[10px] border-2 border-[#16110a] bg-[#b6fe00] px-4 py-3 text-[14px] font-semibold text-[#16110a] shadow-[3px_3px_0_#16110a]">
          <Check className="h-4 w-4" strokeWidth={2} />
          <span>{notice}</span>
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

      <div className="mt-8 space-y-5">
        {loading ? (
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="h-32 rounded-[12px] border-2 border-[#16110a] bg-[#034102]"
              />
            ))}
          </div>
        ) : bookings.length === 0 ? (
          <div className="rounded-[12px] border-2 border-[#16110a] bg-[#fff8e7] p-12 text-center text-[#16110a] shadow-[4px_4px_0_#16110a]">
            <Ticket className="mx-auto h-5 w-5 text-[#16110a]/60" strokeWidth={1.75} />
            <p className="font-heading mt-3 text-[24px] font-semibold text-[#16110a]">
              No bookings recorded
            </p>
            <p className="mt-1 text-[13px] text-[#16110a]/70">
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
                className="grid overflow-hidden rounded-[12px] border-2 border-[#16110a] bg-[#fff8e7] text-[#16110a] shadow-[4px_4px_0_#16110a] sm:grid-cols-12"
              >
                <div className="p-5 sm:col-span-9">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="rounded-[6px] border border-[#16110a] bg-[#fcd805] px-2 py-0.5 font-mono text-[12px] font-medium tabular-nums text-[#16110a]">
                      {booking.event.eventCode}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-[6px] border border-[#16110a] px-2 py-0.5 text-[12px] font-semibold ${
                        booking.status === 'confirmed'
                          ? 'bg-[#b6fe00] text-[#16110a]'
                          : 'bg-[#16110a]/10 text-[#16110a]/60'
                      }`}
                    >
                      {booking.status === 'confirmed' ? 'Confirmed' : 'Cancelled'}
                    </span>
                  </div>

                  <h2 className="font-heading mt-3 text-[23px] leading-[28px] font-semibold tracking-[-0.015em] text-[#16110a]">
                    {booking.event.name}
                  </h2>

                  <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1.5 text-[13px] text-[#16110a]/80">
                    <span className="inline-flex items-center gap-2 font-medium">
                      <MapPin className="h-4 w-4 text-[#16110a]/60" strokeWidth={1.75} />
                      {booking.event.venue}
                    </span>
                    <span className="inline-flex items-center gap-2 tabular-nums">
                      <Calendar className="h-4 w-4 text-[#16110a]/60" strokeWidth={1.75} />
                      {formatDateTime(booking.event.dateTime)}
                    </span>
                  </div>

                  <p className="mt-3 text-[12px] tabular-nums text-[#16110a]/65">
                    Booked {formatDateTime(booking.bookedAt)} · {booking.tickets}{' '}
                    {booking.tickets === 1 ? 'ticket' : 'tickets'}
                  </p>
                </div>

                {/* Perforated stub right panel */}
                <div className="flex flex-row items-center justify-between border-t-2 border-dashed border-[#16110a]/25 bg-[#fff1a2] p-5 sm:col-span-3 sm:flex-col sm:items-end sm:justify-between sm:border-l-2 sm:border-t-0">
                  <div className="sm:text-right">
                    <p className="text-[12px] text-[#16110a]/60">Total paid</p>
                    <p className="mt-0.5 font-mono text-[22px] leading-[24px] font-semibold tabular-nums text-[#16110a]">
                      {formatCurrency(booking.totalPrice)}
                    </p>
                  </div>

                  {canCancel ? (
                    <button
                      type="button"
                      disabled={cancellingId === booking.id}
                      onClick={() => handleCancel(booking.id)}
                      className="h-9 rounded-[8px] border-2 border-[#16110a] bg-[#ff7e00] px-4 text-[13px] font-semibold text-[#16110a] shadow-[2px_2px_0_#16110a] transition-colors duration-150 ease-ui hover:bg-[#16110a] hover:text-[#fff8e7] disabled:opacity-50"
                    >
                      {cancellingId === booking.id ? 'Cancelling' : 'Cancel'}
                    </button>
                  ) : (
                    <span className="font-note text-[14px] text-[#16110a]/60">
                      {booking.status === 'cancelled'
                        ? 'cancelled'
                        : 'event started'}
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
