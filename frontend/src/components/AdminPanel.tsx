import { useState } from 'react';
import type { EventItem } from '../types';
import { formatDateTime, formatPrice } from '../utils';

export interface EventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

interface Props {
  events: EventItem[];
  onCreate: (input: EventInput) => void;
  onUpdate: (id: number, input: EventInput) => void;
  onDelete: (event: EventItem) => void;
  onAddSeats: (id: number, seats: number) => void;
}

const emptyForm = {
  eventCode: '', name: '', venue: '', category: '',
  dateTime: '', ticketPrice: '', seatsAvailable: '',
};

/** Converts an ISO timestamp to the value a datetime-local input expects. */
function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function AdminPanel({ events, onCreate, onUpdate, onDelete, onAddSeats }: Props) {
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [seatInputs, setSeatInputs] = useState<Record<number, string>>({});

  const set = (key: keyof typeof emptyForm) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  function startEdit(event: EventItem) {
    setEditingId(event.id);
    setForm({
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      category: event.category,
      dateTime: toLocalInput(event.dateTime),
      ticketPrice: String(event.ticketPrice),
      seatsAvailable: String(event.seatsAvailable),
    });
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const input: EventInput = {
      eventCode: form.eventCode.trim(),
      name: form.name.trim(),
      venue: form.venue.trim(),
      category: form.category.trim(),
      dateTime: new Date(form.dateTime).toISOString(),
      ticketPrice: Number(form.ticketPrice),
      seatsAvailable: Number(form.seatsAvailable),
    };
    if (editingId !== null) onUpdate(editingId, input);
    else onCreate(input);
    setForm(emptyForm);
    setEditingId(null);
  }

  const inputClass =
    'w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-stone-900 focus:ring-2 focus:ring-stone-200';
  const labelClass = 'mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-500';

  const fields: Array<[keyof typeof emptyForm, string, string, string]> = [
    ['eventCode', 'Event code', 'text', 'e.g. MUSIC-101'],
    ['name', 'Event name', 'text', 'e.g. Indie Music Night'],
    ['venue', 'Venue', 'text', 'e.g. City Amphitheatre'],
    ['category', 'Category', 'text', 'e.g. Music'],
    ['dateTime', 'Date & time', 'datetime-local', ''],
    ['ticketPrice', 'Ticket price (₹)', 'number', '499'],
    ['seatsAvailable', 'Seats available', 'number', '100'],
  ];

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
        <h3 className="mb-4 text-lg font-bold">{editingId !== null ? 'Edit event' : 'Add a new event'}</h3>
        <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {fields.map(([key, label, type, placeholder]) => (
            <div key={key}>
              <label className={labelClass} htmlFor={`admin-${key}`}>{label}</label>
              <input
                id={`admin-${key}`}
                className={inputClass}
                type={type}
                placeholder={placeholder}
                min={type === 'number' ? 0 : undefined}
                step={key === 'ticketPrice' ? '0.01' : undefined}
                value={form[key]}
                onChange={set(key)}
                required
              />
            </div>
          ))}
          <div className="flex items-end gap-2">
            <button type="submit"
              className="rounded-lg bg-stone-900 px-5 py-2 text-sm font-semibold text-white hover:bg-stone-700">
              {editingId !== null ? 'Save changes' : 'Add event'}
            </button>
            {editingId !== null && (
              <button type="button"
                onClick={() => { setEditingId(null); setForm(emptyForm); }}
                className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium hover:bg-stone-50">
                Cancel edit
              </button>
            )}
          </div>
        </form>
      </section>

      <section>
        <h3 className="mb-3 text-lg font-bold">Manage events</h3>
        {events.length === 0 && <p className="text-stone-500">No upcoming events to manage yet.</p>}
        <div className="space-y-3">
          {events.map((event) => (
            <article key={event.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
              <div className="min-w-56">
                <p className="font-bold text-stone-900">
                  {event.name} <span className="text-xs font-medium text-stone-400">{event.eventCode}</span>
                </p>
                <p className="text-sm text-stone-600">
                  {event.venue} · {formatDateTime(event.dateTime)}
                </p>
                <p className="text-sm text-stone-500">
                  {formatPrice(event.ticketPrice)} · {event.seatsAvailable} seats left
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="number" min="1" placeholder="Seats"
                  aria-label={`Seats to add to ${event.name}`}
                  className="w-24 rounded-lg border border-stone-300 px-2 py-1.5 text-sm"
                  value={seatInputs[event.id] ?? ''}
                  onChange={(e) => setSeatInputs((s) => ({ ...s, [event.id]: e.target.value }))}
                />
                <button type="button"
                  onClick={() => {
                    const seats = Number(seatInputs[event.id]);
                    if (Number.isInteger(seats) && seats >= 1) {
                      onAddSeats(event.id, seats);
                      setSeatInputs((s) => ({ ...s, [event.id]: '' }));
                    }
                  }}
                  className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm font-medium hover:bg-stone-50">
                  Add seats
                </button>
                <button type="button" onClick={() => startEdit(event)}
                  className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm font-medium hover:bg-stone-50">
                  Edit
                </button>
                <button type="button" onClick={() => onDelete(event)}
                  className="rounded-lg border border-red-300 px-3 py-1.5 text-sm font-semibold text-red-700 hover:bg-red-50">
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
