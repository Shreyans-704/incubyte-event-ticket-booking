import type { Booking, EventItem } from './types';

export function formatPrice(rupees: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: Number.isInteger(rupees) ? 0 : 2,
  }).format(rupees);
}

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
    hour: 'numeric', minute: '2-digit',
  }).format(new Date(iso));
}

/** Mirrors the backend booking rules so the UI can disable the button.
 *  The backend still re-checks everything - the UI is never trusted. */
export function isBookable(event: EventItem, now = new Date()): boolean {
  return event.seatsAvailable > 0 && new Date(event.dateTime).getTime() > now.getTime();
}

export function canCancel(booking: Booking, now = new Date()): boolean {
  if (booking.status !== 'confirmed') return false;
  if (!booking.event) return false;
  return new Date(booking.event.dateTime).getTime() > now.getTime();
}
