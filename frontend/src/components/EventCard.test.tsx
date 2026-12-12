import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { EventCard } from './EventCard';
import type { EventItem } from '../types';

const event = (overrides: Partial<EventItem> = {}): EventItem => ({
  id: 1, eventCode: 'MUSIC-101', name: 'Indie Music Night', venue: 'City Amphitheatre',
  category: 'Music', dateTime: new Date(Date.now() + 86400000).toISOString(),
  ticketPrice: 499, seatsAvailable: 42, ...overrides,
});

describe('EventCard', () => {
  it('shows event details and an enabled Book button', () => {
    const onBook = vi.fn();
    render(<EventCard event={event()} onBook={onBook} />);
    expect(screen.getByText('Indie Music Night')).toBeInTheDocument();
    expect(screen.getByText(/City Amphitheatre/)).toBeInTheDocument();
    expect(screen.getByText(/42 seats left/)).toBeInTheDocument();
    const button = screen.getByRole('button', { name: /book/i });
    expect(button).toBeEnabled();
    fireEvent.click(button);
    expect(onBook).toHaveBeenCalledWith(expect.objectContaining({ id: 1 }));
  });

  it('disables booking and says Sold out when no seats remain', () => {
    render(<EventCard event={event({ seatsAvailable: 0 })} onBook={vi.fn()} />);
    expect(screen.getByRole('button', { name: /sold out/i })).toBeDisabled();
  });

  it('disables booking once the event has started', () => {
    render(<EventCard event={event({ dateTime: new Date(Date.now() - 3600000).toISOString() })} onBook={vi.fn()} />);
    expect(screen.getByRole('button', { name: /started/i })).toBeDisabled();
  });
});
