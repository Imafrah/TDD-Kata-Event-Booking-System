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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-modal-title"
    >
      <div className="w-full max-w-md rounded-[16px] border border-[#efe9de]/12 bg-[#1c1a18] shadow-[0_16px_40px_rgba(0,0,0,0.45)]">
        <div className="flex items-start justify-between gap-4 p-6">
          <div>
            <span className="font-mono text-[12px] tabular-nums text-[#e86f3a]">
              {event.eventCode}
            </span>
            <h2 id="book-modal-title" className="mt-1.5 text-[20px] leading-[26px] font-medium text-[#efe9de]">
              {event.name}
            </h2>
            <p className="mt-1 text-[13px] leading-[20px] text-[#aaa398]">
              {event.venue} · <span className="tabular-nums">{formatDateTime(event.dateTime)}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-[8px] text-[#8a847a] transition-colors duration-150 ease-ui hover:bg-[#262421] hover:text-[#efe9de]"
            aria-label="Close booking dialog"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="border-t border-dashed border-[#efe9de]/12 p-6 space-y-5">
          <div>
            <label
              htmlFor="ticket-count"
              className="block text-[13px] font-medium text-[#aaa398]"
            >
              Ticket quantity ({maxSeats} available)
            </label>
            <div className="mt-2.5 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTickets((prev) => Math.max(1, prev - 1))}
                disabled={tickets <= 1}
                className="flex h-10 w-10 items-center justify-center rounded-[8px] border border-[#efe9de]/10 bg-[#262421] text-[#efe9de] transition-colors duration-150 ease-ui hover:border-[#efe9de]/20 disabled:opacity-40"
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
                className="h-10 w-24 rounded-[8px] border border-[#efe9de]/10 bg-[#12110f] text-center font-mono text-[15px] font-medium tabular-nums text-[#efe9de] focus:border-[#e86f3a] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setTickets((prev) => Math.min(maxSeats, prev + 1))}
                disabled={tickets >= maxSeats}
                className="flex h-10 w-10 items-center justify-center rounded-[8px] border border-[#efe9de]/10 bg-[#262421] text-[#efe9de] transition-colors duration-150 ease-ui hover:border-[#efe9de]/20 disabled:opacity-40"
                aria-label="Increase tickets"
              >
                <Plus className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>
          </div>

          <div className="rounded-[10px] border border-[#efe9de]/8 bg-[#161513] p-4">
            <div className="flex items-center justify-between text-[13px] text-[#aaa398]">
              <span>Price per ticket</span>
              <span className="font-mono tabular-nums">{formatCurrency(event.ticketPrice)}</span>
            </div>
            <div className="mt-2.5 flex items-center justify-between border-t border-[#efe9de]/8 pt-2.5 text-[15px] font-medium text-[#efe9de]">
              <span>Total</span>
              <span className="font-mono text-[18px] tabular-nums text-[#e86f3a]">
                {formatCurrency(totalPrice)}
              </span>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-[8px] border border-[#e5484d]/30 bg-[#e5484d]/10 px-3.5 py-2.5 text-[13px] text-[#e5484d]"
            >
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-[8px] border border-[#efe9de]/10 bg-[#262421] px-4 text-[14px] font-medium text-[#efe9de] transition-colors duration-150 ease-ui hover:border-[#efe9de]/20"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-10 rounded-[8px] bg-[#efe9de] px-5 text-[14px] font-medium text-[#161513] transition-colors duration-150 ease-ui hover:bg-[#e4ddd0] active:scale-[0.98] disabled:opacity-50"
            >
              {submitting ? 'Confirming' : 'Confirm booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
