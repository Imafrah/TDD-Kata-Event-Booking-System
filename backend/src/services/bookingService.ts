import crypto from 'node:crypto';
import { NotFoundError, ValidationError } from '../domain/errors.js';
import { Booking, BookingWithEvent, Event } from '../domain/types.js';
import { IBookingRepository, IEventRepository } from '../repositories/interfaces.js';

/**
 * Coordinates ticket reservations, seat inventory additions, and booking cancellations.
 */
export class BookingService {
  constructor(
    private readonly bookingRepo: IBookingRepository,
    private readonly eventRepo: IEventRepository
  ) {}

  async bookTickets(userId: string, eventId: string, tickets: unknown): Promise<Booking> {
    const count = this.requirePositiveWholeNumber(tickets, 'tickets');

    return this.bookingRepo.createBookingAtomic({
      bookingId: crypto.randomUUID(),
      userId,
      eventId,
      tickets: count,
      nowIso: new Date().toISOString()
    });
  }

  async addSeats(eventId: string, seats: unknown): Promise<Event> {
    const count = this.requirePositiveWholeNumber(seats, 'seats');
    const updated = await this.eventRepo.adjustSeats(eventId, count, new Date().toISOString());
    if (!updated) {
      throw new NotFoundError('Event not found');
    }
    return updated;
  }

  async getUserBookings(userId: string): Promise<BookingWithEvent[]> {
    return this.bookingRepo.findByUserIdWithEvent(userId);
  }

  async cancelBooking(userId: string, bookingId: string): Promise<Booking> {
    return this.bookingRepo.cancelBookingAtomic({
      bookingId,
      userId,
      nowIso: new Date().toISOString()
    });
  }

  private requirePositiveWholeNumber(value: unknown, fieldName: string): number {
    if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) {
      throw new ValidationError(`${fieldName} must be a whole number of at least 1`);
    }
    return value;
  }
}
