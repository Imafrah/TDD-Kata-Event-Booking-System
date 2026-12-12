import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { ConflictError, UnauthorizedError, ValidationError } from '../domain/errors.js';
import {
  AuthResult,
  AuthTokenPayload,
  LoginInput,
  PublicUser,
  RegisterInput,
  User,
  UserRole
} from '../domain/types.js';
import { IUserRepository } from '../repositories/interfaces.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SCRYPT_KEY_LENGTH = 64;
const SCRYPT_PREFIX = 'scrypt$';

function scryptAsync(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, SCRYPT_KEY_LENGTH, { N: 16384, r: 8, p: 1 }, (err, key) => {
      if (err) reject(err);
      else resolve(key);
    });
  });
}

/**
 * Handles user registration, non-blocking credential verification, and JWT issuance/validation.
 */
export class AuthService {
  constructor(
    private readonly userRepo: IUserRepository,
    private readonly jwtSecret: string,
    private readonly jwtExpiresIn: string = '24h'
  ) {}

  async register(input: RegisterInput): Promise<AuthResult> {
    const name = typeof input.name === 'string' ? input.name.trim() : '';
    const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
    const password = typeof input.password === 'string' ? input.password : '';

    if (!name) {
      throw new ValidationError('Name is required');
    }
    if (!EMAIL_REGEX.test(email)) {
      throw new ValidationError('A valid email address is required');
    }
    if (password.length < 6) {
      throw new ValidationError('Password must be at least 6 characters long');
    }

    const existing = await this.userRepo.findByEmail(email);
    if (existing) {
      throw new ConflictError('An account with this email already exists');
    }

    const passwordHash = await this.hashPassword(password);
    const user = await this.userRepo.create({
      id: crypto.randomUUID(),
      name,
      email,
      passwordHash,
      role: 'user',
      createdAt: new Date().toISOString()
    });

    return this.buildAuthResult(user);
  }

  async login(input: LoginInput): Promise<AuthResult> {
    const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
    const password = typeof input.password === 'string' ? input.password : '';

    if (!email || !password) {
      throw new ValidationError('Email and password are required');
    }

    const user = await this.userRepo.findByEmail(email);
    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const matches = await this.verifyPassword(password, user.passwordHash);
    if (!matches) {
      throw new UnauthorizedError('Invalid email or password');
    }

    return this.buildAuthResult(user);
  }

  /**
   * Ensures a seeded user (such as initial platform admin) exists idempotently.
   */
  async ensureUser(params: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
  }): Promise<PublicUser> {
    const normalizedEmail = params.email.trim().toLowerCase();
    const existing = await this.userRepo.findByEmail(normalizedEmail);
    if (existing) {
      return this.toPublicUser(existing);
    }

    const passwordHash = await this.hashPassword(params.password);
    const created = await this.userRepo.create({
      id: crypto.randomUUID(),
      name: params.name.trim(),
      email: normalizedEmail,
      passwordHash,
      role: params.role,
      createdAt: new Date().toISOString()
    });

    return this.toPublicUser(created);
  }

  verifyToken(token: string): AuthTokenPayload {
    try {
      const decoded = jwt.verify(token, this.jwtSecret) as jwt.JwtPayload;
      if (!decoded.sub || !decoded.email || !decoded.role) {
        throw new UnauthorizedError('Invalid authentication token');
      }
      return {
        sub: String(decoded.sub),
        email: String(decoded.email),
        role: decoded.role as UserRole
      };
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        throw error;
      }
      throw new UnauthorizedError('Invalid or expired authentication token');
    }
  }

  /**
   * Uses Node's native libuv-backed scrypt so password hashing never blocks the main event loop.
   */
  private async hashPassword(password: string): Promise<string> {
    const salt = crypto.randomBytes(16).toString('hex');
    const derived = await scryptAsync(password, salt);
    return `${SCRYPT_PREFIX}${salt}$${derived.toString('hex')}`;
  }

  private async verifyPassword(password: string, storedHash: string): Promise<boolean> {
    if (storedHash.startsWith(SCRYPT_PREFIX)) {
      const parts = storedHash.split('$');
      if (parts.length !== 3) return false;
      const [, salt, hexKey] = parts;
      const expected = Buffer.from(hexKey, 'hex');
      const actual = await scryptAsync(password, salt);
      if (expected.length !== actual.length) return false;
      return crypto.timingSafeEqual(expected, actual);
    }

    // Backwards compatibility with any existing bcrypt hashes
    return bcrypt.compare(password, storedHash);
  }

  private buildAuthResult(user: User): AuthResult {
    const payload: AuthTokenPayload = {
      sub: user.id,
      email: user.email,
      role: user.role
    };
    const token = jwt.sign(payload, this.jwtSecret, {
      expiresIn: this.jwtExpiresIn as jwt.SignOptions['expiresIn']
    });

    return {
      token,
      user: this.toPublicUser(user)
    };
  }

  private toPublicUser(user: User): PublicUser {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt
    };
  }
}
