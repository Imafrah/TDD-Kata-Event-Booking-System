import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { EventsPage } from '../EventsPage';
import { apiClient } from '../../api/client';
import { EventItem } from '../../types/api';

const mockEvents: EventItem[] = [
  {
    id: 'evt-1',
    eventCode: 'CONC-01',
    name: 'Neon Horizons Live Tour',
    venue: 'Madison Square Arena',
    category: 'concert',
    dateTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    ticketPrice: 89,
    seatsAvailable: 40,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({
    token: 'mock-jwt-token',
    user: {
      id: 'u1',
      name: 'Alex',
      email: 'alex@ticketpulse.com',
      role: 'user',
      createdAt: new Date().toISOString()
    },
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn()
  })
}));

describe('EventsPage Search & Filter', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('loads upcoming events initially and filters live when category or name changes', async () => {
    const getSpy = vi.spyOn(apiClient, 'getUpcomingEvents').mockResolvedValue(mockEvents);
    const searchSpy = vi.spyOn(apiClient, 'searchEvents').mockResolvedValue(mockEvents);

    render(
      <MemoryRouter>
        <EventsPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(getSpy).toHaveBeenCalledWith('mock-jwt-token', false, expect.any(AbortSignal));
    });
    expect(screen.getByText('Neon Horizons Live Tour')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Filter by category'), {
      target: { value: 'concert' }
    });

    await waitFor(() => {
      expect(searchSpy).toHaveBeenCalledWith(
        'mock-jwt-token',
        { category: 'concert' },
        expect.any(AbortSignal)
      );
    });

    fireEvent.change(screen.getByLabelText('Filter by event name'), {
      target: { value: 'Neon' }
    });

    await waitFor(() => {
      expect(searchSpy).toHaveBeenCalledWith(
        'mock-jwt-token',
        { name: 'Neon', category: 'concert' },
        expect.any(AbortSignal)
      );
    });

    fireEvent.click(screen.getByRole('button', { name: /reset/i }));

    await waitFor(() => {
      expect(getSpy).toHaveBeenCalledTimes(2);
    });
  });

  it('converts date range filters into local-day ISO bounds and submits on Search click', async () => {
    vi.spyOn(apiClient, 'getUpcomingEvents').mockResolvedValue(mockEvents);
    const searchSpy = vi.spyOn(apiClient, 'searchEvents').mockResolvedValue([]);

    render(
      <MemoryRouter>
        <EventsPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Neon Horizons Live Tour')).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText('Start date'), {
      target: { value: '2027-01-10' }
    });
    fireEvent.change(screen.getByLabelText('End date'), {
      target: { value: '2027-01-20' }
    });
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));

    await waitFor(() => {
      expect(searchSpy).toHaveBeenCalledWith(
        'mock-jwt-token',
        {
          startDate: new Date('2027-01-10T00:00:00').toISOString(),
          endDate: new Date('2027-01-20T23:59:59.999').toISOString()
        },
        expect.any(AbortSignal)
      );
    });
  });
});
