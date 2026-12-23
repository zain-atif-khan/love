import React, { useState, useEffect, useMemo } from 'react';
import { REASONS_JAR_CONFIG } from '../../config/memoriesConfig';
import { loadFeatureProgress, saveFeatureProgress } from '../../utils/worldProgressStorage';

export function ReasonsJar({
  experienceId,
  theme,
  config = REASONS_JAR_CONFIG,
  onBack,
}) {
  const [state, setState] = useState(() => loadFeatureProgress(experienceId, 'reasons', { ids: [], cycle: 1 }));
  const [activeReason, setActiveReason] = useState(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const reducedMotion = useMemo(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  useEffect(() => {
    saveFeatureProgress(experienceId, 'reasons', state);
  }, [experienceId, state]);

  const reasons = config.reasons || [];
  const total = reasons.length;
  const discoveredReasons = reasons.filter((r) => state.ids.includes(r.id));
  const remainingReasons = reasons.filter((r) => !state.ids.includes(r.id));
  const allFound = total > 0 && remainingReasons.length === 0;

  // Optimized visual note count inside the glass jar (proportional to remaining reasons)
  const visibleNotesCount = useMemo(() => {
    if (total === 0) return 0;
    const ratio = remainingReasons.length / total;
    return Math.ceil(ratio * 18);
  }, [remainingReasons.length, total]);

  const handlePick = () => {
    if (isDrawing || remainingReasons.length === 0) return;
    setIsDrawing(true);
    const chosen = remainingReasons[Math.floor(Math.random() * remainingReasons.length)];

    const finish = () => {
      setActiveReason(chosen);
      setState((prev) => ({
        ...prev,
        ids: prev.ids.includes(chosen.id) ? prev.ids : [...prev.ids, chosen.id],
      }));
      setIsDrawing(false);
    };

    if (reducedMotion) finish();
    else setTimeout(finish, 480);
  };

  const handleRefill = () => {
    setActiveReason(null);
    setShowHistory(false);
    setState((prev) => ({ ids: [], cycle: (prev.cycle || 1) + 1 }));
  };

  const noteColors = [theme.blush, '#F5ECE0', 'rgba(121, 38, 60, 0.25)'];

  return (
    <section className="max-w-4xl mx-auto px-5 sm:px-8 py-12 sm:py-16 text-center">
      <div className="text-left">
        <button
          type="button"
          onClick={onBack}
          className="bg-transparent border-0 p-0 mb-8 text-sm cursor-pointer opacity-60 hover:opacity-100 transition-opacity"
          style={{ color: theme.brown }}
        >
          ← Back to Our Little World
        </button>
      </div>

      <header className="max-w-2xl mx-auto mb-10">
        <h1
          className="text-4xl sm:text-5xl font-normal m-0 mb-3"
          style={{ fontFamily: "'Instrument Serif', Georgia, serif", color: theme.burgundy }}
        >
          {config.heading}
        </h1>
        <p className="text-base sm:text-lg m-0 opacity-75">{config.subtitle}</p>
        <p className="text-xs uppercase tracking-[0.2em] mt-5 opacity-55 tabular-nums">
          {discoveredReasons.length} of {total} reasons discovered.
        </p>
      </header>

      {/* Transparent Glass Jar with Folded Notes */}
      <div className="flex flex-col items-center">
        <button
          type="button"
          onClick={handlePick}
          disabled={isDrawing || allFound}
          aria-label="Pick a little note from the jar"
          className="relative bg-transparent border-0 p-0 cursor-pointer disabled:cursor-default focus:outline-none focus-visible:ring-1"
        >
          <svg width="210" height="260" viewBox="0 0 210 260" fill="none" aria-hidden="true">
            {/* Cork Lid — gently lifts when drawing */}
            <g
              style={{
                transform: isDrawing ? 'translateY(-14px)' : 'translateY(0)',
                transition: reducedMotion ? 'none' : 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <rect x="64" y="18" width="82" height="24" rx="4" fill="#C29B75" stroke="#8F6E4E" strokeWidth="1.2" />
              <rect x="58" y="36" width="94" height="10" rx="3" fill="#B18963" stroke="#8F6E4E" strokeWidth="1" />
            </g>

            {/* Glass Jar Outline */}
            <path
              d="M54 50 C54 60 30 70 30 100 L30 222 C30 240 46 248 66 248 L144 248 C164 248 180 240 180 222 L180 100 C180 70 156 60 156 50 Z"
              fill="rgba(255, 252, 247, 0.48)"
              stroke="rgba(121, 38, 60, 0.30)"
              strokeWidth="1.4"
            />

            {/* Folded paper notes resting inside */}
            {Array.from({ length: visibleNotesCount }).map((_, i) => {
              const col = i % 5;
              const row = Math.floor(i / 5);
              const x = 44 + col * 24 + (row % 2) * 5;
              const y = 216 - row * 22;
              const rot = ((i * 37) % 30) - 15;
              return (
                <rect
                  key={i}
                  x={x}
                  y={y}
                  width="22"
                  height="14"
                  rx="1.5"
                  fill={noteColors[i % noteColors.length]}
                  stroke="rgba(121, 38, 60, 0.18)"
                  strokeWidth="0.8"
                  transform={`rotate(${rot} ${x + 11} ${y + 7})`}
                />
              );
            })}

            {/* Handwritten Paper Label on Jar */}
            <rect x="54" y="118" width="102" height="44" rx="2" fill="#FAF5ED" stroke="rgba(194, 155, 117, 0.65)" strokeWidth="1" />
            <text
              x="105"
              y="144"
              textAnchor="middle"
              fill={theme.burgundy}
              style={{ fontFamily: "'Caveat', cursive", fontSize: '15px' }}
            >
              {config.jarLabel}
            </text>

            {/* Subtle Glass Reflection */}
            <path d="M46 96 C46 120 46 170 46 210" stroke="rgba(255,255,255,0.65)" strokeWidth="3" strokeLinecap="round" />
          </svg>
        </button>

        {/* Discreet Action Controls */}
        <div className="mt-4 flex items-center gap-6 text-sm">
          {!allFound ? (
            <button
              type="button"
              onClick={handlePick}
              disabled={isDrawing}
              className="bg-transparent border-0 border-b border-[#79263C]/50 hover:border-[#79263C] pb-0.5 cursor-pointer"
              style={{ color: theme.burgundy }}
            >
              {isDrawing ? 'Drawing a note…' : 'Pick a little note'}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleRefill}
              className="bg-transparent border-0 border-b border-[#79263C]/50 hover:border-[#79263C] pb-0.5 cursor-pointer"
              style={{ color: theme.burgundy }}
            >
              Refill the jar
            </button>
          )}

          {discoveredReasons.length > 0 && (
            <button
              type="button"
              onClick={() => setShowHistory((v) => !v)}
              className="bg-transparent border-0 p-0 cursor-pointer opacity-60 hover:opacity-100"
              style={{ color: theme.brown }}
            >
              {showHistory ? 'Hide discovered' : 'Read discovered'}
            </button>
          )}
        </div>
      </div>

      {/* Unfolded Reason Note */}
      {activeReason && (
        <div
          key={activeReason.id}
          className="max-w-lg mx-auto mt-10 p-7 sm:p-9 border"
          style={{
            backgroundColor: '#FFFBF4',
            borderColor: 'rgba(194, 155, 117, 0.45)',
            boxShadow: '0 18px 46px rgba(56, 36, 38, 0.10)',
          }}
          aria-live="polite"
        >
          <p
            className="text-2xl sm:text-3xl leading-snug m-0"
            style={{ fontFamily: "'Caveat', cursive", color: theme.burgundy }}
          >
            “{activeReason.text}”
          </p>
        </div>
      )}

      {allFound && (
        <p
          className="max-w-lg mx-auto mt-10 text-2xl sm:text-3xl"
          style={{ fontFamily: "'Caveat', cursive", color: theme.burgundy }}
        >
          {config.completionMessage}
        </p>
      )}

      {/* Minimal List of Discovered Reasons */}
      {showHistory && discoveredReasons.length > 0 && (
        <div className="max-w-xl mx-auto mt-12 pt-8 border-t text-left space-y-4" style={{ borderColor: 'rgba(194, 155, 117, 0.28)' }}>
          {discoveredReasons.map((r, i) => (
            <p key={r.id} className="m-0 text-base leading-relaxed">
              <span className="text-xs opacity-45 mr-3 tabular-nums">{String(i + 1).padStart(2, '0')}</span>
              <span>{r.text}</span>
            </p>
          ))}
        </div>
      )}
    </section>
  );
}
