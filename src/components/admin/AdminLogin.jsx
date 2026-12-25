import React, { useState } from 'react';
import { signInWithCustomToken } from 'firebase/auth';
import { Eye, EyeOff } from 'lucide-react';
import { auth, isFirebaseConfigured } from '../../firebase/firebaseApp';

export function AdminLogin({ onAuthenticated }) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!password.trim() || loading) return;
    setLoading(true);
    setError('');

    try {
      const endpoint = import.meta.env.VITE_ADMIN_AUTH_URL;
      if (!endpoint) {
        const envPassword = import.meta.env.VITE_ADMIN_PASSWORD;
        if (envPassword && password.trim() === String(envPassword).trim()) {
          try {
            sessionStorage.setItem('love_admin_unlocked', 'true');
          } catch {
            // ignore storage errors
          }
          onAuthenticated();
          return;
        }
        setError('Incorrect password.');
        setLoading(false);
        return;
      }

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Authentication failed.');
        setLoading(false);
        return;
      }

      if (isFirebaseConfigured && auth && data.token) {
        await signInWithCustomToken(auth, data.token);
        onAuthenticated();
      } else {
        setError('Firebase Auth is not initialized.');
      }
    } catch {
      setError('Unable to reach authentication service.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-black px-6 text-white">
      <form
        onSubmit={handleSubmit}
        className="flex w-full max-w-xs flex-col items-center border border-white/10 bg-black px-7 py-9 text-center"
      >
        <img
          src="/favicon.png"
          alt="Rose"
          className="mb-5 h-10 w-10 object-contain"
        />

        <div className="relative w-full">
          <input
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (error) setError('');
            }}
            placeholder="Password"
            autoFocus
            className="w-full border border-white/15 bg-black px-9 py-2.5 text-center text-sm tracking-[0.2em] text-white placeholder:text-white/30 focus:border-[#f498b0] focus:outline-none"
            style={{ fontFamily: "'Manrope', sans-serif" }}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer border-0 bg-transparent p-1 text-white/45 transition-colors hover:text-[#f498b0]"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>

        {error && (
          <p
            className="mt-3 text-xs leading-relaxed text-[#f498b0]"
            style={{ fontFamily: "'Manrope', sans-serif" }}
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="mt-5 w-full cursor-pointer border border-[#f498b0]/50 bg-transparent px-4 py-2.5 text-xs font-medium tracking-[0.18em] uppercase text-[#f498b0] transition-colors hover:bg-[#f498b0]/10 disabled:opacity-40"
          style={{ fontFamily: "'Manrope', sans-serif" }}
        >
          {loading ? 'Verifying...' : 'Enter'}
        </button>
      </form>
    </div>
  );
}
