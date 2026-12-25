import React, { useMemo, useState } from 'react';
import { Lock, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { useExperience } from '../context/ExperienceContext';

const DEFAULT_DIGITS = ['26122006', '09122007'];

function formatDateInput(raw) {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

export function PasswordGate({ onUnlock }) {
  const { config } = useExperience();
  const validDigits = useMemo(() => {
    const envRaw = import.meta.env.VITE_ACCESS_PASSWORDS;
    const envList = envRaw ? envRaw.split(',').map((s) => s.trim()).filter(Boolean) : [];
    const list = envList.length > 0 ? envList : config?.identity?.accessPasswords;
    const source = Array.isArray(list) && list.length > 0 ? list : DEFAULT_DIGITS;
    return new Set(source.map((p) => String(p).replace(/\D/g, '')));
  }, [config]);

  const [value, setValue] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const digits = value.replace(/\D/g, '');
    if (validDigits.has(digits)) {
      try {
        sessionStorage.setItem('proposal_unlocked', 'true');
      } catch {
        // ignore storage errors
      }
      setError('');
      onUnlock();
    } else {
      setError('That date does not match our story.');
    }
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black px-6 text-white">
      <form
        onSubmit={handleSubmit}
        className="flex w-full max-w-sm flex-col items-center rounded-2xl border border-white/10 bg-white/[0.03] px-7 py-9 text-center shadow-2xl backdrop-blur-md"
      >
        <div
          className="mb-5 flex h-11 w-11 items-center justify-center rounded-full border border-[#f498b0]/35 bg-[#f498b0]/10"
          style={{ color: '#f498b0' }}
        >
          <Lock className="h-4 w-4" />
        </div>

        <h1
          className="text-3xl italic"
          style={{
            color: '#f498b0',
            fontFamily: "'Cormorant Garamond', Georgia, serif",
            fontWeight: 500,
          }}
        >
          Just for us.
        </h1>
        <p
          className="mt-2 text-xs tracking-wide text-white/60"
          style={{ fontFamily: "'Manrope', sans-serif" }}
        >
          Enter our special date to begin.
        </p>

        <div className="relative mt-6 w-full">
          <input
            type={showPassword ? 'text' : 'password'}
            value={value}
            onChange={(e) => {
              setValue(formatDateInput(e.target.value));
              if (error) setError('');
            }}
            placeholder="DD/MM/YYYY"
            autoFocus
            className="w-full rounded-full border border-white/15 bg-black/70 px-10 py-2.5 text-center text-sm tracking-[0.2em] text-white placeholder:text-white/30 focus:border-[#f498b0] focus:outline-none"
            style={{ fontFamily: "'Manrope', sans-serif" }}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="absolute top-1/2 right-3 -translate-y-1/2 text-white/45 transition-colors hover:text-[#f498b0]"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>

        {error && (
          <p
            className="mt-2.5 text-xs"
            style={{ color: '#f498b0', fontFamily: "'Manrope', sans-serif" }}
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#f498b0]/45 bg-[#f498b0]/15 px-5 py-2.5 text-xs font-medium tracking-[0.18em] uppercase text-[#f498b0] transition-colors hover:bg-[#f498b0]/25"
          style={{ fontFamily: "'Manrope', sans-serif" }}
        >
          Enter
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </form>
    </div>
  );
}
