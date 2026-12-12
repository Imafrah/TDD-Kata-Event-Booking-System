import React, { useEffect, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { EventItem } from '../types/api';
import { formatCurrency, formatDateTime } from '../utils/format';

interface BookModalProps {
  event: EventItem | null;
  onClose: () => void;
  onConfirm: (eventId: string, tickets: number) => Promise<void>;
}

export function BookModal({ event, onClose, onConfirm }: BookModalProps) {
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setTickets(1);
    setError(null);
  }, [event?.id]);

  if (!event) return null;

  const maxSeats = event.seatsAvailable;
  const totalPrice = event.ticketPrice * tickets;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await onConfirm(event.id, tickets);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Booking failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-modal-title"
    >
      <div className="w-full max-w-md rounded-[16px] border border-black bg-[#fdf8f5] shadow-[0_16px_40px_rgba(0,0,0,0.18)]">
        <div className="flex items-start justify-between gap-4 p-6">
          <div>
            <span className="inline-block rounded-[6px] border border-black bg-[#ff5400] px-2 py-0.5 font-mono text-[12px] font-medium tabular-nums text-black">
              {event.eventCode}
            </span>
            <h2
              id="book-modal-title"
              className="font-display mt-2.5 text-[22px] leading-[28px] font-semibold text-black"
            >
              {event.name}
            </h2>
            <p className="mt-1 text-[13px] leading-[20px] text-black/65">
              {event.venue} · <span className="tabular-nums">{formatDateTime(event.dateTime)}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-[8px] border border-black/15 text-black/65 transition-colors duration-150 ease-ui hover:border-black hover:bg-[#f8eee8] hover:text-black"
            aria-label="Close booking dialog"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 border-t border-dashed border-black/20 p-6">
          <div>
            <label
              htmlFor="ticket-count"
              className="block text-[13px] font-medium text-black/80"
            >
              Ticket quantity ({maxSeats} available)
            </label>
            <div className="mt-2.5 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTickets((prev) => Math.max(1, prev - 1))}
                disabled={tickets <= 1}
                className="flex h-10 w-10 items-center justify-center rounded-[8px] border border-black/20 bg-[#f8eee8] text-black transition-colors duration-150 ease-ui hover:border-black disabled:opacity-40"
                aria-label="Decrease tickets"
              >
                <Minus className="h-4 w-4" strokeWidth={1.5} />
              </button>
              <input
                id="ticket-count"
                type="number"
                min={1}
                max={maxSeats}
                step={1}
                value={tickets}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  if (!Number.isNaN(val)) {
                    setTickets(Math.max(1, Math.min(maxSeats, val)));
                  }
                }}
                className="h-10 w-24 rounded-[8px] border border-black/25 bg-white text-center font-mono text-[15px] font-medium tabular-nums text-black focus:border-[#ff5400] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setTickets((prev) => Math.min(maxSeats, prev + 1))}
                disabled={tickets >= maxSeats}
                className="flex h-10 w-10 items-center justify-center rounded-[8px] border border-black/20 bg-[#f8eee8] text-black transition-colors duration-150 ease-ui hover:border-black disabled:opacity-40"
                aria-label="Increase tickets"
              >
                <Plus className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>
          </div>

          <div className="rounded-[10px] border border-black/15 bg-[#f8eee8] p-4">
            <div className="flex items-center justify-between text-[13px] text-black/70">
              <span>Price per ticket</span>
              <span className="font-mono tabular-nums text-black">
                {formatCurrency(event.ticketPrice)}
              </span>
            </div>
            <div className="mt-2.5 flex items-center justify-between border-t border-black/10 pt-2.5 text-[15px] font-medium text-black">
              <span>Total</span>
              <span className="font-mono text-[20px] font-medium tabular-nums text-[#ff5400]">
                {formatCurrency(totalPrice)}
              </span>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-[8px] border border-[#dc2626] bg-[#f9e2e1] px-3.5 py-2.5 text-[13px] text-[#991b1b]"
            >
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-[8px] border border-black/20 bg-[#f8eee8] px-4 text-[14px] font-medium text-black transition-colors duration-150 ease-ui hover:border-black"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-10 rounded-[8px] border border-black bg-[#ff5400] px-5 text-[14px] font-medium text-black transition-colors duration-150 ease-ui hover:bg-black hover:text-[#fdf8f5] active:scale-[0.98] disabled:opacity-50"
            >
              {submitting ? 'Confirming' : 'Confirm booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
