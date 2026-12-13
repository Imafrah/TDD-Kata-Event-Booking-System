import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

/**
 * Manages the SQLite file-based database connection, high-concurrency pragmas,
 * schema initialization, and atomic transactions.
 */
export class AppDatabase {
  public readonly db: DatabaseSync;

  constructor(dbPath: string) {
    if (!dbPath || dbPath.trim() === ':memory:') {
      throw new Error('An on-disk SQLite database file path is required; in-memory databases are not allowed.');
    }

    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    this.db = new DatabaseSync(dbPath);
    // High-concurrency and throughput tuning for WAL mode
    this.db.exec('PRAGMA foreign_keys = ON;');
    this.db.exec('PRAGMA busy_timeout = 5000;');
    this.db.exec('PRAGMA temp_store = MEMORY;');
    try {
      this.db.exec('PRAGMA journal_mode = WAL;');
      this.db.exec('PRAGMA synchronous = NORMAL;');
      this.db.exec('PRAGMA cache_size = -64000;');
      this.db.exec('PRAGMA mmap_size = 268435456;');
    } catch {
      // Fall back cleanly if the host filesystem restricts WAL or mmap
    }
    this.initializeSchema();
  }

  private initializeSchema(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE COLLATE NOCASE,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL CHECK (role IN ('user', 'admin')),
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS events (
        id TEXT PRIMARY KEY,
        event_code TEXT NOT NULL UNIQUE COLLATE NOCASE,
        name TEXT NOT NULL,
        venue TEXT NOT NULL,
        category TEXT NOT NULL,
        date_time TEXT NOT NULL,
        ticket_price REAL NOT NULL CHECK (ticket_price >= 0),
        seats_available INTEGER NOT NULL CHECK (seats_available >= 0),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_events_date_time ON events(date_time);
      CREATE INDEX IF NOT EXISTS idx_events_category ON events(category);
      CREATE INDEX IF NOT EXISTS idx_events_category_date ON events(category, date_time);
      CREATE INDEX IF NOT EXISTS idx_events_price ON events(ticket_price);

      CREATE TABLE IF NOT EXISTS bookings (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        event_id TEXT NOT NULL,
        tickets INTEGER NOT NULL CHECK (tickets >= 1),
        total_price REAL NOT NULL CHECK (total_price >= 0),
        booked_at TEXT NOT NULL,
        status TEXT NOT NULL CHECK (status IN ('confirmed', 'cancelled')),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_bookings_user_id ON bookings(user_id);
      CREATE INDEX IF NOT EXISTS idx_bookings_event_id ON bookings(event_id);
      CREATE INDEX IF NOT EXISTS idx_bookings_user_booked ON bookings(user_id, booked_at DESC);

      CREATE TABLE IF NOT EXISTS idempotency_keys (
        user_id TEXT NOT NULL,
        method TEXT NOT NULL,
        path TEXT NOT NULL,
        idempotency_key TEXT NOT NULL,
        request_hash TEXT NOT NULL,
        status_code INTEGER NOT NULL,
        response_body TEXT NOT NULL,
        created_at TEXT NOT NULL,
        PRIMARY KEY (user_id, method, path, idempotency_key)
      );
    `);
  }

  /**
   * Executes a synchronous callback inside an immediate SQLite transaction.
   * Guarantees atomic read-check-write operations for seat reservations and cancellations.
   */
  public transaction<T>(fn: () => T): T {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const result = fn();
      this.db.exec('COMMIT');
      return result;
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  /**
   * Verifies active SQLite query responsiveness for readiness probes.
   */
  public ping(): boolean {
    try {
      const row = this.db.prepare('SELECT 1 AS ok').get() as { ok: number } | undefined;
      return row?.ok === 1;
    } catch {
      return false;
    }
  }

  public close(): void {
    this.db.close();
  }
}
