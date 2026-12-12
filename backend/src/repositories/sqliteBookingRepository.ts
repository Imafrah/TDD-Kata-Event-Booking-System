import { StatementSync } from 'node:sqlite';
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
  private readonly findByIdStmt: StatementSync;
  private readonly findByUserIdStmt: StatementSync;
  private readonly getEventMetaStmt: StatementSync;
  private readonly decrementSeatsStmt: StatementSync;
  private readonly insertBookingStmt: StatementSync;
  private readonly cancelBookingStmt: StatementSync;
  private readonly restoreSeatsStmt: StatementSync;

  constructor(private readonly database: AppDatabase) {
    this.findByIdStmt = this.database.db.prepare('SELECT * FROM bookings WHERE id = ? LIMIT 1');
    this.findByUserIdStmt = this.database.db.prepare(`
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
    this.getEventMetaStmt = this.database.db.prepare(
      'SELECT id, date_time, ticket_price, seats_available FROM events WHERE id = ? LIMIT 1'
    );
    this.decrementSeatsStmt = this.database.db.prepare(`
      UPDATE events
      SET seats_available = seats_available - ?, updated_at = ?
      WHERE id = ? AND seats_available >= ?
    `);
    this.insertBookingStmt = this.database.db.prepare(`
      INSERT INTO bookings (id, user_id, event_id, tickets, total_price, booked_at, status)
      VALUES (?, ?, ?, ?, ?, ?, 'confirmed')
    `);
    this.cancelBookingStmt = this.database.db.prepare(
      "UPDATE bookings SET status = 'cancelled' WHERE id = ? AND status = 'confirmed'"
    );
    this.restoreSeatsStmt = this.database.db.prepare(
      'UPDATE events SET seats_available = seats_available + ?, updated_at = ? WHERE id = ?'
    );
  }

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
    const row = this.findByIdStmt.get(id) as BookingRow | undefined;
    return row ? this.mapRow(row) : null;
  }

  async findByUserIdWithEvent(userId: string): Promise<BookingWithEvent[]> {
    const rows = this.findByUserIdStmt.all(userId) as unknown as BookingJoinRow[];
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
      const event = this.getEventMetaStmt.get(params.eventId) as EventBookingMetaRow | undefined;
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

      const updateResult = this.decrementSeatsStmt.run(
        params.tickets,
        params.nowIso,
        params.eventId,
        params.tickets
      );
      if (updateResult.changes === 0) {
        throw new ValidationError('Not enough seats available');
      }

      const totalPrice = Number((event.ticket_price * params.tickets).toFixed(2));
      this.insertBookingStmt.run(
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
      const booking = this.findByIdStmt.get(params.bookingId) as BookingRow | undefined;
      if (!booking) {
        throw new NotFoundError('Booking not found');
      }

      if (booking.user_id !== params.userId) {
        throw new ForbiddenError('You can only cancel your own bookings');
      }

      if (booking.status === 'cancelled') {
        throw new ConflictError('Booking has already been cancelled');
      }

      const event = this.getEventMetaStmt.get(booking.event_id) as EventBookingMetaRow | undefined;
      if (!event) {
        throw new NotFoundError('Associated event not found');
      }

      if (event.date_time <= params.nowIso) {
        throw new ValidationError('Cannot cancel a booking after the event has started');
      }

      const cancelResult = this.cancelBookingStmt.run(params.bookingId);
      if (cancelResult.changes === 0) {
        throw new ConflictError('Booking has already been cancelled');
      }

      this.restoreSeatsStmt.run(booking.tickets, params.nowIso, booking.event_id);

      return {
        ...this.mapRow(booking),
        status: 'cancelled'
      };
    });
  }
}
