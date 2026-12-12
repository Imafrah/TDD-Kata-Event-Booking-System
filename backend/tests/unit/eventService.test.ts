import { describe, it, expect, beforeEach } from 'vitest';
import { EventService } from '../../src/services/eventService.js';
import { IEventRepository } from '../../src/repositories/interfaces.js';
import { Event, EventSearchFilters, UpdateEventInput } from '../../src/domain/types.js';
import { ConflictError, NotFoundError, ValidationError } from '../../src/domain/errors.js';

class InMemoryEventRepoDouble implements IEventRepository {
  private events: Event[] = [];

  async findById(id: string): Promise<Event | null> {
    return this.events.find((e) => e.id === id) ?? null;
  }

  async findByCode(eventCode: string): Promise<Event | null> {
    const normalized = eventCode.trim().toLowerCase();
    return this.events.find((e) => e.eventCode.toLowerCase() === normalized) ?? null;
  }

  async findUpcoming(nowIso: string): Promise<Event[]> {
    return this.events
      .filter((e) => e.dateTime > nowIso)
      .sort((a, b) => a.dateTime.localeCompare(b.dateTime));
  }

  async findAll(): Promise<Event[]> {
    return [...this.events].sort((a, b) => a.dateTime.localeCompare(b.dateTime));
  }

  async searchUpcoming(filters: EventSearchFilters, nowIso: string): Promise<Event[]> {
    return this.events.filter((e) => {
      if (e.dateTime <= nowIso) return false;
      if (filters.name && !e.name.toLowerCase().includes(filters.name.toLowerCase())) return false;
      if (filters.venue && !e.venue.toLowerCase().includes(filters.venue.toLowerCase())) return false;
      if (filters.category && e.category.toLowerCase() !== filters.category.toLowerCase()) return false;
      if (filters.startDate && e.dateTime < filters.startDate) return false;
      if (filters.endDate && e.dateTime > filters.endDate) return false;
      if (filters.minPrice !== undefined && e.ticketPrice < filters.minPrice) return false;
      if (filters.maxPrice !== undefined && e.ticketPrice > filters.maxPrice) return false;
      return true;
    });
  }

  async create(event: Event): Promise<Event> {
    this.events.push(event);
    return event;
  }

  async update(id: string, updates: UpdateEventInput, updatedAt: string): Promise<Event | null> {
    const idx = this.events.findIndex((e) => e.id === id);
    if (idx === -1) return null;
    this.events[idx] = { ...this.events[idx], ...updates, updatedAt };
    return this.events[idx];
  }

  async delete(id: string): Promise<boolean> {
    const before = this.events.length;
    this.events = this.events.filter((e) => e.id !== id);
    return this.events.length < before;
  }

  async adjustSeats(id: string, delta: number, updatedAt: string): Promise<Event | null> {
    const idx = this.events.findIndex((e) => e.id === id);
    if (idx === -1) return null;
    this.events[idx] = {
      ...this.events[idx],
      seatsAvailable: this.events[idx].seatsAvailable + delta,
      updatedAt
    };
    return this.events[idx];
  }
}

describe('EventService (Unit)', () => {
  let repo: InMemoryEventRepoDouble;
  let service: EventService;

  const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  beforeEach(() => {
    repo = new InMemoryEventRepoDouble();
    service = new EventService(repo);
  });

  it('creates an event with normalized event code', async () => {
    const created = await service.createEvent({
      eventCode: '  conf-2027 ',
      name: 'TypeScript Summit',
      venue: 'Convention Center',
      category: 'conference',
      dateTime: futureDate,
      ticketPrice: 99.5,
      seatsAvailable: 120
    });

    expect(created.id).toBeTruthy();
    expect(created.eventCode).toBe('CONF-2027');
    expect(created.seatsAvailable).toBe(120);
  });

  it('rejects duplicate event codes regardless of case', async () => {
    await service.createEvent({
      eventCode: 'ROCK-01',
      name: 'Rock Night',
      venue: 'Arena',
      category: 'concert',
      dateTime: futureDate,
      ticketPrice: 50,
      seatsAvailable: 100
    });

    await expect(
      service.createEvent({
        eventCode: 'rock-01',
        name: 'Another Show',
        venue: 'Hall B',
        category: 'concert',
        dateTime: futureDate,
        ticketPrice: 40,
        seatsAvailable: 50
      })
    ).rejects.toThrow(ConflictError);
  });

  it('validates negative prices, fractional seats, and invalid dates', async () => {
    await expect(
      service.createEvent({
        eventCode: 'E1',
        name: 'Bad Price',
        venue: 'Venue',
        category: 'concert',
        dateTime: futureDate,
        ticketPrice: -5,
        seatsAvailable: 10
      })
    ).rejects.toThrow(ValidationError);

    await expect(
      service.createEvent({
        eventCode: 'E2',
        name: 'Fractional Seats',
        venue: 'Venue',
        category: 'concert',
        dateTime: futureDate,
        ticketPrice: 10,
        seatsAvailable: 10.5
      })
    ).rejects.toThrow(ValidationError);

    await expect(
      service.createEvent({
        eventCode: 'E3',
        name: 'Bad Date',
        venue: 'Venue',
        category: 'concert',
        dateTime: 'not-a-date',
        ticketPrice: 10,
        seatsAvailable: 10
      })
    ).rejects.toThrow(ValidationError);
  });

  it('prevents updating event code to an existing event code of another event', async () => {
    const first = await service.createEvent({
      eventCode: 'EVT-1',
      name: 'Event One',
      venue: 'Hall A',
      category: 'conference',
      dateTime: futureDate,
      ticketPrice: 30,
      seatsAvailable: 50
    });
    const second = await service.createEvent({
      eventCode: 'EVT-2',
      name: 'Event Two',
      venue: 'Hall B',
      category: 'sports',
      dateTime: futureDate,
      ticketPrice: 40,
      seatsAvailable: 60
    });

    await expect(
      service.updateEvent(second.id, { eventCode: 'evt-1' })
    ).rejects.toThrow(ConflictError);

    // Updating keeping its own event code should succeed
    const updated = await service.updateEvent(first.id, { eventCode: 'EVT-1', ticketPrice: 35 });
    expect(updated.ticketPrice).toBe(35);
  });

  it('throws NotFoundError when updating or deleting a non-existent event', async () => {
    await expect(service.updateEvent('missing-id', { name: 'New' })).rejects.toThrow(NotFoundError);
    await expect(service.deleteEvent('missing-id')).rejects.toThrow(NotFoundError);
  });

  it('validates search filter ranges', async () => {
    await expect(
      service.searchEvents({ minPrice: 100, maxPrice: 50 })
    ).rejects.toThrow(ValidationError);

    await expect(
      service.searchEvents({
        startDate: '2027-06-10T00:00:00.000Z',
        endDate: '2027-06-01T00:00:00.000Z'
      })
    ).rejects.toThrow(ValidationError);
  });
});
