import { describe, it, expect } from 'vitest';
import { formatPrice, isBookable, canCancel } from './utils';
import type { EventItem, Booking } from './types';

const event = (overrides: Partial<EventItem> = {}): EventItem => ({
  id: 1, eventCode: 'EVT-1', name: 'Gig', venue: 'Hall', category: 'Music',
  dateTime: new Date(Date.now() + 86400000).toISOString(),
  ticketPrice: 499, seatsAvailable: 10, ...overrides,
});

const booking = (overrides: Partial<Booking> = {}): Booking => ({
  id: 1, userId: 1, eventId: 1, event: event(), tickets: 2, totalPrice: 998,
  bookingDateTime: new Date().toISOString(), status: 'confirmed', ...overrides,
});

describe('formatPrice', () => {
  it('formats rupees with Indian digit grouping', () => {
    expect(formatPrice(499)).toContain('499');
    expect(formatPrice(1498.5)).toContain('1,498.50');
  });
});

describe('isBookable', () => {
  it('is true for an upcoming event with seats', () => {
    expect(isBookable(event())).toBe(true);
  });
  it('is false when sold out', () => {
    expect(isBookable(event({ seatsAvailable: 0 }))).toBe(false);
  });
  it('is false once the event has started', () => {
    expect(isBookable(event({ dateTime: new Date(Date.now() - 1000).toISOString() }))).toBe(false);
  });
});

describe('canCancel', () => {
  it('is true for a confirmed booking before the event', () => {
    expect(canCancel(booking())).toBe(true);
  });
  it('is false for an already-cancelled booking', () => {
    expect(canCancel(booking({ status: 'cancelled' }))).toBe(false);
  });
  it('is false once the event has started', () => {
    expect(canCancel(booking({ event: event({ dateTime: new Date(Date.now() - 1000).toISOString() }) }))).toBe(false);
  });
});
