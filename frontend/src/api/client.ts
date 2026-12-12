import {
  AuthResponse,
  BookingItem,
  EventItem,
  EventPayload,
  EventSearchParams
} from '../types/api';

const API_BASE = import.meta.env.VITE_API_URL ?? '/api';

export class ApiError extends Error {
  public readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(
      typeof data.error === 'string' ? data.error : 'Request failed',
      response.status
    );
  }

  return data as T;
}

export const apiClient = {
  register(payload: { name: string; email: string; password: string }): Promise<AuthResponse> {
    return request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  login(payload: { email: string; password: string }): Promise<AuthResponse> {
    return request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  getUpcomingEvents(
    token: string,
    includePast = false,
    signal?: AbortSignal
  ): Promise<EventItem[]> {
    const query = includePast ? '?includePast=true' : '';
    return request<EventItem[]>(`/events${query}`, { signal }, token);
  },

  searchEvents(
    token: string,
    params: EventSearchParams,
    signal?: AbortSignal
  ): Promise<EventItem[]> {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && String(value).trim() !== '') {
        searchParams.set(key, String(value).trim());
      }
    });
    const qs = searchParams.toString();
    return request<EventItem[]>(`/events/search${qs ? `?${qs}` : ''}`, { signal }, token);
  },

  createEvent(token: string, payload: EventPayload): Promise<EventItem> {
    return request<EventItem>(
      '/events',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    );
  },

  updateEvent(token: string, id: string, payload: Partial<EventPayload>): Promise<EventItem> {
    return request<EventItem>(
      `/events/${id}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      token
    );
  },

  deleteEvent(token: string, id: string): Promise<{ message: string }> {
    return request<{ message: string }>(`/events/${id}`, { method: 'DELETE' }, token);
  },

  addSeats(token: string, id: string, seats: number): Promise<EventItem> {
    return request<EventItem>(
      `/events/${id}/add-seats`,
      { method: 'POST', body: JSON.stringify({ seats }) },
      token
    );
  },

  bookTickets(token: string, id: string, tickets: number): Promise<BookingItem> {
    return request<BookingItem>(
      `/events/${id}/book`,
      {
        method: 'POST',
        headers: { 'Idempotency-Key': crypto.randomUUID() },
        body: JSON.stringify({ tickets })
      },
      token
    );
  },

  getMyBookings(token: string): Promise<BookingItem[]> {
    return request<BookingItem[]>('/bookings/me', {}, token);
  },

  cancelBooking(token: string, bookingId: string): Promise<BookingItem> {
    return request<BookingItem>(
      `/bookings/${bookingId}/cancel`,
      {
        method: 'POST',
        headers: { 'Idempotency-Key': crypto.randomUUID() }
      },
      token
    );
  }
};
