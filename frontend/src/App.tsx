import { useCallback, useEffect, useState } from 'react';
import { api, session } from './api/client';
import { AuthForm } from './components/AuthForm';
import { EventCard } from './components/EventCard';
import { BookingModal } from './components/BookingModal';
import { MyBookings } from './components/MyBookings';
import { SearchBar, SearchFilters } from './components/SearchBar';
import { AdminPanel, EventInput } from './components/AdminPanel';
import type { Booking, EventItem, User } from './types';

type View = 'events' | 'bookings' | 'admin';

export default function App() {
  const [user, setUser] = useState<User | null>(() => session.user);
  const [view, setView] = useState<View>('events');
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showAuth, setShowAuth] = useState(false);
  const [notice, setNotice] = useState('');
  const [searching, setSearching] = useState(false);
  const [bookingEvent, setBookingEvent] = useState<EventItem | null>(null);
  const [bookingBusy, setBookingBusy] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setEvents(await api.getEvents());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load events');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadEvents(); }, [loadEvents]);

  function handleBook(event: EventItem) {
    if (!user) {
      setNotice(`Log in to book tickets for ${event.name}.`);
      setShowAuth(true);
      return;
    }
    setBookingError('');
    setBookingEvent(event);
  }

  async function confirmBooking(tickets: number) {
    if (!bookingEvent) return;
    setBookingBusy(true);
    setBookingError('');
    try {
      const booking = await api.bookEvent(bookingEvent.id, tickets);
      setBookingEvent(null);
      setNotice(`Booked ${booking.tickets} ticket(s) for ${bookingEvent.name}. See My Bookings for details.`);
      await loadEvents();
    } catch (err) {
      setBookingError(err instanceof Error ? err.message : 'Booking failed');
    } finally {
      setBookingBusy(false);
    }
  }

  async function handleSearch(filters: SearchFilters) {
    setLoading(true);
    setError('');
    try {
      setEvents(await api.searchEvents(filters));
      setSearching(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed');
    } finally {
      setLoading(false);
    }
  }

  const loadBookings = useCallback(async () => {
    setBookingsLoading(true);
    try {
      setBookings(await api.myBookings());
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Could not load bookings');
    } finally {
      setBookingsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (view === 'bookings' && user) loadBookings();
  }, [view, user, loadBookings]);

  async function handleCancel(booking: Booking) {
    try {
      await api.cancelBooking(booking.id);
      setNotice('Booking cancelled. The seats have been released.');
      await loadBookings();
      await loadEvents();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Cancellation failed');
    }
  }

  async function adminAction(action: () => Promise<unknown>, success: string) {
    try {
      await action();
      setNotice(success);
      setSearching(false);
      await loadEvents();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Something went wrong');
    }
  }

  function logout() {
    session.clear();
    setUser(null);
    setView('events');
  }

  const navButton = (target: View, label: string) => (
    <button
      type="button"
      onClick={() => setView(target)}
      className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
        view === target ? 'bg-white text-stone-900' : 'text-stone-300 hover:text-white'
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="min-h-screen">
      <header className="bg-stone-900 text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <div>
            <h1 className="text-xl font-extrabold tracking-tight">Event Ticket Booking</h1>
            <p className="text-sm text-stone-400">Find an event, grab your seats.</p>
          </div>
          <nav className="flex flex-wrap items-center gap-2">
            {navButton('events', 'Events')}
            {user && navButton('bookings', 'My Bookings')}
            {user?.role === 'admin' && navButton('admin', 'Admin')}
            {user ? (
              <>
                <span className="hidden text-sm text-stone-300 sm:inline">
                  {user.name}{user.role === 'admin' ? ' (admin)' : ''}
                </span>
                <button type="button" onClick={logout}
                  className="rounded-lg border border-stone-600 px-3 py-1.5 text-sm font-medium hover:bg-stone-800">
                  Log out
                </button>
              </>
            ) : (
              <button type="button" onClick={() => setShowAuth(true)}
                className="rounded-lg bg-amber-500 px-4 py-1.5 text-sm font-semibold text-stone-900 hover:bg-amber-400">
                Log in
              </button>
            )}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        {notice && (
          <p className="mb-5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            {notice}
          </p>
        )}

        {view === 'events' && (
          <>
            <h2 className="mb-1 text-2xl font-bold">{searching ? 'Search results' : 'Upcoming events'}</h2>
            <p className="mb-6 text-sm text-stone-500">Soonest first. Sold-out events stay visible so you can see what you missed.</p>
            <SearchBar onSearch={handleSearch} onClear={() => { setSearching(false); loadEvents(); }} />
            {loading && <p className="text-stone-500">Loading events...</p>}
            {error && (
              <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}. Is the backend running on port 4000?
                <button type="button" onClick={loadEvents} className="ml-3 font-semibold underline">Retry</button>
              </div>
            )}
            {!loading && !error && events.length === 0 && (
              <p className="rounded-lg bg-white px-4 py-8 text-center text-stone-500">
                {searching ? 'No events match your search. Try widening the filters.' : 'No upcoming events right now. Check back soon.'}
              </p>
            )}
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {events.map((event) => (
                <EventCard key={event.id} event={event} onBook={handleBook} />
              ))}
            </div>
          </>
        )}

        {view === 'bookings' && (
          <>
            <h2 className="mb-1 text-2xl font-bold">My bookings</h2>
            <p className="mb-6 text-sm text-stone-500">Cancel any confirmed booking before the event starts and the seats go back on sale.</p>
            <MyBookings bookings={bookings} loading={bookingsLoading} onCancel={handleCancel} />
          </>
        )}

        {view === 'admin' && user?.role === 'admin' && (
          <>
            <h2 className="mb-1 text-2xl font-bold">Admin</h2>
            <p className="mb-6 text-sm text-stone-500">Add, edit and delete events, and top up seats when a venue releases more.</p>
            <AdminPanel
              events={events}
              onCreate={(input: EventInput) => adminAction(() => api.createEvent(input), `Event "${input.name}" created.`)}
              onUpdate={(id, input) => adminAction(() => api.updateEvent(id, input), `Event "${input.name}" updated.`)}
              onDelete={(event) => {
                if (window.confirm(`Delete "${event.name}"? This cannot be undone.`)) {
                  adminAction(() => api.deleteEvent(event.id), `Event "${event.name}" deleted.`);
                }
              }}
              onAddSeats={(id, seats) => adminAction(() => api.addSeats(id, seats), `Added ${seats} seat(s).`)}
            />
          </>
        )}
      </main>

      {bookingEvent && (
        <BookingModal
          event={bookingEvent}
          busy={bookingBusy}
          error={bookingError}
          onClose={() => setBookingEvent(null)}
          onConfirm={confirmBooking}
        />
      )}

      {showAuth && (
        <AuthForm
          onClose={() => setShowAuth(false)}
          onAuthed={(u) => { setUser(u); setShowAuth(false); setNotice(`Welcome, ${u.name}.`); }}
        />
      )}
    </div>
  );
}
