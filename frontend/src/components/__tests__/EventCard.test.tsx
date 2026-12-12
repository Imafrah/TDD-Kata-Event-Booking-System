import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { EventCard } from '../EventCard';
import { EventItem } from '../../types/api';

const baseEvent: EventItem = {
  id: 'evt-1',
  eventCode: 'CONC-01',
  name: 'Neon Symphony',
  venue: 'Grand Arena',
  category: 'concert',
  dateTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
  ticketPrice: 75,
  seatsAvailable: 25,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString()
};

describe('EventCard', () => {
  it('enables Book button for upcoming events with available seats', () => {
    const onBook = vi.fn();
    render(<EventCard event={baseEvent} onBookClick={onBook} />);

    const btn = screen.getByRole('button', { name: /book/i });
    expect(btn).toBeEnabled();
    fireEvent.click(btn);
    expect(onBook).toHaveBeenCalledWith(baseEvent);
  });

  it('disables Book button when event is sold out', () => {
    render(<EventCard event={{ ...baseEvent, seatsAvailable: 0 }} onBookClick={vi.fn()} />);

    const btn = screen.getByRole('button', { name: /sold out/i });
    expect(btn).toBeDisabled();
  });

  it('disables Book button when event has already started', () => {
    const pastIso = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    render(<EventCard event={{ ...baseEvent, dateTime: pastIso }} onBookClick={vi.fn()} />);

    const btn = screen.getByRole('button', { name: /event started/i });
    expect(btn).toBeDisabled();
  });
});
