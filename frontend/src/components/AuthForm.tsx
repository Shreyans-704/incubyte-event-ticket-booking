import { useState } from 'react';
import { api, session } from '../api/client';
import type { User } from '../types';

interface Props {
  onAuthed: (user: User) => void;
  onClose: () => void;
}

export function AuthForm({ onAuthed, onClose }: Props) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const auth = mode === 'register'
        ? await api.register(name, email, password)
        : await api.login(email, password);
      session.save(auth);
      onAuthed(auth.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setBusy(false);
    }
  }

  const inputClass =
    'w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm outline-none focus:border-stone-900 focus:ring-2 focus:ring-stone-200';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-1 flex items-center justify-between">
          <h2 className="text-xl font-bold">{mode === 'login' ? 'Welcome back' : 'Create account'}</h2>
          <button type="button" onClick={onClose} aria-label="Close"
            className="rounded-full px-2 py-1 text-stone-500 hover:bg-stone-100">✕</button>
        </div>
        <p className="mb-5 text-sm text-stone-500">
          {mode === 'login' ? 'Log in to book tickets and see your bookings.' : 'Register to start booking tickets.'}
        </p>

        <form onSubmit={submit} className="space-y-3">
          {mode === 'register' && (
            <input className={inputClass} placeholder="Full name" value={name}
              onChange={(e) => setName(e.target.value)} required />
          )}
          <input className={inputClass} type="email" placeholder="Email" value={email}
            onChange={(e) => setEmail(e.target.value)} required />
          <input className={inputClass} type="password" placeholder="Password (min 8 characters)"
            value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          <button type="submit" disabled={busy}
            className="w-full rounded-lg bg-stone-900 py-2.5 text-sm font-semibold text-white hover:bg-stone-700 disabled:opacity-60">
            {busy ? 'Please wait...' : mode === 'login' ? 'Log in' : 'Register'}
          </button>
        </form>

        <p className="mt-4 text-center text-sm text-stone-500">
          {mode === 'login' ? 'New here?' : 'Already have an account?'}{' '}
          <button type="button" className="font-semibold text-stone-900 underline"
            onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>
            {mode === 'login' ? 'Register' : 'Log in'}
          </button>
        </p>
        <p className="mt-3 rounded-lg bg-stone-50 px-3 py-2 text-center text-xs text-stone-500">
          Demo accounts: admin@demo.com / admin123 · user@demo.com / user1234
        </p>
      </div>
    </div>
  );
}
