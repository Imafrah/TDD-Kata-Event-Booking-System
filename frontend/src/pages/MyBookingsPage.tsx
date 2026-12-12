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
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#efe9de]/8 pb-6">
        <div>
          <h1 className="text-[28px] leading-[34px] font-medium tracking-[-0.02em] text-[#efe9de]">
            My bookings
          </h1>
          <p className="mt-1.5 text-[14px] leading-[20px] text-[#aaa398]">
            Reserved passes with locked booking prices and cancellation eligibility
          </p>
        </div>
        <Link
          to="/"
          className="inline-flex h-9 items-center rounded-[8px] border border-[#efe9de]/10 bg-[#1c1a18] px-3.5 text-[13px] font-medium text-[#efe9de] transition-colors duration-150 ease-ui hover:border-[#efe9de]/20"
        >
          Browse events
        </Link>
      </div>

      {notice && (
        <div className="mt-6 flex items-center gap-2.5 rounded-[10px] border border-[#4cc38a]/30 bg-[#4cc38a]/10 px-4 py-3 text-[14px] text-[#4cc38a]">
          <Check className="h-4 w-4" strokeWidth={1.5} />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-6 rounded-[10px] border border-[#e5484d]/30 bg-[#e5484d]/10 px-4 py-3 text-[14px] text-[#e5484d]"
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
                className="h-32 rounded-[12px] border border-[#efe9de]/6 bg-[#1c1a18]"
              />
            ))}
          </div>
        ) : bookings.length === 0 ? (
          <div className="rounded-[12px] border border-[#efe9de]/8 bg-[#1c1a18] p-12 text-center">
            <Ticket className="mx-auto h-5 w-5 text-[#8a847a]" strokeWidth={1.5} />
            <p className="mt-3 text-[16px] font-medium text-[#efe9de]">No bookings recorded</p>
            <p className="mt-1 text-[13px] text-[#8a847a]">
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
                className="grid overflow-hidden rounded-[12px] border border-[#efe9de]/8 bg-[#1c1a18] sm:grid-cols-12"
              >
                <div className="p-5 sm:col-span-9">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-mono text-[12px] tabular-nums text-[#8a847a]">
                      {booking.event.eventCode}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 text-[12px] font-medium ${
                        booking.status === 'confirmed' ? 'text-[#4cc38a]' : 'text-[#e5484d]'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          booking.status === 'confirmed' ? 'bg-[#4cc38a]' : 'bg-[#e5484d]'
                        }`}
                      />
                      <span>{booking.status === 'confirmed' ? 'Confirmed' : 'Cancelled'}</span>
                    </span>
                  </div>

                  <h2 className="mt-2 text-[18px] leading-[24px] font-medium text-[#efe9de]">
                    {booking.event.name}
                  </h2>

                  <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1.5 text-[13px] text-[#aaa398]">
                    <span className="inline-flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-[#8a847a]" strokeWidth={1.5} />
                      {booking.event.venue}
                    </span>
                    <span className="inline-flex items-center gap-2 tabular-nums">
                      <Calendar className="h-4 w-4 text-[#8a847a]" strokeWidth={1.5} />
                      {formatDateTime(booking.event.dateTime)}
                    </span>
                  </div>

                  <p className="mt-3 text-[12px] tabular-nums text-[#8a847a]">
                    Booked {formatDateTime(booking.bookedAt)} · {booking.tickets}{' '}
                    {booking.tickets === 1 ? 'ticket' : 'tickets'}
                  </p>
                </div>

                {/* Perforated stub right panel */}
                <div className="flex flex-row items-center justify-between border-t border-dashed border-[#efe9de]/12 p-5 sm:col-span-3 sm:flex-col sm:items-end sm:justify-between sm:border-l sm:border-t-0">
                  <div className="sm:text-right">
                    <p className="text-[12px] text-[#8a847a]">Total paid</p>
                    <p className="mt-0.5 font-mono text-[20px] leading-[24px] font-medium tabular-nums text-[#efe9de]">
                      {formatCurrency(booking.totalPrice)}
                    </p>
                  </div>

                  {canCancel ? (
                    <button
                      type="button"
                      disabled={cancellingId === booking.id}
                      onClick={() => handleCancel(booking.id)}
                      className="h-9 rounded-[8px] border border-[#e5484d]/30 bg-[#e5484d]/10 px-3.5 text-[13px] font-medium text-[#e5484d] transition-colors duration-150 ease-ui hover:bg-[#e5484d]/20 disabled:opacity-50"
                    >
                      {cancellingId === booking.id ? 'Cancelling' : 'Cancel'}
                    </button>
                  ) : (
                    <span className="text-[12px] text-[#8a847a]">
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
