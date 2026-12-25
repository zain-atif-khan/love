import React, { useState, useEffect, useMemo } from 'react';
import { SECRET_HEARTS_CONFIG } from '../../config/memoriesConfig';
import { loadFeatureProgress, saveFeatureProgress } from '../../utils/worldProgressStorage';

const HEART_PATH =
  'M24 41 C24 41 4 28.4 4 14.8 C4 8.4 9.1 3.8 15 3.8 C19.1 3.8 22.3 6.1 24 9.5 C25.7 6.1 28.9 3.8 33 3.8 C38.9 3.8 44 8.4 44 14.8 C44 28.4 24 41 24 41 Z';

export function SecretHearts({
  experienceId,
  theme = { burgundy: '#f498b0', gold: '#d4ac86', brown: '#e8d8d0' },
  config = SECRET_HEARTS_CONFIG,
  onBack,
}) {
  const [discoveredIds, setDiscoveredIds] = useState(() => {
    const saved = loadFeatureProgress(experienceId, 'secret-hearts');
    const cfgReset = config.resetVersion || 0;
    if ((saved.resetVersion || 0) < cfgReset) {
      return [];
    }
    return saved.ids || [];
  });
  const [selectedId, setSelectedId] = useState(null);

  const reducedMotion = useMemo(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  useEffect(() => {
    saveFeatureProgress(experienceId, 'secret-hearts', {
      ids: discoveredIds,
      cycle: 1,
      resetVersion: config.resetVersion || 0,
    });
  }, [experienceId, discoveredIds, config.resetVersion]);

  const secrets = config.secrets || [];
  const total = secrets.length;
  const discoveredCount = secrets.filter((s) => discoveredIds.includes(s.id)).length;
  const selectedSecret = secrets.find((s) => s.id === selectedId) || null;
  const allFound = total > 0 && discoveredCount === total;

  const handleSelect = (id) => {
    setSelectedId(id);
    setDiscoveredIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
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

      <header className="text-center max-w-2xl mx-auto mb-12">
        <h1
          className="text-4xl sm:text-5xl font-normal m-0 mb-3"
          style={{ fontFamily: "'Instrument Serif', Georgia, serif", color: theme.burgundy }}
        >
          {config.heading}
        </h1>
        <p className="text-base sm:text-lg m-0 opacity-75">{config.subtitle}</p>
        <p className="text-xs uppercase tracking-[0.2em] mt-5 opacity-55 tabular-nums">
          {discoveredCount} of {total} little secrets discovered.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        {/* Hand-drawn SVG Hearts Grid */}
        <div className="lg:col-span-7 grid grid-cols-3 sm:grid-cols-5 gap-6 sm:gap-7 justify-items-center">
          {secrets.map((secret, idx) => {
            const isFilled = discoveredIds.includes(secret.id);
            const isActive = selectedId === secret.id;
            const clipId = `sh-clip-${secret.id}`;

            return (
              <button
                key={secret.id}
                type="button"
                onClick={() => handleSelect(secret.id)}
                aria-label={`Secret heart ${idx + 1}${isFilled ? ' (discovered)' : ''}`}
                aria-pressed={isActive}
                className="bg-transparent border-0 p-2 cursor-pointer transition-transform focus:outline-none focus-visible:ring-1"
                style={{
                  transform: isActive ? 'scale(1.12)' : 'scale(1)',
                  transition: reducedMotion ? 'none' : 'transform 0.35s ease',
                }}
              >
                <svg width="52" height="48" viewBox="0 0 48 44" fill="none" aria-hidden="true">
                  <defs>
                    <clipPath id={clipId}>
                      <path d={HEART_PATH} />
                    </clipPath>
                  </defs>
                  {/* Upward burgundy fill clipped strictly inside the heart silhouette */}
                  <rect
                    x="0"
                    y={isFilled ? 0 : 44}
                    width="48"
                    height={isFilled ? 44 : 0}
                    fill={theme.burgundy}
                    clipPath={`url(#${clipId})`}
                    style={{
                      transition: reducedMotion ? 'none' : 'y 0.85s cubic-bezier(0.22, 1, 0.36, 1), height 0.85s cubic-bezier(0.22, 1, 0.36, 1)',
                    }}
                  />
                  <path
                    d={HEART_PATH}
                    stroke={theme.burgundy}
                    strokeWidth={isActive ? '1.8' : '1.3'}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                  />
                </svg>
              </button>
            );
          })}
        </div>

        {/* Dedicated Editorial Reading Area */}
        <div
          className="lg:col-span-5 min-h-[180px] border-t lg:border-t-0 lg:border-l pt-8 lg:pt-0 lg:pl-10 flex flex-col justify-center"
          style={{ borderColor: 'rgba(194, 155, 117, 0.35)' }}
          aria-live="polite"
        >
          {selectedSecret ? (
            <div
              key={selectedSecret.id}
              style={{
                transition: reducedMotion ? 'none' : 'opacity 0.45s ease',
              }}
            >
              {selectedSecret.title && (
                <h2
                  className="text-2xl font-normal m-0 mb-3"
                  style={{ fontFamily: "'Instrument Serif', Georgia, serif", color: theme.burgundy }}
                >
                  {selectedSecret.title}
                </h2>
              )}
              <p
                className="text-2xl sm:text-3xl leading-snug m-0"
                style={{ fontFamily: "'Caveat', cursive", color: theme.brown }}
              >
                “{selectedSecret.message}”
              </p>
            </div>
          ) : (
            <p className="text-sm italic opacity-50 m-0">
              Choose a heart to reveal the secret tucked inside.
            </p>
          )}
        </div>
      </div>

      {allFound && (
        <div className="mt-14 pt-8 border-t text-center" style={{ borderColor: 'rgba(194, 155, 117, 0.28)' }}>
          <p
            className="text-2xl sm:text-3xl m-0"
            style={{ fontFamily: "'Caveat', cursive", color: theme.burgundy }}
          >
            {config.completionMessage}
          </p>
        </div>
      )}
    </section>
  );
}
