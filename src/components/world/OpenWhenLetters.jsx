import React, { useState, useEffect, useMemo } from 'react';
import { OPEN_WHEN_CONFIG } from '../../config/memoriesConfig';
import { loadFeatureProgress, saveFeatureProgress } from '../../utils/worldProgressStorage';

export function OpenWhenLetters({
  experienceId,
  theme,
  config = OPEN_WHEN_CONFIG,
  onBack,
}) {
  const [openedIds, setOpenedIds] = useState(() => {
    const saved = loadFeatureProgress(experienceId, 'open-when');
    return saved.ids;
  });
  const [activeId, setActiveId] = useState(null);
  const [letterVisible, setLetterVisible] = useState(false);

  const reducedMotion = useMemo(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  useEffect(() => {
    saveFeatureProgress(experienceId, 'open-when', { ids: openedIds, cycle: 1 });
  }, [experienceId, openedIds]);

  const letters = config.letters || [];
  const activeLetter = letters.find((l) => l.id === activeId) || null;

  const handleOpen = (id) => {
    setActiveId(id);
    setOpenedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    if (reducedMotion) {
      setLetterVisible(true);
    } else {
      setLetterVisible(false);
      setTimeout(() => setLetterVisible(true), 240);
    }
  };

  const handleClose = () => {
    if (reducedMotion) {
      setLetterVisible(false);
      setActiveId(null);
      return;
    }
    setLetterVisible(false);
    setTimeout(() => setActiveId(null), 320);
  };

  return (
    <section className="max-w-5xl mx-auto px-5 sm:px-8 py-12 sm:py-16">
      <button
        type="button"
        onClick={onBack}
        className="bg-transparent border-0 p-0 mb-8 text-sm cursor-pointer opacity-60 hover:opacity-100 transition-opacity"
        style={{ color: theme.brown }}
      >
        ← Back to Our Little World
      </button>

      <header className="text-center max-w-2xl mx-auto mb-14">
        <h1
          className="text-4xl sm:text-5xl font-normal m-0 mb-3"
          style={{ fontFamily: "'Instrument Serif', Georgia, serif", color: theme.burgundy }}
        >
          {config.heading}
        </h1>
        <p className="text-base sm:text-lg m-0 opacity-75">{config.subtitle}</p>
      </header>

      {/* Active Unfolded Letter View */}
      {activeLetter ? (
        <div className="max-w-2xl mx-auto">
          <div
            className="relative px-10 sm:px-16 py-12 sm:py-16 overflow-y-auto max-h-[78vh] mx-auto"
            style={{
              backgroundColor: '#000000',
              backgroundImage: "url('/aged_parchment.jpg')",
              backgroundSize: '100% 100%',
              backgroundRepeat: 'no-repeat',
              opacity: letterVisible ? 1 : 0,
              transform: letterVisible ? 'translateY(0) scale(1)' : 'translateY(28px) scale(0.96)',
              transition: reducedMotion ? 'none' : 'opacity 0.55s ease, transform 0.6s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <p
              className="text-xs uppercase tracking-[0.2em] m-0 mb-6"
              style={{ color: '#4a2e1a', opacity: 0.78 }}
            >
              {activeLetter.label}
              {activeLetter.date ? ` · ${activeLetter.date}` : ''}
            </p>

            {activeLetter.photo && (
              <div className="mb-6 overflow-hidden border" style={{ borderColor: 'rgba(74, 46, 26, 0.30)' }}>
                <img src={activeLetter.photo} alt={activeLetter.label} className="w-full h-auto block" />
              </div>
            )}

            <p
              className="text-3xl sm:text-4xl m-0 mb-5"
              style={{ fontFamily: "'Caveat', cursive", color: '#2a180c' }}
            >
              {activeLetter.salutation}
            </p>

            <div
              className="space-y-4 text-2xl sm:text-[1.65rem] leading-[1.55]"
              style={{ fontFamily: "'Caveat', cursive", color: '#2a180c' }}
            >
              {(Array.isArray(activeLetter.body) ? activeLetter.body : [activeLetter.body]).map((para, i) => (
                <p key={i} className="m-0">
                  {para}
                </p>
              ))}
            </div>

            <p
              className="text-3xl sm:text-4xl m-0 mt-8"
              style={{ fontFamily: "'Caveat', cursive", color: '#2a180c' }}
            >
              {activeLetter.signature}
            </p>
          </div>

          <div className="text-center mt-8">
            <button
              type="button"
              onClick={handleClose}
              className="bg-transparent border border-[#C29B75]/60 hover:border-[#79263C] px-6 py-2.5 text-sm cursor-pointer transition-colors"
              style={{ color: theme.burgundy }}
            >
              Close Letter
            </button>
          </div>
        </div>
      ) : (
        /* Realistic Sealed Paper Envelopes Grid */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {letters.map((letter) => {
            const wasOpened = openedIds.includes(letter.id);
            return (
              <button
                key={letter.id}
                type="button"
                onClick={() => handleOpen(letter.id)}
                aria-label={`${letter.label}${wasOpened ? ' (opened previously)' : ''}`}
                className="group relative bg-transparent border-0 p-0 text-left cursor-pointer focus:outline-none focus-visible:ring-1"
              >
                <div
                  className="relative w-full aspect-[4/2.8] border overflow-hidden transition-transform duration-300 group-hover:-translate-y-1"
                  style={{
                    backgroundColor: '#F5ECE0',
                    borderColor: 'rgba(194, 155, 117, 0.55)',
                    boxShadow: '0 10px 26px rgba(56, 36, 38, 0.08)',
                  }}
                >
                  {/* Folded bottom diagonal creases */}
                  <svg viewBox="0 0 200 140" className="absolute inset-0 w-full h-full" preserveAspectRatio="none" aria-hidden="true">
                    <path d="M0 140 L100 68 L200 140" fill="rgba(235, 209, 213, 0.25)" stroke="rgba(194, 155, 117, 0.45)" strokeWidth="1" />
                  </svg>

                  {/* Top rotating flap */}
                  <div
                    className="absolute inset-x-0 top-0 h-[56%] origin-top"
                    style={{
                      transform: wasOpened ? 'rotateX(160deg)' : 'rotateX(0deg)',
                      opacity: wasOpened ? 0.45 : 1,
                      transition: reducedMotion ? 'none' : 'transform 0.5s ease',
                    }}
                  >
                    <svg viewBox="0 0 200 80" className="w-full h-full" preserveAspectRatio="none" aria-hidden="true">
                      <path d="M0 0 L100 78 L200 0 Z" fill="#EFE4D5" stroke="rgba(194, 155, 117, 0.55)" strokeWidth="1" />
                    </svg>
                  </div>

                  {/* Burgundy Wax Seal */}
                  <div
                    className="absolute left-1/2 top-[52%] -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center transition-opacity"
                    style={{
                      backgroundColor: theme.burgundy,
                      opacity: wasOpened ? 0.35 : 0.96,
                      boxShadow: '0 2px 6px rgba(56, 36, 38, 0.25)',
                    }}
                    aria-hidden="true"
                  >
                    <div className="w-5 h-5 rounded-full border border-[#FAF5ED]/30" />
                  </div>
                </div>

                {/* Handwritten Label */}
                <p
                  className="text-xl leading-snug m-0 mt-3 text-center"
                  style={{ fontFamily: "'Caveat', cursive", color: theme.brown }}
                >
                  {letter.label}
                </p>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
