import crypto from 'node:crypto';
import { ConflictError, NotFoundError, ValidationError } from '../domain/errors.js';
import {
  CreateEventInput,
  Event,
  EventSearchFilters,
  UpdateEventInput
} from '../domain/types.js';
import { IEventRepository } from '../repositories/interfaces.js';

interface CacheEntry {
  expiresAt: number;
  events: Event[];
}

const CACHE_TTL_MS = 2000;
const MAX_CACHE_ENTRIES = 200;

/**
 * Encapsulates event catalog business rules, validation, search logic,
 * and bounded read caching with immediate mutation invalidation.
 */
export class EventService {
  private readonly readCache = new Map<string, CacheEntry>();
  private cacheHits = 0;
  private cacheMisses = 0;

  constructor(private readonly eventRepo: IEventRepository) {}

  public invalidateCache(): void {
    this.readCache.clear();
  }

  public getCacheStats(): { hits: number; misses: number; size: number } {
    return {
      hits: this.cacheHits,
      misses: this.cacheMisses,
      size: this.readCache.size
    };
  }

  async listUpcomingEvents(includePast = false): Promise<Event[]> {
    if (includePast) {
      return this.eventRepo.findAll();
    }

    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const cached = this.getCached('upcoming', nowMs);
    if (cached) {
      return cached.filter((evt) => evt.dateTime > nowIso);
    }

    const events = await this.eventRepo.findUpcoming(nowIso);
    this.setCached('upcoming', events, nowMs);
    return events;
  }

  async getEventById(id: string): Promise<Event> {
    const event = await this.eventRepo.findById(id);
    if (!event) {
      throw new NotFoundError('Event not found');
    }
    return event;
  }

  async searchEvents(filters: EventSearchFilters): Promise<Event[]> {
    const normalized: EventSearchFilters = {};

    if (filters.q?.trim()) normalized.q = filters.q.trim();
    if (filters.name?.trim()) normalized.name = filters.name.trim();
    if (filters.venue?.trim()) normalized.venue = filters.venue.trim();
    if (filters.category?.trim()) normalized.category = filters.category.trim().toLowerCase();

    if (filters.startDate?.trim()) {
      normalized.startDate = this.parseFilterDate(filters.startDate.trim(), 'start');
    }
    if (filters.endDate?.trim()) {
      normalized.endDate = this.parseFilterDate(filters.endDate.trim(), 'end');
    }
    if (normalized.startDate && normalized.endDate && normalized.startDate > normalized.endDate) {
      throw new ValidationError('startDate must be earlier than or equal to endDate');
    }

    if (filters.minPrice !== undefined) {
      if (!Number.isFinite(filters.minPrice) || filters.minPrice < 0) {
        throw new ValidationError('minPrice must be a non-negative number');
      }
      normalized.minPrice = filters.minPrice;
    }
    if (filters.maxPrice !== undefined) {
      if (!Number.isFinite(filters.maxPrice) || filters.maxPrice < 0) {
        throw new ValidationError('maxPrice must be a non-negative number');
      }
      normalized.maxPrice = filters.maxPrice;
    }
    if (
      normalized.minPrice !== undefined &&
      normalized.maxPrice !== undefined &&
      normalized.minPrice > normalized.maxPrice
    ) {
      throw new ValidationError('minPrice must be less than or equal to maxPrice');
    }

    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const cacheKey = `search:${JSON.stringify(normalized)}`;
    const cached = this.getCached(cacheKey, nowMs);
    if (cached) {
      return cached.filter((evt) => evt.dateTime > nowIso);
    }

    const results = await this.eventRepo.searchUpcoming(normalized, nowIso);
    this.setCached(cacheKey, results, nowMs);
    return results;
  }

  async createEvent(input: CreateEventInput): Promise<Event> {
    const eventCode = this.requireNonEmptyString(input.eventCode, 'eventCode').toUpperCase();
    const name = this.requireNonEmptyString(input.name, 'name');
    const venue = this.requireNonEmptyString(input.venue, 'venue');
    const category = this.requireNonEmptyString(input.category, 'category').toLowerCase();
    const dateTime = this.parseValidIsoDate(input.dateTime, 'dateTime');
    const ticketPrice = this.validateTicketPrice(input.ticketPrice);
    const seatsAvailable = this.validateSeatsCount(input.seatsAvailable);

    const existing = await this.eventRepo.findByCode(eventCode);
    if (existing) {
      throw new ConflictError(`An event with code "${eventCode}" already exists`);
    }

    const now = new Date().toISOString();
    const event: Event = {
      id: crypto.randomUUID(),
      eventCode,
      name,
      venue,
      category,
      dateTime,
      ticketPrice,
      seatsAvailable,
      createdAt: now,
      updatedAt: now
    };

    const created = await this.eventRepo.create(event);
    this.invalidateCache();
    return created;
  }

  async updateEvent(id: string, input: UpdateEventInput): Promise<Event> {
    const existing = await this.eventRepo.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    const sanitized: UpdateEventInput = {};

    if (input.eventCode !== undefined) {
      const code = this.requireNonEmptyString(input.eventCode, 'eventCode').toUpperCase();
      const conflict = await this.eventRepo.findByCode(code);
      if (conflict && conflict.id !== id) {
        throw new ConflictError(`An event with code "${code}" already exists`);
      }
      sanitized.eventCode = code;
    }

    if (input.name !== undefined) {
      sanitized.name = this.requireNonEmptyString(input.name, 'name');
    }
    if (input.venue !== undefined) {
      sanitized.venue = this.requireNonEmptyString(input.venue, 'venue');
    }
    if (input.category !== undefined) {
      sanitized.category = this.requireNonEmptyString(input.category, 'category').toLowerCase();
    }
    if (input.dateTime !== undefined) {
      sanitized.dateTime = this.parseValidIsoDate(input.dateTime, 'dateTime');
    }
    if (input.ticketPrice !== undefined) {
      sanitized.ticketPrice = this.validateTicketPrice(input.ticketPrice);
    }
    if (input.seatsAvailable !== undefined) {
      sanitized.seatsAvailable = this.validateSeatsCount(input.seatsAvailable);
    }

    const updated = await this.eventRepo.update(id, sanitized, new Date().toISOString());
    if (!updated) {
      throw new NotFoundError('Event not found');
    }
    this.invalidateCache();
    return updated;
  }

  async deleteEvent(id: string): Promise<void> {
    const deleted = await this.eventRepo.delete(id);
    if (!deleted) {
      throw new NotFoundError('Event not found');
    }
    this.invalidateCache();
  }

  private getCached(key: string, nowMs: number): Event[] | null {
    const entry = this.readCache.get(key);
    if (!entry) {
      this.cacheMisses += 1;
      return null;
    }
    if (entry.expiresAt <= nowMs) {
      this.readCache.delete(key);
      this.cacheMisses += 1;
      return null;
    }
    this.cacheHits += 1;
    return entry.events;
  }

  private setCached(key: string, events: Event[], nowMs: number): void {
    if (this.readCache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = this.readCache.keys().next().value;
      if (oldestKey !== undefined) {
        this.readCache.delete(oldestKey);
      }
    }
    this.readCache.set(key, {
      expiresAt: nowMs + CACHE_TTL_MS,
      events
    });
  }

  private requireNonEmptyString(value: unknown, fieldName: string): string {
    if (typeof value !== 'string' || !value.trim()) {
      throw new ValidationError(`${fieldName} is required`);
    }
    return value.trim();
  }

  private parseValidIsoDate(value: unknown, fieldName: string): string {
    if (typeof value !== 'string' || !value.trim()) {
      throw new ValidationError(`${fieldName} is required`);
    }
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      throw new ValidationError(`${fieldName} must be a valid date and time`);
    }
    return parsed.toISOString();
  }

  private parseFilterDate(value: string, bound: 'start' | 'end'): string {
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return bound === 'start' ? `${value}T00:00:00.000Z` : `${value}T23:59:59.999Z`;
    }
    return this.parseValidIsoDate(value, bound === 'start' ? 'startDate' : 'endDate');
  }

  private validateTicketPrice(value: unknown): number {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
      throw new ValidationError('ticketPrice must be a non-negative number');
    }
    return Number(value.toFixed(2));
  }

  private validateSeatsCount(value: unknown): number {
    if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
      throw new ValidationError('seatsAvailable must be a whole number of at least 0');
    }
    return value;
  }
}
