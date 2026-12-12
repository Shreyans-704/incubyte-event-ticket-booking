import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { AdminPanel } from './AdminPanel';
import type { EventItem } from '../types';

const event: EventItem = {
  id: 3, eventCode: 'MUSIC-101', name: 'Indie Music Night', venue: 'City Amphitheatre',
  category: 'Music', dateTime: new Date(Date.now() + 86400000).toISOString(),
  ticketPrice: 499, seatsAvailable: 42,
};

const handlers = () => ({
  onCreate: vi.fn(), onUpdate: vi.fn(), onDelete: vi.fn(), onAddSeats: vi.fn(),
});

describe('AdminPanel', () => {
  it('lists events with edit, delete and add-seats actions', () => {
    const h = handlers();
    render(<AdminPanel events={[event]} {...h} />);
    expect(screen.getByText(/Indie Music Night/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /delete/i }));
    expect(h.onDelete).toHaveBeenCalledWith(expect.objectContaining({ id: 3 }));
  });

  it('submits the new-event form with parsed numbers', () => {
    const h = handlers();
    render(<AdminPanel events={[]} {...h} />);
    fireEvent.change(screen.getByLabelText(/event code/i), { target: { value: 'NEW-1' } });
    fireEvent.change(screen.getByLabelText(/event name/i), { target: { value: 'New Gig' } });
    fireEvent.change(screen.getByLabelText(/venue/i), { target: { value: 'Big Hall' } });
    fireEvent.change(screen.getByLabelText(/category/i), { target: { value: 'Music' } });
    fireEvent.change(screen.getByLabelText(/date/i), { target: { value: '2027-01-15T18:00' } });
    fireEvent.change(screen.getByLabelText(/ticket price/i), { target: { value: '750' } });
    fireEvent.change(screen.getByLabelText(/seats/i), { target: { value: '100' } });
    fireEvent.click(screen.getByRole('button', { name: /add event/i }));
    expect(h.onCreate).toHaveBeenCalledWith(expect.objectContaining({
      eventCode: 'NEW-1', name: 'New Gig', ticketPrice: 750, seatsAvailable: 100,
    }));
  });

  it('editing an event fills the form and submits an update', () => {
    const h = handlers();
    render(<AdminPanel events={[event]} {...h} />);
    fireEvent.click(screen.getByRole('button', { name: /^edit$/i }));
    const nameInput = screen.getByLabelText(/event name/i) as HTMLInputElement;
    expect(nameInput.value).toBe('Indie Music Night');
    fireEvent.change(nameInput, { target: { value: 'Renamed Night' } });
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));
    expect(h.onUpdate).toHaveBeenCalledWith(3, expect.objectContaining({ name: 'Renamed Night' }));
  });
});
