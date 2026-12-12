import { StatementSync } from 'node:sqlite';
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
  private readonly findByEmailStmt: StatementSync;
  private readonly findByIdStmt: StatementSync;
  private readonly insertUserStmt: StatementSync;

  constructor(private readonly database: AppDatabase) {
    this.findByEmailStmt = this.database.db.prepare(
      'SELECT id, name, email, password_hash, role, created_at FROM users WHERE email = ? LIMIT 1'
    );
    this.findByIdStmt = this.database.db.prepare(
      'SELECT id, name, email, password_hash, role, created_at FROM users WHERE id = ? LIMIT 1'
    );
    this.insertUserStmt = this.database.db.prepare(`
      INSERT INTO users (id, name, email, password_hash, role, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
  }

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
    const row = this.findByEmailStmt.get(email.trim().toLowerCase()) as UserRow | undefined;
    return row ? this.mapRow(row) : null;
  }

  async findById(id: string): Promise<User | null> {
    const row = this.findByIdStmt.get(id) as UserRow | undefined;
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
    const normalizedEmail = input.email.trim().toLowerCase();
    this.insertUserStmt.run(
      input.id,
      input.name,
      normalizedEmail,
      input.passwordHash,
      input.role,
      input.createdAt
    );

    return {
      id: input.id,
      name: input.name,
      email: normalizedEmail,
      passwordHash: input.passwordHash,
      role: input.role,
      createdAt: input.createdAt
    };
  }
}
