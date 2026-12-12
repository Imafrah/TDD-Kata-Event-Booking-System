import {
  Booking,
  BookingWithEvent,
  Event,
  EventSearchFilters,
  UpdateEventInput,
  User,
  UserRole
} from '../domain/types.js';

export interface IUserRepository {
  findByEmail(email: string): Promise<User | null>;
  findById(id: string): Promise<User | null>;
  create(input: {
    id: string;
    name: string;
    email: string;
    passwordHash: string;
    role: UserRole;
    createdAt: string;
  }): Promise<User>;
}

export interface IEventRepository {
  findById(id: string): Promise<Event | null>;
  findByCode(eventCode: string): Promise<Event | null>;
  findUpcoming(nowIso: string): Promise<Event[]>;
  findAll(): Promise<Event[]>;
  searchUpcoming(filters: EventSearchFilters, nowIso: string): Promise<Event[]>;
  create(event: Event): Promise<Event>;
  update(id: string, updates: UpdateEventInput, updatedAt: string): Promise<Event | null>;
  delete(id: string): Promise<boolean>;
  adjustSeats(id: string, delta: number, updatedAt: string): Promise<Event | null>;
}

export interface IBookingRepository {
  findById(id: string): Promise<Booking | null>;
  findByUserIdWithEvent(userId: string): Promise<BookingWithEvent[]>;
  createBookingAtomic(params: {
    bookingId: string;
    userId: string;
    eventId: string;
    tickets: number;
    nowIso: string;
  }): Promise<Booking>;
  cancelBookingAtomic(params: {
    bookingId: string;
    userId: string;
    nowIso: string;
  }): Promise<Booking>;
}
