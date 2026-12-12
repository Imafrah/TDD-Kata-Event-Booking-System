import { AppDatabase } from '../db/database.js';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError
} from '../domain/errors.js';
import { Booking, BookingStatus, BookingWithEvent } from '../domain/types.js';
import { IBookingRepository } from './interfaces.js';

interface BookingRow {
  id: string;
  user_id: string;
  event_id: string;
  tickets: number;
  total_price: number;
  booked_at: string;
  status: string;
}

interface BookingJoinRow extends BookingRow {
  event_code: string;
  event_name: string;
  event_venue: string;
  event_category: string;
  event_date_time: string;
  event_ticket_price: number;
}

interface EventBookingMetaRow {
  id: string;
  date_time: string;
  ticket_price: number;
  seats_available: number;
}

export class SqliteBookingRepository implements IBookingRepository {
  constructor(private readonly database: AppDatabase) {}

  private mapRow(row: BookingRow): Booking {
    return {
      id: row.id,
      userId: row.user_id,
      eventId: row.event_id,
      tickets: row.tickets,
      totalPrice: row.total_price,
      bookedAt: row.booked_at,
      status: row.status as BookingStatus
    };
  }

  async findById(id: string): Promise<Booking | null> {
    const stmt = this.database.db.prepare('SELECT * FROM bookings WHERE id = ? LIMIT 1');
    const row = stmt.get(id) as BookingRow | undefined;
    return row ? this.mapRow(row) : null;
  }

  async findByUserIdWithEvent(userId: string): Promise<BookingWithEvent[]> {
    const stmt = this.database.db.prepare(`
      SELECT
        b.id,
        b.user_id,
        b.event_id,
        b.tickets,
        b.total_price,
        b.booked_at,
        b.status,
        e.event_code,
        e.name AS event_name,
        e.venue AS event_venue,
        e.category AS event_category,
        e.date_time AS event_date_time,
        e.ticket_price AS event_ticket_price
      FROM bookings b
      INNER JOIN events e ON e.id = b.event_id
      WHERE b.user_id = ?
      ORDER BY b.booked_at DESC
    `);
    const rows = stmt.all(userId) as unknown as BookingJoinRow[];
    return rows.map((row) => ({
      ...this.mapRow(row),
      event: {
        id: row.event_id,
        eventCode: row.event_code,
        name: row.event_name,
        venue: row.event_venue,
        category: row.event_category,
        dateTime: row.event_date_time,
        ticketPrice: row.event_ticket_price
      }
    }));
  }

  async createBookingAtomic(params: {
    bookingId: string;
    userId: string;
    eventId: string;
    tickets: number;
    nowIso: string;
  }): Promise<Booking> {
    return this.database.transaction(() => {
      const eventStmt = this.database.db.prepare(
        'SELECT id, date_time, ticket_price, seats_available FROM events WHERE id = ? LIMIT 1'
      );
      const event = eventStmt.get(params.eventId) as EventBookingMetaRow | undefined;
      if (!event) {
        throw new NotFoundError('Event not found');
      }

      if (event.date_time <= params.nowIso) {
        throw new ValidationError('Cannot book tickets for a past event');
      }

      if (params.tickets > event.seats_available) {
        throw new ValidationError(
          `Only ${event.seats_available} seat(s) available for this event`
        );
      }

      const updateEventStmt = this.database.db.prepare(`
        UPDATE events
        SET seats_available = seats_available - ?, updated_at = ?
        WHERE id = ? AND seats_available >= ?
      `);
      const updateResult = updateEventStmt.run(
        params.tickets,
        params.nowIso,
        params.eventId,
        params.tickets
      );
      if (updateResult.changes === 0) {
        throw new ValidationError('Not enough seats available');
      }

      const totalPrice = Number((event.ticket_price * params.tickets).toFixed(2));
      const insertBookingStmt = this.database.db.prepare(`
        INSERT INTO bookings (id, user_id, event_id, tickets, total_price, booked_at, status)
        VALUES (?, ?, ?, ?, ?, ?, 'confirmed')
      `);
      insertBookingStmt.run(
        params.bookingId,
        params.userId,
        params.eventId,
        params.tickets,
        totalPrice,
        params.nowIso
      );

      return {
        id: params.bookingId,
        userId: params.userId,
        eventId: params.eventId,
        tickets: params.tickets,
        totalPrice,
        bookedAt: params.nowIso,
        status: 'confirmed'
      };
    });
  }

  async cancelBookingAtomic(params: {
    bookingId: string;
    userId: string;
    nowIso: string;
  }): Promise<Booking> {
    return this.database.transaction(() => {
      const bookingStmt = this.database.db.prepare(
        'SELECT * FROM bookings WHERE id = ? LIMIT 1'
      );
      const booking = bookingStmt.get(params.bookingId) as BookingRow | undefined;
      if (!booking) {
        throw new NotFoundError('Booking not found');
      }

      if (booking.user_id !== params.userId) {
        throw new ForbiddenError('You can only cancel your own bookings');
      }

      if (booking.status === 'cancelled') {
        throw new ConflictError('Booking has already been cancelled');
      }

      const eventStmt = this.database.db.prepare(
        'SELECT id, date_time, ticket_price, seats_available FROM events WHERE id = ? LIMIT 1'
      );
      const event = eventStmt.get(booking.event_id) as EventBookingMetaRow | undefined;
      if (!event) {
        throw new NotFoundError('Associated event not found');
      }

      if (event.date_time <= params.nowIso) {
        throw new ValidationError('Cannot cancel a booking after the event has started');
      }

      const cancelStmt = this.database.db.prepare(
        "UPDATE bookings SET status = 'cancelled' WHERE id = ? AND status = 'confirmed'"
      );
      const cancelResult = cancelStmt.run(params.bookingId);
      if (cancelResult.changes === 0) {
        throw new ConflictError('Booking has already been cancelled');
      }

      const restoreSeatsStmt = this.database.db.prepare(
        'UPDATE events SET seats_available = seats_available + ?, updated_at = ? WHERE id = ?'
      );
      restoreSeatsStmt.run(booking.tickets, params.nowIso, booking.event_id);

      return {
        ...this.mapRow(booking),
        status: 'cancelled'
      };
    });
  }
}
