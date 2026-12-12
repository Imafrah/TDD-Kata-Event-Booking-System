import { describe, it, expect, beforeEach } from 'vitest';
import { AuthService } from '../../src/services/authService.js';
import { IUserRepository } from '../../src/repositories/interfaces.js';
import { User, UserRole } from '../../src/domain/types.js';
import { ConflictError, UnauthorizedError, ValidationError } from '../../src/domain/errors.js';

class InMemoryUserRepoDouble implements IUserRepository {
  private users: User[] = [];

  async findByEmail(email: string): Promise<User | null> {
    const normalized = email.trim().toLowerCase();
    return this.users.find((u) => u.email.toLowerCase() === normalized) ?? null;
  }

  async findById(id: string): Promise<User | null> {
    return this.users.find((u) => u.id === id) ?? null;
  }

  async create(input: {
    id: string;
    name: string;
    email: string;
    passwordHash: string;
    role: UserRole;
    createdAt: string;
  }): Promise<User> {
    const user: User = { ...input };
    this.users.push(user);
    return user;
  }
}

describe('AuthService (Unit)', () => {
  let userRepo: InMemoryUserRepoDouble;
  let authService: AuthService;

  beforeEach(() => {
    userRepo = new InMemoryUserRepoDouble();
    authService = new AuthService(userRepo, 'test-jwt-secret-key', '1h');
  });

  it('registers a new user with hashed password and returns JWT token', async () => {
    const result = await authService.register({
      name: 'Alice Johnson',
      email: 'Alice@Example.com',
      password: 'Password123'
    });

    expect(result.user.id).toBeTruthy();
    expect(result.user.name).toBe('Alice Johnson');
    expect(result.user.email).toBe('alice@example.com');
    expect(result.user.role).toBe('user');
    expect((result.user as unknown as Record<string, unknown>).passwordHash).toBeUndefined();
    expect(result.token).toBeTruthy();

    const stored = await userRepo.findByEmail('alice@example.com');
    expect(stored).not.toBeNull();
    expect(stored?.passwordHash).not.toBe('Password123');
  });

  it('rejects registration with invalid email, empty name, or short password', async () => {
    await expect(
      authService.register({ name: '  ', email: 'a@b.com', password: 'Password123' })
    ).rejects.toThrow(ValidationError);

    await expect(
      authService.register({ name: 'Alice', email: 'not-an-email', password: 'Password123' })
    ).rejects.toThrow(ValidationError);

    await expect(
      authService.register({ name: 'Alice', email: 'alice@example.com', password: '123' })
    ).rejects.toThrow(ValidationError);
  });

  it('rejects duplicate email registration regardless of case', async () => {
    await authService.register({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123'
    });

    await expect(
      authService.register({
        name: 'Alice Clone',
        email: 'ALICE@example.com',
        password: 'Password456'
      })
    ).rejects.toThrow(ConflictError);
  });

  it('logs in an existing user with valid credentials and verifies token', async () => {
    await authService.register({
      name: 'Bob Smith',
      email: 'bob@example.com',
      password: 'SecretPass1'
    });

    const loginResult = await authService.login({
      email: 'BOB@example.com',
      password: 'SecretPass1'
    });

    expect(loginResult.user.email).toBe('bob@example.com');
    expect(loginResult.token).toBeTruthy();

    const payload = authService.verifyToken(loginResult.token);
    expect(payload.sub).toBe(loginResult.user.id);
    expect(payload.email).toBe('bob@example.com');
    expect(payload.role).toBe('user');
  });

  it('rejects login with invalid email or wrong password', async () => {
    await authService.register({
      name: 'Bob Smith',
      email: 'bob@example.com',
      password: 'SecretPass1'
    });

    await expect(
      authService.login({ email: 'nobody@example.com', password: 'SecretPass1' })
    ).rejects.toThrow(UnauthorizedError);

    await expect(
      authService.login({ email: 'bob@example.com', password: 'WrongPassword' })
    ).rejects.toThrow(UnauthorizedError);
  });
});
