import { describe, it, expect, beforeEach } from 'vitest';
import { BookingService } from '../../src/services/bookingService.js';
import { IBookingRepository, IEventRepository } from '../../src/repositories/interfaces.js';
import {
  Booking,
  BookingWithEvent,
  Event,
  EventSearchFilters,
  UpdateEventInput
} from '../../src/domain/types.js';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError
} from '../../src/domain/errors.js';

class InMemoryBookingRepoDouble implements IBookingRepository {
  public bookings: Booking[] = [];
  public events: Event[] = [];

  async findById(id: string): Promise<Booking | null> {
    return this.bookings.find((b) => b.id === id) ?? null;
  }

  async findByUserIdWithEvent(userId: string): Promise<BookingWithEvent[]> {
    return this.bookings
      .filter((b) => b.userId === userId)
      .map((b) => {
        const event = this.events.find((e) => e.id === b.eventId)!;
        return {
          ...b,
          event: {
            id: event.id,
            eventCode: event.eventCode,
            name: event.name,
            venue: event.venue,
            category: event.category,
            dateTime: event.dateTime,
            ticketPrice: event.ticketPrice
          }
        };
      });
  }

  async createBookingAtomic(params: {
    bookingId: string;
    userId: string;
    eventId: string;
    tickets: number;
    nowIso: string;
  }): Promise<Booking> {
    const event = this.events.find((e) => e.id === params.eventId);
    if (!event) throw new NotFoundError('Event not found');
    if (event.dateTime <= params.nowIso) {
      throw new ValidationError('Cannot book tickets for an event that has already passed');
    }
    if (params.tickets > event.seatsAvailable) {
      throw new ValidationError('Not enough seats available');
    }

    event.seatsAvailable -= params.tickets;
    const booking: Booking = {
      id: params.bookingId,
      userId: params.userId,
      eventId: params.eventId,
      tickets: params.tickets,
      totalPrice: Number((event.ticketPrice * params.tickets).toFixed(2)),
      bookedAt: params.nowIso,
      status: 'confirmed'
    };
    this.bookings.push(booking);
    return booking;
  }

  async cancelBookingAtomic(params: {
    bookingId: string;
    userId: string;
    nowIso: string;
  }): Promise<Booking> {
    const booking = this.bookings.find((b) => b.id === params.bookingId);
    if (!booking) throw new NotFoundError('Booking not found');
    if (booking.userId !== params.userId) {
      throw new ForbiddenError('You can only cancel your own bookings');
    }
    if (booking.status === 'cancelled') {
      throw new ConflictError('Booking is already cancelled');
    }
    const event = this.events.find((e) => e.id === booking.eventId);
    if (!event) throw new NotFoundError('Event not found');
    if (event.dateTime <= params.nowIso) {
      throw new ValidationError('Cannot cancel a booking after the event has started');
    }

    booking.status = 'cancelled';
    event.seatsAvailable += booking.tickets;
    return { ...booking };
  }
}

class InMemoryEventDouble implements IEventRepository {
  constructor(private readonly events: Event[]) {}
  async findById(id: string) {
    return this.events.find((e) => e.id === id) ?? null;
  }
  async findByCode() {
    return null;
  }
  async findUpcoming() {
    return [];
  }
  async findAll() {
    return [];
  }
  async searchUpcoming(_f: EventSearchFilters, _now: string) {
    return [];
  }
  async create(e: Event) {
    return e;
  }
  async update(_id: string, _u: UpdateEventInput) {
    return null;
  }
  async delete() {
    return false;
  }
  async adjustSeats(id: string, delta: number, updatedAt: string) {
    const event = this.events.find((e) => e.id === id);
    if (!event) return null;
    event.seatsAvailable += delta;
    event.updatedAt = updatedAt;
    return event;
  }
}

describe('BookingService (Unit)', () => {
  let bookingRepo: InMemoryBookingRepoDouble;
  let eventRepo: InMemoryEventDouble;
  let service: BookingService;

  const futureIso = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();
  const pastIso = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();

  beforeEach(() => {
    bookingRepo = new InMemoryBookingRepoDouble();
    bookingRepo.events.push({
      id: 'evt-future',
      eventCode: 'FUT-1',
      name: 'Future Concert',
      venue: 'Main Hall',
      category: 'concert',
      dateTime: futureIso,
      ticketPrice: 49.5,
      seatsAvailable: 10,
      createdAt: pastIso,
      updatedAt: pastIso
    });
    bookingRepo.events.push({
      id: 'evt-past',
      eventCode: 'PAST-1',
      name: 'Past Show',
      venue: 'Main Hall',
      category: 'theatre',
      dateTime: pastIso,
      ticketPrice: 30,
      seatsAvailable: 10,
      createdAt: pastIso,
      updatedAt: pastIso
    });
    eventRepo = new InMemoryEventDouble(bookingRepo.events);
    service = new BookingService(bookingRepo, eventRepo);
  });

  it('books valid whole-number tickets, calculates totalPrice, and decrements seats', async () => {
    const booking = await service.bookTickets('user-1', 'evt-future', 3);

    expect(booking.userId).toBe('user-1');
    expect(booking.eventId).toBe('evt-future');
    expect(booking.tickets).toBe(3);
    expect(booking.totalPrice).toBe(148.5);
    expect(booking.status).toBe('confirmed');
    expect(bookingRepo.events[0].seatsAvailable).toBe(7);
  });

  it('rejects non-integer, zero, negative, or excess ticket counts without changing seats', async () => {
    await expect(service.bookTickets('user-1', 'evt-future', 0)).rejects.toThrow(ValidationError);
    await expect(service.bookTickets('user-1', 'evt-future', -2)).rejects.toThrow(ValidationError);
    await expect(service.bookTickets('user-1', 'evt-future', 1.5)).rejects.toThrow(ValidationError);
    await expect(service.bookTickets('user-1', 'evt-future', 11)).rejects.toThrow(ValidationError);
    expect(bookingRepo.events[0].seatsAvailable).toBe(10);
  });

  it('rejects booking for past events', async () => {
    await expect(service.bookTickets('user-1', 'evt-past', 1)).rejects.toThrow(ValidationError);
  });

  it('adds whole-number seats to an event', async () => {
    const updated = await service.addSeats('evt-future', 25);
    expect(updated.seatsAvailable).toBe(35);

    await expect(service.addSeats('evt-future', 0)).rejects.toThrow(ValidationError);
    await expect(service.addSeats('evt-future', 2.5)).rejects.toThrow(ValidationError);
  });

  it('allows owner to cancel before event starts and prevents double cancellation or non-owner cancel', async () => {
    const booking = await service.bookTickets('user-1', 'evt-future', 4);
    expect(bookingRepo.events[0].seatsAvailable).toBe(6);

    await expect(service.cancelBooking('user-2', booking.id)).rejects.toThrow(ForbiddenError);

    const cancelled = await service.cancelBooking('user-1', booking.id);
    expect(cancelled.status).toBe('cancelled');
    expect(bookingRepo.events[0].seatsAvailable).toBe(10);

    await expect(service.cancelBooking('user-1', booking.id)).rejects.toThrow(ConflictError);
    expect(bookingRepo.events[0].seatsAvailable).toBe(10);
  });
});
