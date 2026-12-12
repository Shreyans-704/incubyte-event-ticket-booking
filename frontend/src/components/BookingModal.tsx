import { useState } from 'react';
import type { EventItem } from '../types';
import { formatDateTime, formatPrice } from '../utils';

interface Props {
  event: EventItem;
  busy?: boolean;
  error?: string;
  onClose: () => void;
  onConfirm: (tickets: number) => void;
}

export function BookingModal({ event, busy, error, onClose, onConfirm }: Props) {
  const [tickets, setTickets] = useState(1);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold leading-snug">{event.name}</h2>
            <p className="mt-1 text-sm text-stone-500">{event.venue}</p>
            <p className="text-sm text-stone-500">{formatDateTime(event.dateTime)}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close"
            className="rounded-full px-2 py-1 text-stone-500 hover:bg-stone-100">✕</button>
        </div>

        <div className="mt-6 flex items-center justify-between">
          <span className="text-sm font-medium text-stone-700">
            Tickets <span className="text-stone-400">({event.seatsAvailable} left)</span>
          </span>
          <div className="flex items-center gap-3">
            <button type="button" aria-label="Decrease tickets"
              disabled={tickets <= 1}
              onClick={() => setTickets((t) => Math.max(1, t - 1))}
              className="h-9 w-9 rounded-full border border-stone-300 text-lg font-bold disabled:opacity-40">−</button>
            <span className="w-8 text-center text-lg font-bold" aria-live="polite">{tickets}</span>
            <button type="button" aria-label="Increase tickets"
              disabled={tickets >= event.seatsAvailable}
              onClick={() => setTickets((t) => Math.min(event.seatsAvailable, t + 1))}
              className="h-9 w-9 rounded-full border border-stone-300 text-lg font-bold disabled:opacity-40">+</button>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-stone-100 pt-4">
          <span className="text-sm text-stone-500">
            {formatPrice(event.ticketPrice)} × {tickets}
          </span>
          <span className="text-xl font-extrabold">{formatPrice(event.ticketPrice * tickets)}</span>
        </div>

        {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

        <button type="button" disabled={busy} onClick={() => onConfirm(tickets)}
          className="mt-5 w-full rounded-lg bg-stone-900 py-3 text-sm font-semibold text-white hover:bg-stone-700 disabled:opacity-60">
          {busy ? 'Booking...' : 'Confirm booking'}
        </button>
      </div>
    </div>
  );
}
