import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MyBookings } from './MyBookings';
import type { Booking } from '../types';

const booking = (overrides: Partial<Booking> = {}): Booking => ({
  id: 1, userId: 1, eventId: 7,
  event: {
    id: 7, eventCode: 'MUSIC-101', name: 'Indie Music Night', venue: 'City Amphitheatre',
    category: 'Music', dateTime: new Date(Date.now() + 86400000).toISOString(),
    ticketPrice: 499, seatsAvailable: 40,
  },
  tickets: 2, totalPrice: 998,
  bookingDateTime: new Date().toISOString(), status: 'confirmed',
  ...overrides,
});

describe('MyBookings', () => {
  it('lists bookings with a cancel button for cancellable ones', () => {
    const onCancel = vi.fn();
    render(<MyBookings bookings={[booking()]} loading={false} onCancel={onCancel} />);
    expect(screen.getByText(/Indie Music Night/)).toBeInTheDocument();
    expect(screen.getByText(/2 tickets/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /cancel booking/i }));
    expect(onCancel).toHaveBeenCalledWith(expect.objectContaining({ id: 1 }));
  });

  it('shows cancelled bookings without a cancel button', () => {
    render(<MyBookings bookings={[booking({ status: 'cancelled' })]} loading={false} onCancel={vi.fn()} />);
    expect(screen.getByText(/cancelled/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /cancel booking/i })).not.toBeInTheDocument();
  });

  it('shows an empty state when there are no bookings', () => {
    render(<MyBookings bookings={[]} loading={false} onCancel={vi.fn()} />);
    expect(screen.getByText(/no bookings yet/i)).toBeInTheDocument();
  });
});
