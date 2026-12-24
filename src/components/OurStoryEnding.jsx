import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import { OUR_STORY_ENDING_CONFIG } from '../config/memoriesConfig';

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function sampleMessageLines(containerEl) {
  if (!containerEl) return [];
  const vw = Math.max(1, window.innerWidth);
  const vh = Math.max(1, window.innerHeight);
  const off = document.createElement('canvas');
  off.width = vw;
  off.height = vh;
  const ctx = off.getContext('2d');
  if (!ctx) return [];

  ctx.fillStyle = '#f498b0';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const lines = containerEl.querySelectorAll('[data-ending-line]');
  lines.forEach((el) => {
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const cs = window.getComputedStyle(el);
    ctx.font = `${cs.fontStyle || 'italic'} ${cs.fontWeight || '400'} ${cs.fontSize || '28px'} ${cs.fontFamily || '"Cormorant Garamond", Georgia, serif'}`;
    if ('letterSpacing' in ctx && cs.letterSpacing && cs.letterSpacing !== 'normal') {
      ctx.letterSpacing = cs.letterSpacing;
    }
    ctx.fillText(el.textContent || '', rect.left + rect.width / 2, rect.top + rect.height / 2);
  });

  const data = ctx.getImageData(0, 0, vw, vh).data;
  const pts = [];
  for (let y = 0; y < vh; y += 3) {
    for (let x = 0; x < vw; x += 3) {
      const a = data[(y * vw + x) * 4 + 3];
      if (a > 95) {
        const ang = Math.random() * Math.PI * 2;
        const dist = 24 + Math.random() * 68;
        pts.push({
          x,
          y,
          dx: Math.cos(ang) * dist,
          dy: Math.sin(ang) * dist - (18 + Math.random() * 34),
          r: 0.65 + Math.random() * 0.85,
          a: (a / 255) * 0.9,
          delay: Math.random() * 0.25,
        });
      }
    }
  }
  return pts;
}

function buildSmallHeartParticles(count, cx, cy, scale) {
  const pts = [];
  for (let i = 0; i < count; i++) {
    const t = Math.random() * Math.PI * 2;
    const edge = Math.random() < 0.78 ? 0.94 + Math.random() * 0.08 : 0.72 + Math.random() * 0.24;
    const ox = 16 * Math.pow(Math.sin(t), 3) * scale * edge;
    const oy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * scale * edge;
    const ang = Math.atan2(oy, ox);
    const spread = 80 + Math.random() * 140;
    pts.push({
      sx: cx + ox + Math.cos(ang) * spread,
      sy: cy + oy + Math.sin(ang) * spread,
      ox,
      oy,
      r: 0.65 + Math.random() * 0.85,
      seed: Math.random(),
    });
  }
  return pts;
}

export function OurStoryEnding({
  config = OUR_STORY_ENDING_CONFIG,
  onExploreWorld,
  onReplay,
  isMobile = false,
}) {
  const canvasRef = useRef(null);
  const messageRef = useRef(null);
  const phaseRef = useRef('DARK'); // DARK | MESSAGE | DISSOLVE | WORLD | EXITING
  const phaseStartRef = useRef(performance.now());
  const msgPtsRef = useRef([]);
  const heartPtsRef = useRef([]);

  const [phase, setPhase] = useState('DARK');
  const [wordCount, setWordCount] = useState(0);
  const [showWorld, setShowWorld] = useState(false);
  const [showOptions, setShowOptions] = useState(false);

  const linesWords = useMemo(
    () => (config.messageLines || []).map((l) => l.split(/\s+/).filter(Boolean)),
    [config.messageLines]
  );
  const totalWords = useMemo(() => linesWords.reduce((s, a) => s + a.length, 0), [linesWords]);

  const setPhaseSync = useCallback((next) => {
    phaseRef.current = next;
    phaseStartRef.current = performance.now();
    setPhase(next);
  }, []);

  // Phase timing sequence
  useEffect(() => {
    const timers = [];
    if (phase === 'DARK') {
      timers.push(setTimeout(() => setPhaseSync('MESSAGE'), 2600));
    } else if (phase === 'MESSAGE') {
      setWordCount(0);
      for (let i = 1; i <= totalWords; i++) {
        timers.push(setTimeout(() => setWordCount(i), i * 260));
      }
      const holdDone = totalWords * 165 + 2400;
      timers.push(
        setTimeout(() => {
          msgPtsRef.current = sampleMessageLines(messageRef.current);
          setPhaseSync('DISSOLVE');
        }, holdDone)
      );
    } else if (phase === 'DISSOLVE') {
      timers.push(
        setTimeout(() => {
          setPhaseSync('WORLD');
          setShowWorld(true);
        }, 1700)
      );
    } else if (phase === 'WORLD') {
      timers.push(setTimeout(() => setShowOptions(true), 2000));
    }
    return () => timers.forEach(clearTimeout);
  }, [phase, totalWords, setPhaseSync]);

  // Subtle heart & dissolution canvas
  useEffect(() => {
    const cvs = canvasRef.current;
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    if (!ctx) return;

    const rebuild = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      cvs.width = w * dpr;
      cvs.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const cx = w / 2;
      const cy = h * (isMobile ? 0.28 : 0.30);
      const hs = Math.min(w, h) * (isMobile ? 0.0085 : 0.0078);
      heartPtsRef.current = buildSmallHeartParticles(isMobile ? 220 : 320, cx, cy, hs);
    };
    rebuild();
    window.addEventListener('resize', rebuild);

    let rafId = 0;
    let disposed = false;

    const draw = (now) => {
      if (disposed) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const cx = w / 2;
      const cy = h * (isMobile ? 0.28 : 0.30);
      const t = now * 0.001;
      const ph = phaseRef.current;
      const elapsed = (now - phaseStartRef.current) * 0.001;

      ctx.clearRect(0, 0, w, h);

      if (ph === 'DISSOLVE') {
        const dt = clamp01(elapsed / 1.6);
        const pts = msgPtsRef.current;
        for (let i = 0; i < pts.length; i++) {
          const p = pts[i];
          const lt = clamp01((dt - p.delay) / (1 - p.delay));
          const a = p.a * (1 - lt * lt);
          if (a <= 0.01) continue;
          ctx.fillStyle = `rgba(244, 152, 176, ${a.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x + p.dx * lt, p.y + p.dy * lt, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (ph === 'WORLD' || ph === 'EXITING') {
        const form = ph === 'WORLD' ? clamp01(elapsed / 1.5) : 1;
        const exitFade = ph === 'EXITING' ? clamp01(1 - elapsed / 0.9) : 1;
        const breath = 1 + Math.sin(t * 1.4) * 0.022;
        const pts = heartPtsRef.current;
        for (let i = 0; i < pts.length; i++) {
          const p = pts[i];
          const lf = clamp01((form - p.seed * 0.3) / 0.7);
          const ease = lf * lf * (3 - 2 * lf);
          const x = p.sx + (cx + p.ox * breath - p.sx) * ease;
          const y = p.sy + (cy + p.oy * breath - p.sy) * ease;
          const a = ease * 0.72 * exitFade;
          if (a <= 0.01) continue;
          ctx.fillStyle = `rgba(244, 152, 176, ${a.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(x, y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', rebuild);
    };
  }, [isMobile]);

  const handleExplore = useCallback(() => {
    if (phaseRef.current === 'EXITING') return;
    setPhaseSync('EXITING');
    setTimeout(() => {
      if (onExploreWorld) onExploreWorld();
    }, 900);
  }, [onExploreWorld, setPhaseSync]);

  const handleReplayClick = useCallback(() => {
    if (phaseRef.current === 'EXITING') return;
    setPhaseSync('EXITING');
    setTimeout(() => {
      if (onReplay) onReplay();
    }, 800);
  }, [onReplay, setPhaseSync]);

  let flatIdx = 0;

  return (
    <div
      data-section="our-story-ending"
      className="fixed inset-0 w-screen h-screen bg-[#000000] overflow-hidden select-none z-50 flex items-center justify-center"
      style={{
        opacity: phase === 'EXITING' ? 0 : 1,
        transition: 'opacity 0.9s ease',
      }}
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none z-10" />

      {/* Final Emotional Message */}
      {phase === 'MESSAGE' && (
        <div
          ref={messageRef}
          className="relative z-20 px-6 max-w-2xl text-center pointer-events-none"
          style={{
            color: config.particleColor || '#f498b0',
            fontFamily: "'Cormorant Garamond', Georgia, serif",
            letterSpacing: '0.03em',
            textShadow: '0 0 26px rgba(244, 152, 176, 0.34)',
          }}
        >
          {linesWords.map((words, li) => (
            <p
              key={li}
              data-ending-line={`msg-${li}`}
              className={`text-xl sm:text-2xl md:text-3xl italic font-normal leading-relaxed m-0 ${
                li === 0 || li === 1 ? 'mb-3' : 'mb-1'
              }`}
            >
              {words.map((word, wi) => {
                const idx = ++flatIdx;
                return (
                  <span
                    key={wi}
                    className="inline-block mr-[0.25em] last:mr-0 transition-opacity duration-500"
                    style={{ opacity: idx <= wordCount ? 1 : 0 }}
                  >
                    {word}
                  </span>
                );
              })}
            </p>
          ))}
        </div>
      )}

      {/* Introduce Our Little World & Permanent Final Options */}
      {(phase === 'WORLD' || phase === 'EXITING') && (
        <div
          className="relative z-20 flex flex-col items-center text-center px-6 mt-24 sm:mt-28 transition-opacity duration-1000"
          style={{
            opacity: showWorld ? 1 : 0,
            color: config.particleColor || '#f498b0',
            fontFamily: "'Cormorant Garamond', Georgia, serif",
          }}
        >
          <h2
            className="text-3xl sm:text-4xl md:text-5xl italic font-normal m-0 mb-4"
            style={{ textShadow: '0 0 28px rgba(244, 152, 176, 0.38)', letterSpacing: '0.04em' }}
          >
            {config.worldHeading}
          </h2>

          <div className="max-w-xl mb-10 text-[#f8d7e1]/80">
            {(config.worldSubtext || []).map((line, i) => (
              <p key={i} className="text-lg sm:text-xl italic font-normal leading-relaxed m-0">
                {line}
              </p>
            ))}
          </div>

          <div
            className="flex flex-col items-center gap-5 transition-opacity duration-700"
            style={{
              opacity: showOptions ? 1 : 0,
              pointerEvents: showOptions ? 'auto' : 'none',
            }}
          >
            <button
              type="button"
              onClick={handleExplore}
              className="px-8 py-3 bg-transparent border border-[#f498b0]/60 hover:border-[#f498b0] text-[#f498b0] text-lg sm:text-xl italic tracking-wider cursor-pointer transition-colors"
            >
              {config.exploreLabel}
            </button>

            <button
              type="button"
              onClick={handleReplayClick}
              className="bg-transparent border-0 text-[#f498b0]/70 hover:text-[#f498b0] text-base sm:text-lg italic tracking-wider cursor-pointer transition-colors"
            >
              {config.replayLabel}
            </button>
          </div>

          <p className="mt-14 text-xs sm:text-sm italic tracking-widest text-[#f498b0]/45">
            {config.signature}
          </p>
        </div>
      )}
    </div>
  );
}
