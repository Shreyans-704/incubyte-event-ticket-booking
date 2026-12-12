import type { Booking } from '../types';
import { canCancel, formatDateTime, formatPrice } from '../utils';

interface Props {
  bookings: Booking[];
  loading: boolean;
  onCancel: (booking: Booking) => void;
}

export function MyBookings({ bookings, loading, onCancel }: Props) {
  if (loading) return <p className="text-stone-500">Loading your bookings...</p>;
  if (bookings.length === 0) {
    return (
      <p className="rounded-lg bg-white px-4 py-8 text-center text-stone-500">
        No bookings yet. Head to Events and grab some seats.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {bookings.map((booking) => (
        <article key={booking.id}
          className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-stone-900">{booking.event?.name ?? 'Event'}</h3>
              <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                booking.status === 'confirmed'
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-red-100 text-red-700'
              }`}>
                {booking.status === 'confirmed' ? 'Confirmed' : 'Cancelled'}
              </span>
            </div>
            <p className="mt-1 text-sm text-stone-600">
              {booking.event ? `${booking.event.venue} · ${formatDateTime(booking.event.dateTime)}` : ''}
            </p>
            <p className="mt-1 text-sm text-stone-500">
              {booking.tickets} ticket{booking.tickets === 1 ? '' : 's'} · {formatPrice(booking.totalPrice)} ·
              booked {formatDateTime(booking.bookingDateTime)}
            </p>
          </div>
          {canCancel(booking) && (
            <button type="button" onClick={() => onCancel(booking)}
              className="rounded-lg border border-red-300 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50">
              Cancel booking
            </button>
          )}
        </article>
      ))}
    </div>
  );
}
