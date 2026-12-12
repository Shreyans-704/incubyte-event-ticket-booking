import type { EventItem } from '../types';
import { formatDateTime, formatPrice, isBookable } from '../utils';

interface Props {
  event: EventItem;
  onBook: (event: EventItem) => void;
}

export function EventCard({ event, onBook }: Props) {
  const started = new Date(event.dateTime).getTime() <= Date.now();
  const soldOut = event.seatsAvailable === 0;
  const bookable = isBookable(event);
  const lowSeats = !soldOut && event.seatsAvailable <= 10;

  return (
    <article className="flex flex-col rounded-2xl border border-stone-200 bg-white p-5 shadow-sm transition hover:shadow-md">
      <div className="mb-3 flex items-start justify-between gap-3">
        <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-900">
          {event.category}
        </span>
        <span className="text-xs font-medium tracking-wide text-stone-400">{event.eventCode}</span>
      </div>

      <h3 className="text-lg font-bold leading-snug text-stone-900">{event.name}</h3>
      <p className="mt-1 text-sm text-stone-600">{event.venue}</p>
      <p className="mt-1 text-sm text-stone-600">{formatDateTime(event.dateTime)}</p>

      <div className="mt-4 flex items-center gap-2 text-sm">
        <span
          className={`inline-block h-2.5 w-2.5 rounded-full ${
            soldOut || started ? 'bg-red-500' : lowSeats ? 'bg-amber-500' : 'bg-emerald-600'
          }`}
          aria-hidden="true"
        />
        <span className={lowSeats && !started ? 'font-semibold text-amber-700' : 'text-stone-600'}>
          {soldOut ? 'No seats left' : `${event.seatsAvailable} seats left`}
          {lowSeats && !started ? ' - almost gone' : ''}
        </span>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-stone-100 pt-4">
        <div>
          <span className="text-xl font-extrabold text-stone-900">{formatPrice(event.ticketPrice)}</span>
          <span className="text-sm text-stone-500"> / ticket</span>
        </div>
        <button
          type="button"
          disabled={!bookable}
          onClick={() => onBook(event)}
          className="rounded-lg bg-stone-900 px-5 py-2.5 text-sm font-semibold text-white transition enabled:hover:bg-stone-700 disabled:cursor-not-allowed disabled:bg-stone-300 disabled:text-stone-500"
        >
          {started ? 'Event started' : soldOut ? 'Sold out' : 'Book'}
        </button>
      </div>
    </article>
  );
}
