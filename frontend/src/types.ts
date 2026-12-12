export interface User {
  id: number;
  name: string;
  email: string;
  role: 'user' | 'admin';
}

export interface EventItem {
  id: number;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export interface Booking {
  id: number;
  userId: number;
  eventId: number;
  event: EventItem | null;
  tickets: number;
  totalPrice: number;
  bookingDateTime: string;
  status: 'confirmed' | 'cancelled';
}

export interface AuthResponse {
  token: string;
  user: User;
}
