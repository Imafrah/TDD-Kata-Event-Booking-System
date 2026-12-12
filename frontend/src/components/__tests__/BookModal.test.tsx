import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BookModal } from '../BookModal';
import { EventItem } from '../../types/api';

const sampleEvent: EventItem = {
  id: 'evt-1',
  eventCode: 'CONF-2027',
  name: 'TypeScript Conf',
  venue: 'Expo Center',
  category: 'conference',
  dateTime: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
  ticketPrice: 50,
  seatsAvailable: 5,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString()
};

describe('BookModal', () => {
  it('updates total price when ticket count changes and submits booking', async () => {
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    const onClose = vi.fn();
    render(<BookModal event={sampleEvent} onClose={onClose} onConfirm={onConfirm} />);

    expect(screen.getAllByText('$50.00')).toHaveLength(2);

    fireEvent.click(screen.getByLabelText('Increase tickets'));
    fireEvent.click(screen.getByLabelText('Increase tickets'));

    expect(screen.getByText('$150.00')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /confirm booking/i }));

    await waitFor(() => {
      expect(onConfirm).toHaveBeenCalledWith('evt-1', 3);
      expect(onClose).toHaveBeenCalled();
    });
  });
});
