import React, { useEffect, useState } from 'react';
import { FUTURE_LETTER_CONFIG, TWO_LIVES_CONFIG } from '../../config/memoriesConfig';

function pad2(n) {
  return String(Math.max(0, n)).padStart(2, '0');
}

function splitDuration(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  return {
    days: Math.floor(totalSec / 86400),
    hours: Math.floor((totalSec % 86400) / 3600),
    minutes: Math.floor((totalSec % 3600) / 60),
    seconds: totalSec % 60,
  };
}

function formatReadableDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

export function FutureLetter({ theme, onBack }) {
  const firstInitial = (TWO_LIVES_CONFIG.firstInitial || TWO_LIVES_CONFIG.firstName?.[0] || 'A').toUpperCase();
  const secondInitial = (TWO_LIVES_CONFIG.secondInitial || TWO_LIVES_CONFIG.secondName?.[0] || 'M').toUpperCase();

  const [now, setNow] = useState(() => new Date());
  const [opened, setOpened] = useState(false);

  useEffect(() => {
    const tick = () => setNow(new Date());
    const timer = setInterval(tick, 1000);
    const onVis = () => {
      if (document.visibilityState === 'visible') tick();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  const openTime = new Date(FUTURE_LETTER_CONFIG.openDate).getTime();
  const remainingMs = Number.isNaN(openTime) ? 0 : Math.max(0, openTime - now.getTime());
  const isUnlocked = remainingMs === 0;
  const countdown = splitDuration(remainingMs);

  return (
    <main className="max-w-3xl mx-auto px-5 sm:px-8 py-12 sm:py-16">
      <button
        type="button"
        onClick={onBack}
        className="bg-transparent border-0 p-0 mb-8 text-sm cursor-pointer opacity-60 hover:opacity-100 transition-opacity"
        style={{ color: theme.brown }}
      >
        ← Back to Our Little World
      </button>

      <header className="text-center mb-12">
        <h1
          className="text-4xl sm:text-5xl font-normal m-0 mb-3"
          style={{ fontFamily: "'Instrument Serif', Georgia, serif", color: theme.burgundy }}
        >
          {FUTURE_LETTER_CONFIG.heading}
        </h1>
        <p className="text-base m-0 opacity-75">{FUTURE_LETTER_CONFIG.subtitle}</p>
      </header>

      {/* Ceremonial Sealed Envelope */}
      {(!isUnlocked || !opened) && (
        <section className="flex flex-col items-center">
          <div
            className="relative w-full max-w-md border px-8 pt-16 pb-12 text-center"
            style={{
              backgroundColor: theme.ivory,
              borderColor: 'rgba(194, 155, 117, 0.55)',
              boxShadow: '0 14px 36px rgba(56, 36, 38, 0.06)',
            }}
          >
            {/* Subtle envelope flap line */}
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-20 pointer-events-none"
              style={{
                borderBottom: '1px solid rgba(194, 155, 117, 0.40)',
                background: 'linear-gradient(180deg, rgba(235, 209, 213, 0.28) 0%, transparent 100%)',
                clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
              }}
            />

            {/* Burgundy Wax Seal */}
            <div
              className="relative z-10 w-16 h-16 mx-auto mb-6 rounded-full flex items-center justify-center border"
              style={{
                backgroundColor: theme.burgundy,
                borderColor: 'rgba(250, 245, 237, 0.35)',
                color: theme.ivory,
                fontFamily: "'Instrument Serif', Georgia, serif",
                letterSpacing: '0.06em',
                fontSize: '0.95rem',
                boxShadow: '0 6px 18px rgba(121, 38, 60, 0.28)',
              }}
            >
              {firstInitial}&amp;{secondInitial}
            </div>

            <p className="text-xs uppercase tracking-[0.2em] m-0 mb-2 opacity-60" style={{ color: theme.gold }}>
              {isUnlocked ? 'Ready to open' : `Sealed until ${formatReadableDate(FUTURE_LETTER_CONFIG.openDate)}`}
            </p>
            <p className="text-xs m-0 mb-8 opacity-55">
              Written &amp; sealed on {formatReadableDate(FUTURE_LETTER_CONFIG.sealedDate)}
            </p>

            {!isUnlocked ? (
              <div className="grid grid-cols-4 gap-3 border-t pt-6" style={{ borderColor: 'rgba(194, 155, 117, 0.28)' }}>
                {[
                  { label: 'Days', value: countdown.days },
                  { label: 'Hours', value: pad2(countdown.hours) },
                  { label: 'Minutes', value: pad2(countdown.minutes) },
                  { label: 'Seconds', value: pad2(countdown.seconds) },
                ].map((u) => (
                  <div key={u.label} className="flex flex-col items-center">
                    <span
                      className="text-2xl sm:text-3xl font-normal leading-none tabular-nums"
                      style={{ fontFamily: "'Instrument Serif', Georgia, serif", color: theme.burgundy }}
                    >
                      {u.value}
                    </span>
                    <span className="text-[10px] uppercase tracking-[0.18em] mt-1.5 opacity-55">
                      {u.label}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setOpened(true)}
                className="bg-transparent border px-6 py-2.5 text-xs uppercase tracking-[0.18em] cursor-pointer hover:opacity-80 transition-opacity"
                style={{ borderColor: theme.burgundy, color: theme.burgundy }}
              >
                Break the seal &amp; read
              </button>
            )}
          </div>

          {FUTURE_LETTER_CONFIG.isDevelopmentDemo && (
            <p className="text-xs text-center max-w-md mt-8 opacity-55 leading-relaxed">
              Development note: this countdown uses your device clock only. True server-side
              time-lock protection (where private letter text is never sent before the opening
              date) will be enforced once the authenticated backend is connected.
            </p>
          )}
        </section>
      )}

      {/* Unlocked Letter */}
      {isUnlocked && opened && (
        <article
          className="max-w-xl mx-auto border px-7 sm:px-12 py-10 sm:py-14"
          style={{
            backgroundColor: theme.ivory,
            borderColor: 'rgba(194, 155, 117, 0.45)',
            boxShadow: '0 14px 36px rgba(56, 36, 38, 0.06)',
          }}
        >
          <p className="text-xs uppercase tracking-[0.2em] m-0 mb-8 opacity-55" style={{ color: theme.gold }}>
            Opened on {formatReadableDate(now.toISOString())}
          </p>
          <p
            className="text-3xl m-0 mb-6"
            style={{ fontFamily: "'Caveat', cursive", color: theme.burgundy }}
          >
            {FUTURE_LETTER_CONFIG.letterSalutation}
          </p>
          <div className="space-y-5 text-base leading-relaxed opacity-85">
            {FUTURE_LETTER_CONFIG.letterBody.map((para, idx) => (
              <p key={idx} className="m-0">
                {para}
              </p>
            ))}
          </div>
          <p
            className="text-2xl mt-10 m-0"
            style={{ fontFamily: "'Caveat', cursive", color: theme.burgundy }}
          >
            {FUTURE_LETTER_CONFIG.letterSignature}
          </p>
        </article>
      )}
    </main>
  );
}
