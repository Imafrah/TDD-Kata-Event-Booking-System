import { StatementSync } from 'node:sqlite';
import { AppDatabase } from '../db/database.js';
import { Event, EventSearchFilters, UpdateEventInput } from '../domain/types.js';
import { IEventRepository } from './interfaces.js';

interface EventRow {
  id: string;
  event_code: string;
  name: string;
  venue: string;
  category: string;
  date_time: string;
  ticket_price: number;
  seats_available: number;
  created_at: string;
  updated_at: string;
}

export class SqliteEventRepository implements IEventRepository {
  private readonly findByIdStmt: StatementSync;
  private readonly findByCodeStmt: StatementSync;
  private readonly findUpcomingStmt: StatementSync;
  private readonly findAllStmt: StatementSync;
  private readonly insertEventStmt: StatementSync;
  private readonly deleteEventStmt: StatementSync;
  private readonly adjustSeatsStmt: StatementSync;

  constructor(private readonly database: AppDatabase) {
    this.findByIdStmt = this.database.db.prepare('SELECT * FROM events WHERE id = ? LIMIT 1');
    this.findByCodeStmt = this.database.db.prepare(
      'SELECT * FROM events WHERE event_code = ? COLLATE NOCASE LIMIT 1'
    );
    this.findUpcomingStmt = this.database.db.prepare(
      'SELECT * FROM events WHERE date_time > ? ORDER BY date_time ASC'
    );
    this.findAllStmt = this.database.db.prepare('SELECT * FROM events ORDER BY date_time ASC');
    this.insertEventStmt = this.database.db.prepare(`
      INSERT INTO events (
        id, event_code, name, venue, category, date_time, ticket_price, seats_available, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    this.deleteEventStmt = this.database.db.prepare('DELETE FROM events WHERE id = ?');
    this.adjustSeatsStmt = this.database.db.prepare(
      'UPDATE events SET seats_available = seats_available + ?, updated_at = ? WHERE id = ? AND seats_available + ? >= 0 RETURNING *'
    );
  }

  private mapRow(row: EventRow): Event {
    return {
      id: row.id,
      eventCode: row.event_code,
      name: row.name,
      venue: row.venue,
      category: row.category,
      dateTime: row.date_time,
      ticketPrice: row.ticket_price,
      seatsAvailable: row.seats_available,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }

  async findById(id: string): Promise<Event | null> {
    const row = this.findByIdStmt.get(id) as EventRow | undefined;
    return row ? this.mapRow(row) : null;
  }

  async findByCode(eventCode: string): Promise<Event | null> {
    const row = this.findByCodeStmt.get(eventCode.trim()) as EventRow | undefined;
    return row ? this.mapRow(row) : null;
  }

  async findUpcoming(nowIso: string): Promise<Event[]> {
    const rows = this.findUpcomingStmt.all(nowIso) as unknown as EventRow[];
    return rows.map((row) => this.mapRow(row));
  }

  async findAll(): Promise<Event[]> {
    const rows = this.findAllStmt.all() as unknown as EventRow[];
    return rows.map((row) => this.mapRow(row));
  }

  async searchUpcoming(filters: EventSearchFilters, nowIso: string): Promise<Event[]> {
    const conditions: string[] = ['date_time > ?'];
    const params: Array<string | number> = [nowIso];

    if (filters.q) {
      const pattern = `%${filters.q}%`;
      conditions.push(
        '(name LIKE ? COLLATE NOCASE OR venue LIKE ? COLLATE NOCASE OR event_code LIKE ? COLLATE NOCASE OR category LIKE ? COLLATE NOCASE)'
      );
      params.push(pattern, pattern, pattern, pattern);
    }

    if (filters.name) {
      conditions.push('name LIKE ? COLLATE NOCASE');
      params.push(`%${filters.name}%`);
    }

    if (filters.venue) {
      conditions.push('venue LIKE ? COLLATE NOCASE');
      params.push(`%${filters.venue}%`);
    }

    if (filters.category) {
      conditions.push('category = ? COLLATE NOCASE');
      params.push(filters.category);
    }

    if (filters.startDate) {
      conditions.push('date_time >= ?');
      params.push(filters.startDate);
    }

    if (filters.endDate) {
      conditions.push('date_time <= ?');
      params.push(filters.endDate);
    }

    if (filters.minPrice !== undefined) {
      conditions.push('ticket_price >= ?');
      params.push(filters.minPrice);
    }

    if (filters.maxPrice !== undefined) {
      conditions.push('ticket_price <= ?');
      params.push(filters.maxPrice);
    }

    const sql = `SELECT * FROM events WHERE ${conditions.join(' AND ')} ORDER BY date_time ASC`;
    const stmt = this.database.db.prepare(sql);
    const rows = stmt.all(...params) as unknown as EventRow[];
    return rows.map((row) => this.mapRow(row));
  }

  async create(event: Event): Promise<Event> {
    this.insertEventStmt.run(
      event.id,
      event.eventCode,
      event.name,
      event.venue,
      event.category,
      event.dateTime,
      event.ticketPrice,
      event.seatsAvailable,
      event.createdAt,
      event.updatedAt
    );
    return event;
  }

  async update(id: string, updates: UpdateEventInput, updatedAt: string): Promise<Event | null> {
    const columnMap: Array<[keyof UpdateEventInput, string]> = [
      ['eventCode', 'event_code'],
      ['name', 'name'],
      ['venue', 'venue'],
      ['category', 'category'],
      ['dateTime', 'date_time'],
      ['ticketPrice', 'ticket_price'],
      ['seatsAvailable', 'seats_available']
    ];

    const setClauses: string[] = [];
    const params: Array<string | number> = [];

    for (const [key, column] of columnMap) {
      const value = updates[key];
      if (value !== undefined) {
        setClauses.push(`${column} = ?`);
        params.push(value);
      }
    }

    setClauses.push('updated_at = ?');
    params.push(updatedAt, id);

    const stmt = this.database.db.prepare(
      `UPDATE events SET ${setClauses.join(', ')} WHERE id = ? RETURNING *`
    );
    const row = stmt.get(...params) as EventRow | undefined;
    return row ? this.mapRow(row) : null;
  }

  async delete(id: string): Promise<boolean> {
    const result = this.deleteEventStmt.run(id);
    return result.changes > 0;
  }

  async adjustSeats(id: string, delta: number, updatedAt: string): Promise<Event | null> {
    const row = this.adjustSeatsStmt.get(delta, updatedAt, id, delta) as EventRow | undefined;
    return row ? this.mapRow(row) : null;
  }
}
