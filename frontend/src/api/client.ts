import type { AuthResponse, Booking, EventItem } from '../types';
import type { SearchFilters } from '../components/SearchBar';
import type { EventInput } from '../components/AdminPanel';

const TOKEN_KEY = 'ticket-booking-token';
const USER_KEY = 'ticket-booking-user';

export const session = {
  get token() { return localStorage.getItem(TOKEN_KEY); },
  get user() {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  },
  save(auth: AuthResponse) {
    localStorage.setItem(TOKEN_KEY, auth.token);
    localStorage.setItem(USER_KEY, JSON.stringify(auth.user));
  },
  clear() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  },
};

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (session.token) headers.Authorization = `Bearer ${session.token}`;
  const res = await fetch(path, { ...options, headers });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(body.error || `Request failed (${res.status})`);
  }
  return body as T;
}

export const api = {
  register: (name: string, email: string, password: string) =>
    request<AuthResponse>('/api/auth/register', {
      method: 'POST', body: JSON.stringify({ name, email, password }),
    }),
  login: (email: string, password: string) =>
    request<AuthResponse>('/api/auth/login', {
      method: 'POST', body: JSON.stringify({ email, password }),
    }),
  getEvents: () => request<EventItem[]>('/api/events'),
  searchEvents: (filters: SearchFilters) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(filters)) {
      if (value.trim()) params.set(key, value.trim());
    }
    return request<EventItem[]>(`/api/events/search?${params.toString()}`);
  },
  bookEvent: (eventId: number, tickets: number) =>
    request<Booking>(`/api/events/${eventId}/book`, {
      method: 'POST', body: JSON.stringify({ tickets }),
    }),
  myBookings: () => request<Booking[]>('/api/bookings/me'),
  cancelBooking: (bookingId: number) =>
    request<Booking>(`/api/bookings/${bookingId}/cancel`, { method: 'POST' }),
  createEvent: (input: EventInput) =>
    request<EventItem>('/api/events', { method: 'POST', body: JSON.stringify(input) }),
  updateEvent: (id: number, input: EventInput) =>
    request<EventItem>(`/api/events/${id}`, { method: 'PUT', body: JSON.stringify(input) }),
  deleteEvent: (id: number) =>
    request<{ message: string }>(`/api/events/${id}`, { method: 'DELETE' }),
  addSeats: (id: number, seats: number) =>
    request<EventItem>(`/api/events/${id}/add-seats`, {
      method: 'POST', body: JSON.stringify({ seats }),
    }),
};
