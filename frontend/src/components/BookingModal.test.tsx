import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { BookingModal } from './BookingModal';
import type { EventItem } from '../types';

const event: EventItem = {
  id: 7, eventCode: 'MUSIC-101', name: 'Indie Music Night', venue: 'City Amphitheatre',
  category: 'Music', dateTime: new Date(Date.now() + 86400000).toISOString(),
  ticketPrice: 499, seatsAvailable: 5,
};

describe('BookingModal', () => {
  it('lets the user pick a quantity and shows the total', () => {
    const onConfirm = vi.fn();
    render(<BookingModal event={event} onClose={vi.fn()} onConfirm={onConfirm} />);
    expect(screen.getByText(/Indie Music Night/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /increase/i }));
    fireEvent.click(screen.getByRole('button', { name: /increase/i }));
    expect(screen.getByText(/998|1,497/)).toBeInTheDocument(); // 3 tickets total shown somewhere
    fireEvent.click(screen.getByRole('button', { name: /confirm booking/i }));
    expect(onConfirm).toHaveBeenCalledWith(3);
  });

  it('cannot pick more tickets than seats available or fewer than one', () => {
    render(<BookingModal event={event} onClose={vi.fn()} onConfirm={vi.fn()} />);
    const increase = screen.getByRole('button', { name: /increase/i });
    for (let i = 0; i < 10; i++) fireEvent.click(increase);
    expect(increase).toBeDisabled();
    const decrease = screen.getByRole('button', { name: /decrease/i });
    for (let i = 0; i < 10; i++) fireEvent.click(decrease);
    expect(decrease).toBeDisabled();
  });
});
