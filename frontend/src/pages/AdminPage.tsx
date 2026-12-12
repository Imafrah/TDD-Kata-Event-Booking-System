import React, { useCallback, useEffect, useState } from 'react';
import { Edit3, Plus, Trash2 } from 'lucide-react';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { EventItem, EventPayload } from '../types/api';
import {
  formatCategoryLabel,
  formatCurrency,
  formatDateTime,
  getCategoryDotClass,
  toLocalDateTimeInputValue
} from '../utils/format';

interface EventFormState {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: string;
  seatsAvailable: string;
}

const INITIAL_FORM: EventFormState = {
  eventCode: '',
  name: '',
  venue: '',
  category: 'concert',
  dateTime: '',
  ticketPrice: '',
  seatsAvailable: ''
};

export function AdminPage() {
  const { token, user } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [form, setForm] = useState<EventFormState>(INITIAL_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [seatInputs, setSeatInputs] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadEvents = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const data = await apiClient.getUpcomingEvents(token, true);
      setEvents(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load events');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  if (user?.role !== 'admin') {
    return (
      <div className="mx-auto max-w-2xl px-6 py-16 text-center">
        <h1 className="font-display text-[24px] font-bold text-black">Access restricted</h1>
        <p className="mt-2 text-[14px] text-black/65">
          Administrator permissions are required to manage events and seat inventory
        </p>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setError(null);
    setNotice(null);
    setSubmitting(true);

    const payload: EventPayload = {
      eventCode: form.eventCode.trim(),
      name: form.name.trim(),
      venue: form.venue.trim(),
      category: form.category.trim(),
      dateTime: new Date(form.dateTime).toISOString(),
      ticketPrice: Number(form.ticketPrice),
      seatsAvailable: Number(form.seatsAvailable)
    };

    try {
      if (editingId) {
        await apiClient.updateEvent(token, editingId, payload);
        setNotice(`Updated ${payload.name}`);
        setEditingId(null);
      } else {
        await apiClient.createEvent(token, payload);
        setNotice(`Created ${payload.name}`);
      }
      setForm(INITIAL_FORM);
      await loadEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save event');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStartEdit = (evt: EventItem) => {
    setEditingId(evt.id);
    setForm({
      eventCode: evt.eventCode,
      name: evt.name,
      venue: evt.venue,
      category: evt.category,
      dateTime: toLocalDateTimeInputValue(evt.dateTime),
      ticketPrice: String(evt.ticketPrice),
      seatsAvailable: String(evt.seatsAvailable)
    });
    setError(null);
    setNotice(null);
  };

  const handleDelete = async (evt: EventItem) => {
    if (!token) return;
    setError(null);
    setNotice(null);
    try {
      await apiClient.deleteEvent(token, evt.id);
      if (editingId === evt.id) {
        setEditingId(null);
        setForm(INITIAL_FORM);
      }
      setNotice(`Deleted ${evt.name}`);
      await loadEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete event');
    }
  };

  const handleAddSeats = async (eventId: string) => {
    if (!token) return;
    const raw = seatInputs[eventId] ?? '';
    const seats = Number(raw);
    setError(null);
    setNotice(null);
    try {
      const updated = await apiClient.addSeats(token, eventId, seats);
      setSeatInputs((prev) => ({ ...prev, [eventId]: '' }));
      setNotice(
        `Added ${seats} seats to ${updated.name} (${updated.seatsAvailable} available)`
      );
      await loadEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add seats');
    }
  };

  const inputClass =
    'mt-1.5 h-10 w-full rounded-[8px] border border-black/20 bg-white px-3 text-[14px] text-black placeholder-black/40 focus:border-[#ff5400] focus:outline-none';

  return (
    <div className="mx-auto max-w-[1440px] px-6 py-8 lg:px-8">
      <div className="border-b border-black/15 pb-6">
        <h1 className="font-display text-[36px] leading-[40px] font-bold tracking-[-0.02em] text-black">
          Admin console
        </h1>
        <p className="mt-2 text-[14px] leading-[20px] text-black/65">
          Create listings, edit event details, remove events, and replenish seat allocations
        </p>
      </div>

      {notice && (
        <div className="mt-6 rounded-[10px] border border-black bg-[#f9e2e1] px-4 py-3 text-[14px] font-medium text-black">
          {notice}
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

      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        {/* Create / Edit Event Form */}
        <section className="lg:col-span-4">
          <form
            onSubmit={handleSubmit}
            className="rounded-[12px] border border-black/15 bg-[#f8eee8] p-6"
          >
            <h2 className="font-display text-[18px] font-semibold text-black">
              {editingId ? 'Update event' : 'Add event'}
            </h2>

            <div className="mt-5 space-y-4">
              <div>
                <label className="block text-[13px] font-medium text-black/75">Event code</label>
                <input
                  type="text"
                  required
                  placeholder="CONC-2027-07"
                  value={form.eventCode}
                  onChange={(e) => setForm((f) => ({ ...f, eventCode: e.target.value }))}
                  className={`${inputClass} font-mono`}
                />
              </div>

              <div>
                <label className="block text-[13px] font-medium text-black/75">Event name</label>
                <input
                  type="text"
                  required
                  placeholder="Summer Indie Fest"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-[13px] font-medium text-black/75">Venue</label>
                <input
                  type="text"
                  required
                  placeholder="Central Amphitheatre"
                  value={form.venue}
                  onChange={(e) => setForm((f) => ({ ...f, venue: e.target.value }))}
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[13px] font-medium text-black/75">Category</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                    className={inputClass}
                  >
                    <option value="concert">Concert</option>
                    <option value="conference">Conference</option>
                    <option value="sports">Sports</option>
                    <option value="theatre">Theatre</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[13px] font-medium text-black/75">Ticket price ($)</label>
                  <input
                    type="number"
                    required
                    min={0}
                    step="0.01"
                    placeholder="75.00"
                    value={form.ticketPrice}
                    onChange={(e) => setForm((f) => ({ ...f, ticketPrice: e.target.value }))}
                    className={`${inputClass} font-mono tabular-nums`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[13px] font-medium text-black/75">Date and time</label>
                  <input
                    type="datetime-local"
                    required
                    value={form.dateTime}
                    onChange={(e) => setForm((f) => ({ ...f, dateTime: e.target.value }))}
                    className={`${inputClass} font-mono text-[13px]`}
                  />
                </div>

                <div>
                  <label className="block text-[13px] font-medium text-black/75">Seats available</label>
                  <input
                    type="number"
                    required
                    min={0}
                    step={1}
                    placeholder="100"
                    value={form.seatsAvailable}
                    onChange={(e) => setForm((f) => ({ ...f, seatsAvailable: e.target.value }))}
                    className={`${inputClass} font-mono tabular-nums`}
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="h-10 flex-1 rounded-[8px] border border-black bg-[#ff5400] text-[14px] font-medium text-black transition-colors duration-150 ease-ui hover:bg-black hover:text-[#fdf8f5] disabled:opacity-50"
                >
                  {submitting
                    ? 'Saving'
                    : editingId
                      ? 'Save changes'
                      : 'Create event'}
                </button>
                {editingId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(null);
                      setForm(INITIAL_FORM);
                    }}
                    className="h-10 rounded-[8px] border border-black/20 bg-white px-4 text-[14px] font-medium text-black hover:border-black"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>
          </form>
        </section>

        {/* Events Management Ledger */}
        <section className="lg:col-span-8">
          <div className="rounded-[12px] border border-black/15 bg-[#f8eee8] p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-[18px] font-semibold text-black">Event inventory</h2>
              <span className="font-mono text-[13px] tabular-nums text-black/60">
                {events.length} total
              </span>
            </div>

            {loading ? (
              <p className="mt-6 text-[13px] text-black/60">Loading events</p>
            ) : events.length === 0 ? (
              <p className="mt-6 text-[13px] text-black/60">No events created yet</p>
            ) : (
              <div className="mt-5 divide-y divide-black/10">
                {events.map((evt) => (
                  <div
                    key={evt.id}
                    className="flex flex-col justify-between gap-4 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="rounded-[6px] border border-black/10 bg-[#fdf8f5] px-2 py-0.5 font-mono text-[12px] tabular-nums text-black/75">
                          {evt.eventCode}
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-[12px] text-black/70">
                          <span
                            className={`h-2 w-2 rounded-full ${getCategoryDotClass(evt.category)}`}
                          />
                          {formatCategoryLabel(evt.category)}
                        </span>
                      </div>
                      <h3 className="font-display text-[16px] font-semibold text-black">
                        {evt.name}
                      </h3>
                      <p className="text-[13px] tabular-nums text-black/70">
                        {evt.venue} · {formatDateTime(evt.dateTime)} ·{' '}
                        <span className="font-mono font-medium text-black">
                          {formatCurrency(evt.ticketPrice)}
                        </span>
                      </p>
                      <p className="font-mono text-[12px] font-medium tabular-nums text-[#15803d]">
                        {evt.seatsAvailable} seats available
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min={1}
                          step={1}
                          placeholder="+Seats"
                          aria-label={`Add seats to ${evt.name}`}
                          value={seatInputs[evt.id] ?? ''}
                          onChange={(e) =>
                            setSeatInputs((prev) => ({ ...prev, [evt.id]: e.target.value }))
                          }
                          className="h-8 w-20 rounded-[6px] border border-black/20 bg-white px-2.5 font-mono text-[12px] tabular-nums text-black placeholder-black/40 focus:border-[#ff5400] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleAddSeats(evt.id)}
                          className="inline-flex h-8 items-center gap-1 rounded-[6px] border border-black/25 bg-[#fdf8f5] px-2.5 text-[12px] font-medium text-black transition-colors duration-150 ease-ui hover:border-black hover:bg-[#ff5400]"
                        >
                          <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
                          <span>Add seats</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleStartEdit(evt)}
                        className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-black/25 bg-[#fdf8f5] px-2.5 text-[12px] font-medium text-black transition-colors duration-150 ease-ui hover:border-black hover:bg-[#f9e2e1]"
                      >
                        <Edit3 className="h-3.5 w-3.5" strokeWidth={1.5} />
                        <span>Edit</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(evt)}
                        className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[#dc2626] bg-[#f9e2e1] px-2.5 text-[12px] font-medium text-[#991b1b] transition-colors duration-150 ease-ui hover:bg-[#dc2626] hover:text-white"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
