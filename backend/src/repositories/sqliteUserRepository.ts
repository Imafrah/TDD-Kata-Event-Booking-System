import { AppDatabase } from '../db/database.js';
import { User, UserRole } from '../domain/types.js';
import { IUserRepository } from './interfaces.js';

interface UserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: string;
  created_at: string;
}

export class SqliteUserRepository implements IUserRepository {
  constructor(private readonly database: AppDatabase) {}

  private mapRow(row: UserRow): User {
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      passwordHash: row.password_hash,
      role: row.role as UserRole,
      createdAt: row.created_at
    };
  }

  async findByEmail(email: string): Promise<User | null> {
    const stmt = this.database.db.prepare(
      'SELECT id, name, email, password_hash, role, created_at FROM users WHERE email = ? LIMIT 1'
    );
    const row = stmt.get(email.trim().toLowerCase()) as UserRow | undefined;
    return row ? this.mapRow(row) : null;
  }

  async findById(id: string): Promise<User | null> {
    const stmt = this.database.db.prepare(
      'SELECT id, name, email, password_hash, role, created_at FROM users WHERE id = ? LIMIT 1'
    );
    const row = stmt.get(id) as UserRow | undefined;
    return row ? this.mapRow(row) : null;
  }

  async create(input: {
    id: string;
    name: string;
    email: string;
    passwordHash: string;
    role: UserRole;
    createdAt: string;
  }): Promise<User> {
    const stmt = this.database.db.prepare(`
      INSERT INTO users (id, name, email, password_hash, role, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    stmt.run(
      input.id,
      input.name,
      input.email.trim().toLowerCase(),
      input.passwordHash,
      input.role,
      input.createdAt
    );

    return {
      id: input.id,
      name: input.name,
      email: input.email.trim().toLowerCase(),
      passwordHash: input.passwordHash,
      role: input.role,
      createdAt: input.createdAt
    };
  }
}
