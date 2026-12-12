import { useCallback, useEffect, useState } from 'react';
import { api, session } from './api/client';
import { AuthForm } from './components/AuthForm';
import { EventCard } from './components/EventCard';
import type { EventItem, User } from './types';

type View = 'events' | 'bookings' | 'admin';

export default function App() {
  const [user, setUser] = useState<User | null>(() => session.user);
  const [view, setView] = useState<View>('events');
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showAuth, setShowAuth] = useState(false);
  const [notice, setNotice] = useState('');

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
    setNotice(`Booking for ${event.name} - choose your tickets next.`);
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
            <h2 className="mb-1 text-2xl font-bold">Upcoming events</h2>
            <p className="mb-6 text-sm text-stone-500">Soonest first. Sold-out events stay visible so you can see what you missed.</p>
            {loading && <p className="text-stone-500">Loading events...</p>}
            {error && (
              <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}. Is the backend running on port 4000?
                <button type="button" onClick={loadEvents} className="ml-3 font-semibold underline">Retry</button>
              </div>
            )}
            {!loading && !error && events.length === 0 && (
              <p className="rounded-lg bg-white px-4 py-8 text-center text-stone-500">
                No upcoming events right now. Check back soon.
              </p>
            )}
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {events.map((event) => (
                <EventCard key={event.id} event={event} onBook={handleBook} />
              ))}
            </div>
          </>
        )}

        {view !== 'events' && (
          <p className="text-stone-500">This section is being built next.</p>
        )}
      </main>

      {showAuth && (
        <AuthForm
          onClose={() => setShowAuth(false)}
          onAuthed={(u) => { setUser(u); setShowAuth(false); setNotice(`Welcome, ${u.name}.`); }}
        />
      )}
    </div>
  );
}
