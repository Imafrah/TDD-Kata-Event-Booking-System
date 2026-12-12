import React, { useCallback, useEffect, useState } from 'react';
import { Edit3, Plus, PlusCircle, ShieldCheck, Trash2, Users } from 'lucide-react';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { EventItem, EventPayload } from '../types/api';
import {
  formatCurrency,
  formatDateTime,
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
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-white">Access Restricted</h1>
        <p className="mt-2 text-sm text-slate-400">
          Administrator privileges are required to manage events and seat inventory.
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
        setNotice(`Updated event "${payload.name}".`);
        setEditingId(null);
      } else {
        await apiClient.createEvent(token, payload);
        setNotice(`Created event "${payload.name}".`);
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
      setNotice(`Deleted event "${evt.name}".`);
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
      setNotice(`Added ${seats} seat(s) to "${updated.name}". Now ${updated.seatsAvailable} available.`);
      await loadEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add seats');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">Admin Console</h1>
          <p className="text-sm text-slate-400">
            Create events, update details, remove events, and replenish seat inventory.
          </p>
        </div>
      </div>

      {notice && (
        <div className="mt-6 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 px-5 py-3 text-sm text-emerald-200">
          {notice}
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="mt-6 rounded-2xl border border-rose-500/40 bg-rose-500/10 px-5 py-3 text-sm text-rose-300"
        >
          {error}
        </div>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Create / Edit Event Form */}
        <section className="lg:col-span-4">
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl"
          >
            <h2 className="flex items-center gap-2 text-lg font-bold text-white">
              <PlusCircle className="h-5 w-5 text-indigo-400" />
              <span>{editingId ? 'Update Event' : 'Add New Event'}</span>
            </h2>

            <div className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300">Event Code</label>
                <input
                  type="text"
                  required
                  placeholder="CONC-2027-07"
                  value={form.eventCode}
                  onChange={(e) => setForm((f) => ({ ...f, eventCode: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300">Event Name</label>
                <input
                  type="text"
                  required
                  placeholder="Summer Indie Fest"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300">Venue</label>
                <input
                  type="text"
                  required
                  placeholder="Central Amphitheatre"
                  value={form.venue}
                  onChange={(e) => setForm((f) => ({ ...f, venue: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300">Category</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="concert">Concert</option>
                    <option value="conference">Conference</option>
                    <option value="sports">Sports</option>
                    <option value="theatre">Theatre</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300">Ticket Price ($)</label>
                  <input
                    type="number"
                    required
                    min={0}
                    step="0.01"
                    placeholder="75"
                    value={form.ticketPrice}
                    onChange={(e) => setForm((f) => ({ ...f, ticketPrice: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300">Date &amp; Time</label>
                  <input
                    type="datetime-local"
                    required
                    value={form.dateTime}
                    onChange={(e) => setForm((f) => ({ ...f, dateTime: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300">Seats Available</label>
                  <input
                    type="number"
                    required
                    min={0}
                    step={1}
                    placeholder="100"
                    value={form.seatsAvailable}
                    onChange={(e) => setForm((f) => ({ ...f, seatsAvailable: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 hover:bg-indigo-500 disabled:opacity-50"
                >
                  {submitting
                    ? 'Saving...'
                    : editingId
                      ? 'Save Changes'
                      : 'Create Event'}
                </button>
                {editingId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(null);
                      setForm(INITIAL_FORM);
                    }}
                    className="rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-800"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>
          </form>
        </section>

        {/* Events Management List */}
        <section className="lg:col-span-8">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6">
            <h2 className="text-lg font-bold text-white">Manage Events ({events.length})</h2>

            {loading ? (
              <p className="mt-6 text-sm text-slate-400">Loading events...</p>
            ) : events.length === 0 ? (
              <p className="mt-6 text-sm text-slate-400">No events created yet.</p>
            ) : (
              <div className="mt-5 space-y-4">
                {events.map((evt) => (
                  <div
                    key={evt.id}
                    className="flex flex-col justify-between gap-4 rounded-xl border border-slate-800 bg-slate-950/60 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-xs text-indigo-300">
                          {evt.eventCode}
                        </span>
                        <span className="text-xs capitalize text-slate-400">{evt.category}</span>
                      </div>
                      <h3 className="font-bold text-white">{evt.name}</h3>
                      <p className="text-xs text-slate-400">
                        {evt.venue} &middot; {formatDateTime(evt.dateTime)} &middot;{' '}
                        {formatCurrency(evt.ticketPrice)}
                      </p>
                      <p className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                        <Users className="h-3.5 w-3.5" />
                        <span>{evt.seatsAvailable} seats available</span>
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
                          className="w-20 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white focus:border-indigo-500 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleAddSeats(evt.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600/20 px-2.5 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-600/30"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add Seats
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleStartEdit(evt)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(evt)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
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
