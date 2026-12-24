import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import { FINAL_PROPOSAL_CONFIG, TWO_LIVES_CONFIG } from '../config/memoriesConfig';

const PLAYFUL_MESSAGES_30 = [
  'My heart just skipped a beat.',
  'Well, that was a plot twist!',
  'My butterflies are confused.',
  'Even the roses are blushing.',
  'My heart forgot its next line.',
  'That was not in my romantic script.',
  'Sending you an emergency virtual hug.',
  'My heart is being dramatic again.',
  'The butterflies have called a meeting.',
  'Imagine my face right now.',
  'A little moment of suspense.',
  'My heart needs a second.',
  'There goes my perfect movie scene.',
  'Even the stars are curious.',
  'My roses are feeling shy.',
  'Unexpected romantic turbulence.',
  'My heart is doing somersaults.',
  'A tiny romantic plot twist.',
  'Someone tell my butterflies to behave.',
  'My heart is buffering.',
  "This wasn't in the fairy tale.",
  'A little more cinematic suspense.',
  'My imaginary violin stopped playing.',
  'My heart has officially lost its script.',
  'Well, at least the roses look beautiful.',
  'A thousand tiny butterflies.',
  'Take your time, beautiful.',
  'No rush. Just a little love.',
  "Whatever you choose, you're special.",
  'Every beautiful story has its own pace.',
];

const SAFE_NO_POSITIONS = [
  { id: 'upper-right', top: '12%', right: '7%', left: 'auto', bottom: 'auto' },
  { id: 'upper-left', top: '12%', left: '7%', right: 'auto', bottom: 'auto' },
  { id: 'middle-right', top: '42%', right: '6%', left: 'auto', bottom: 'auto' },
  { id: 'middle-left', top: '42%', left: '6%', right: 'auto', bottom: 'auto' },
  { id: 'lower-right', bottom: '14%', right: '7%', left: 'auto', top: 'auto' },
  { id: 'lower-left', bottom: '14%', left: '7%', right: 'auto', top: 'auto' },
];

function fisherYates(items, avoidFirst = null) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  if (avoidFirst != null && arr.length > 1 && arr[0] === avoidFirst) {
    const swapIdx = 1 + Math.floor(Math.random() * (arr.length - 1));
    [arr[0], arr[swapIdx]] = [arr[swapIdx], arr[0]];
  }
  return arr;
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(e0, e1, x) {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

/**
 * Samples fine, bright particles directly from the recipient's rendered name glyphs.
 */
function sampleNameParticles(name, centerX, centerY, maxWidth, baseFontPx) {
  const cvs = document.createElement('canvas');
  const cw = Math.max(320, Math.ceil(maxWidth * 1.15));
  const ch = Math.max(140, Math.ceil(baseFontPx * 2.2));
  cvs.width = cw;
  cvs.height = ch;
  const ctx = cvs.getContext('2d');
  if (!ctx) return [];

  let fs = baseFontPx;
  const family = '"Cormorant Garamond", Georgia, serif';
  ctx.font = `italic 500 ${fs}px ${family}`;
  const m = ctx.measureText(name).width;
  if (m > maxWidth * 0.90 && m > 0) {
    fs = Math.max(22, Math.floor(fs * ((maxWidth * 0.90) / m)));
    ctx.font = `italic 500 ${fs}px ${family}`;
  }
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name, cw / 2, ch / 2);

  const img = ctx.getImageData(0, 0, cw, ch).data;
  const pts = [];
  for (let y = 0; y < ch; y += 2) {
    for (let x = 0; x < cw; x += 2) {
      const a = img[(y * cw + x) * 4 + 3];
      if (a > 85) {
        const ang = Math.random() * Math.PI * 2;
        const dist = 120 + Math.random() * 190;
        const tx = centerX + (x - cw / 2);
        const ty = centerY + (y - ch / 2);
        pts.push({
          sx: tx + Math.cos(ang) * dist,
          sy: ty + Math.sin(ang) * dist,
          tx,
          ty,
          dx: Math.cos(ang) * (40 + Math.random() * 90),
          dy: Math.sin(ang) * (40 + Math.random() * 90) - 35,
          r: 0.85 + Math.random() * 0.65,
          a: Math.min(1, (a / 255) * 1.05),
          seed: Math.random(),
        });
      }
    }
  }
  return pts;
}

/**
 * Generates tightly packed 3D-shaded heart particles with smooth rounded contours.
 */
function buildHeartParticles(count, centerX, centerY, scale) {
  const pts = [];
  for (let i = 0; i < count; i++) {
    const t = Math.random() * Math.PI * 2;
    const isContour = Math.random() < 0.72;
    const edge = isContour ? 0.94 + Math.random() * 0.065 : 0.62 + Math.random() * 0.34;
    const x = 16 * Math.pow(Math.sin(t), 3) * scale * edge;
    const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * scale * edge;
    const tx = centerX + x;
    const ty = centerY + y;
    const ang = Math.atan2(y, x);
    const spread = 120 + Math.random() * 180;
    const depth = isContour ? 0.85 + Math.random() * 0.15 : 0.45 + Math.random() * 0.45;
    pts.push({
      sx: tx + Math.cos(ang) * spread,
      sy: ty + Math.sin(ang) * spread,
      tx,
      ty,
      ox: x,
      oy: y,
      dx: Math.cos(ang) * (70 + Math.random() * 140),
      dy: Math.sin(ang) * (70 + Math.random() * 140) - 40,
      r: isContour ? 0.85 + Math.random() * 0.85 : 0.65 + Math.random() * 0.7,
      depth,
      seed: Math.random(),
    });
  }
  return pts;
}

export function FinalProposalSection({
  scrollContainerRef,
  config = FINAL_PROPOSAL_CONFIG,
  onAcceptedComplete,
  isMobile = false,
  isPortrait = false,
}) {
  const recipientName = config.recipientName || TWO_LIVES_CONFIG.secondName || 'You';
  const sectionRef = useRef(null);
  const canvasRef = useRef(null);
  const hasEnteredRef = useRef(false);
  const respondedRef = useRef(false);
  const phaseRef = useRef('IDLE'); // IDLE | DARK | NAME | HEART | QUESTION | WAITING | ACCEPTED | DECLINED | DONE
  const phaseStartRef = useRef(0);
  const namePtsRef = useRef([]);
  const heartPtsRef = useRef([]);

  const [phase, setPhase] = useState('IDLE');
  const [introWordCount, setIntroWordCount] = useState(0);
  const [showQuestion, setShowQuestion] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [showAcceptMsg, setShowAcceptMsg] = useState(false);
  const [acceptFadeOut, setAcceptFadeOut] = useState(false);

  // Separate counters & Fisher-Yates pools for No-button positions (6) and playful messages (30)
  const [noMoveCount, setNoMoveCount] = useState(0);
  const [activeNoPos, setActiveNoPos] = useState(null);
  const [activePlayfulMsg, setActivePlayfulMsg] = useState('');
  const [msgVisible, setMsgVisible] = useState(false);

  const posPoolRef = useRef([]);
  const lastPosRef = useRef(null);
  const msgPoolRef = useRef([]);
  const lastMsgRef = useRef(null);
  const msgFadeTimerRef = useRef(0);

  const introLinesWords = useMemo(
    () => (config.introLines || []).map((l) => l.split(/\s+/).filter(Boolean)),
    [config.introLines]
  );
  const totalIntroWords = useMemo(() => introLinesWords.reduce((s, a) => s + a.length, 0), [introLinesWords]);

  const setPhaseSync = useCallback((next) => {
    phaseRef.current = next;
    phaseStartRef.current = performance.now();
    setPhase(next);
  }, []);

  const drawNextMessage = useCallback(() => {
    if (msgPoolRef.current.length === 0) {
      msgPoolRef.current = fisherYates(PLAYFUL_MESSAGES_30, lastMsgRef.current);
    }
    const next = msgPoolRef.current.pop();
    lastMsgRef.current = next;
    return next;
  }, []);

  const drawNextPosition = useCallback(() => {
    if (posPoolRef.current.length === 0) {
      posPoolRef.current = fisherYates(SAFE_NO_POSITIONS, lastPosRef.current);
    }
    const next = posPoolRef.current.pop();
    lastPosRef.current = next;
    return next;
  }, []);

  const triggerPlayfulMessage = useCallback(() => {
    const nextMsg = drawNextMessage();
    clearTimeout(msgFadeTimerRef.current);
    setMsgVisible(false);
    msgFadeTimerRef.current = setTimeout(() => {
      setActivePlayfulMsg(nextMsg);
      setMsgVisible(true);
    }, 180);
  }, [drawNextMessage]);

  const handleNoInteraction = useCallback(() => {
    if (respondedRef.current) return;

    if (noMoveCount < 6) {
      const nextCount = noMoveCount + 1;
      setNoMoveCount(nextCount);
      if (nextCount < 6) {
        setActiveNoPos(drawNextPosition());
      } else {
        // After the 6th playful step, return No cleanly beside Yes
        setActiveNoPos(null);
      }
      triggerPlayfulMessage();
      return;
    }

    // 7th+ interaction: No is stationary beside Yes and functions as a genuine decline
    respondedRef.current = true;
    setShowOptions(false);
    setMsgVisible(false);
    setPhaseSync('DECLINED');
  }, [noMoveCount, drawNextPosition, triggerPlayfulMessage, setPhaseSync]);

  const resetProposal = useCallback(() => {
    clearTimeout(msgFadeTimerRef.current);
    hasEnteredRef.current = false;
    respondedRef.current = false;
    posPoolRef.current = [];
    lastPosRef.current = null;
    msgPoolRef.current = [];
    lastMsgRef.current = null;
    setNoMoveCount(0);
    setActiveNoPos(null);
    setActivePlayfulMsg('');
    setMsgVisible(false);
    setIntroWordCount(0);
    setShowQuestion(false);
    setShowOptions(false);
    setShowAcceptMsg(false);
    setAcceptFadeOut(false);
    setPhaseSync('IDLE');
  }, [setPhaseSync]);

  useEffect(() => {
    window.__RESET_FINAL_PROPOSAL__ = resetProposal;
    return () => {
      clearTimeout(msgFadeTimerRef.current);
      delete window.__RESET_FINAL_PROPOSAL__;
    };
  }, [resetProposal]);

  const handleAccept = useCallback(() => {
    if (respondedRef.current) return;
    respondedRef.current = true;
    clearTimeout(msgFadeTimerRef.current);
    setActiveNoPos(null);
    setMsgVisible(false);
    setActivePlayfulMsg('');
    setShowOptions(false);
    setShowQuestion(false);
    setPhaseSync('ACCEPTED');
  }, [setPhaseSync]);

  const handleReturnToQuestion = useCallback(() => {
    respondedRef.current = false;
    setPhaseSync('WAITING');
    setShowQuestion(true);
    setShowOptions(true);
  }, [setPhaseSync]);

  const handleReplayPlayful = useCallback(() => {
    respondedRef.current = false;
    posPoolRef.current = [];
    lastPosRef.current = null;
    setNoMoveCount(0);
    setActiveNoPos(null);
    setMsgVisible(false);
    setActivePlayfulMsg('');
    setPhaseSync('WAITING');
    setShowQuestion(true);
    setShowOptions(true);
  }, [setPhaseSync]);

  // Trigger sequence once scrolled into Section 10
  useEffect(() => {
    const section = sectionRef.current;
    const scroller = scrollContainerRef?.current;
    if (!section || !scroller) return;

    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && entries[0].intersectionRatio >= 0.4 && !hasEnteredRef.current) {
          hasEnteredRef.current = true;
          setPhaseSync('DARK');
        }
      },
      { root: scroller, threshold: [0, 0.4, 0.8] }
    );
    io.observe(section);
    return () => io.disconnect();
  }, [scrollContainerRef, setPhaseSync]);

  // Responsive ~20% faster cinematic pacing
  useEffect(() => {
    const timers = [];
    if (phase === 'DARK') {
      timers.push(setTimeout(() => setPhaseSync('NAME'), 1200));
    } else if (phase === 'NAME') {
      timers.push(setTimeout(() => setPhaseSync('HEART'), 1400));
    } else if (phase === 'HEART') {
      timers.push(setTimeout(() => setPhaseSync('QUESTION'), 2300));
    } else if (phase === 'QUESTION') {
      setIntroWordCount(0);
      for (let i = 1; i <= totalIntroWords; i++) {
        timers.push(setTimeout(() => setIntroWordCount(i), i * 190));
      }
      const qTime = totalIntroWords * 145 + 500;
      timers.push(setTimeout(() => setShowQuestion(true), qTime));
      timers.push(
        setTimeout(() => {
          setShowOptions(true);
          setPhaseSync('WAITING');
        }, qTime + 750)
      );
    } else if (phase === 'ACCEPTED') {
      timers.push(setTimeout(() => setShowAcceptMsg(true), 1200));
      timers.push(setTimeout(() => setAcceptFadeOut(true), 5200));
      timers.push(setTimeout(() => {
        setPhaseSync('DONE');
        if (onAcceptedComplete) onAcceptedComplete();
      }, 6600));
    }
    return () => timers.forEach(clearTimeout);
  }, [phase, totalIntroWords, setPhaseSync, onAcceptedComplete]);

  // Particle Name + Heart + Two Heartbeats + Expanding Wave Renderer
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
      const cy = h * (isMobile ? 0.31 : 0.33);
      const heartScale = Math.min(w, h) * (isMobile ? (isPortrait ? 0.0152 : 0.0138) : 0.0132);
      const maxNameW = Math.min(w * 0.40, heartScale * 17.2);
      const fontPx = Math.round(Math.min(68, Math.max(32, heartScale * 6.0)));

      namePtsRef.current = sampleNameParticles(recipientName, cx, cy, maxNameW, fontPx);
      heartPtsRef.current = buildHeartParticles(isMobile ? 1500 : 2600, cx, cy, heartScale);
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
      const cy = h * (isMobile ? 0.31 : 0.33);
      const t = now * 0.001;
      const ph = phaseRef.current;
      const elapsed = (now - phaseStartRef.current) * 0.001;

      ctx.clearRect(0, 0, w, h);

      let nameForm = 0;
      let heartForm = 0;
      let beat = 0;
      let waveT = 0;
      let driftOut = 0;

      if (ph === 'NAME') {
        nameForm = smoothstep(0, 1.35, elapsed);
      } else if (ph === 'HEART') {
        nameForm = 1;
        heartForm = smoothstep(0, 2.1, elapsed);
      } else if (ph === 'QUESTION' || ph === 'WAITING' || ph === 'DECLINED') {
        nameForm = 1;
        heartForm = 1;
      } else if (ph === 'ACCEPTED') {
        nameForm = 1;
        heartForm = 1;
        // Two gentle heartbeats (lub-dub) + expanding particle pulse wave
        const b1 = Math.exp(-Math.pow((elapsed - 0.42) / 0.18, 2));
        const b2 = Math.exp(-Math.pow((elapsed - 0.98) / 0.18, 2));
        beat = Math.max(b1, b2 * 0.88);
        waveT = clamp01((elapsed - 0.35) / 1.9);
        driftOut = smoothstep(1.6, 4.4, elapsed);
      } else if (ph === 'DONE') {
        nameForm = 0;
        heartForm = 0;
      }

      const breath = ph === 'QUESTION' || ph === 'WAITING' || ph === 'DECLINED' ? 1 + Math.sin(t * 1.45) * 0.018 : 1;
      const heartScaleMult = breath + beat * 0.09;

      // 1. Expanding celebration particle wave on Yes
      if (waveT > 0.01 && waveT < 0.99) {
        const waveScale = 1 + waveT * 1.85;
        const waveAlpha = Math.sin(waveT * Math.PI) * 0.42;
        const hs = Math.min(w, h) * (isMobile ? (isPortrait ? 0.0152 : 0.0138) : 0.0132) * waveScale;
        ctx.fillStyle = `rgba(244, 152, 176, ${waveAlpha.toFixed(3)})`;
        for (let i = 0; i < 160; i++) {
          const ang = (i / 160) * Math.PI * 2;
          const hx = cx + 16 * Math.pow(Math.sin(ang), 3) * hs;
          const hy = cy - (13 * Math.cos(ang) - 5 * Math.cos(2 * ang) - 2 * Math.cos(3 * ang) - Math.cos(4 * ang)) * hs;
          ctx.beginPath();
          ctx.arc(hx, hy, 1.15, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 2. Tightly packed 3D-shaded heart particles
      if (heartForm > 0.01) {
        const hPts = heartPtsRef.current;
        for (let i = 0; i < hPts.length; i++) {
          const p = hPts[i];
          const lf = clamp01((heartForm - p.seed * 0.25) / 0.75);
          const ease = lf * lf * (3 - 2 * lf);
          let x = p.sx + (cx + p.ox * heartScaleMult - p.sx) * ease;
          let y = p.sy + (cy + p.oy * heartScaleMult - p.sy) * ease;
          x += p.dx * driftOut * driftOut;
          y += p.dy * driftOut * driftOut;
          const a = ease * p.depth * (0.72 + beat * 0.34) * (1 - driftOut * 0.92);
          if (a <= 0.01) continue;
          ctx.fillStyle = beat > 0.25 && i % 3 === 0
            ? `rgba(255, 232, 240, ${a.toFixed(3)})`
            : `rgba(244, 152, 176, ${a.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(x, y, p.r * (1 + beat * 0.28), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 3. Brighter, clearer recipient name particles inside the heart
      if (nameForm > 0.01) {
        const nPts = namePtsRef.current;
        for (let i = 0; i < nPts.length; i++) {
          const p = nPts[i];
          const lf = clamp01((nameForm - p.seed * 0.25) / 0.75);
          const ease = lf * lf * (3 - 2 * lf);
          let x = p.sx + (p.tx - p.sx) * ease;
          let y = p.sy + (p.ty - p.sy) * ease;
          x += p.dx * driftOut * driftOut;
          y += p.dy * driftOut * driftOut;
          const a = p.a * ease * (1 - driftOut * 0.92);
          if (a <= 0.01) continue;
          ctx.fillStyle = `rgba(255, 224, 236, ${a.toFixed(3)})`;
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
  }, [recipientName, isMobile, isPortrait]);

  let introIdx = 0;

  return (
    <section
      ref={sectionRef}
      data-section="final-proposal"
      className="relative w-full bg-[#000000] select-none"
      style={{ height: '180vh' }}
    >
      <div className="sticky top-0 left-0 w-full h-screen bg-[#000000] overflow-hidden">
        {/* Particle Name & Heart Canvas */}
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none z-10" />

        {/* Proposal Message & Controls */}
        {(phase === 'QUESTION' || phase === 'WAITING') && (
          <div
            className="absolute inset-x-0 bottom-8 sm:bottom-12 md:bottom-14 flex flex-col items-center text-center px-6 z-20"
            style={{
              fontFamily: "'Cormorant Garamond', Georgia, serif",
              color: config.particleColor || '#f498b0',
              letterSpacing: '0.03em',
            }}
          >
            {/* Introductory message word by word */}
            <div className="max-w-2xl mb-3 sm:mb-4 pointer-events-none">
              {introLinesWords.map((words, li) => (
                <p key={li} className="text-lg sm:text-xl md:text-2xl italic font-normal leading-relaxed m-0 text-[#f498b0]/85">
                  {words.map((word, wi) => {
                    const idx = ++introIdx;
                    return (
                      <span
                        key={wi}
                        className="inline-block mr-[0.25em] last:mr-0 transition-opacity duration-300"
                        style={{ opacity: idx <= introWordCount ? 1 : 0 }}
                      >
                        {word}
                      </span>
                    );
                  })}
                </p>
              ))}
            </div>

            {/* Final Proposal Question */}
            <h2
              className="text-3xl sm:text-5xl md:text-6xl italic font-normal m-0 mb-3 sm:mb-4 transition-all duration-700 pointer-events-none"
              style={{
                opacity: showQuestion ? 1 : 0,
                transform: showQuestion ? 'translateY(0)' : 'translateY(8px)',
                textShadow: '0 0 32px rgba(244, 152, 176, 0.48)',
              }}
            >
              {config.question}
            </h2>

            {/* Dedicated Playful Message Slot (no layout shift, fast 250ms fade) */}
            <div className="min-h-[2rem] mb-4 sm:mb-5 flex items-center justify-center pointer-events-none">
              <p
                className="m-0 text-base sm:text-lg md:text-xl italic transition-opacity duration-300"
                style={{
                  opacity: msgVisible && activePlayfulMsg ? 1 : 0,
                  color: '#ffe0eb',
                  textShadow: '0 0 18px rgba(244, 152, 176, 0.55)',
                }}
              >
                {activePlayfulMsg || '\u00A0'}
              </p>
            </div>

            {/* Two Larger Illuminated Response Buttons: Yes (always stationary) & No */}
            <div
              className="flex items-center justify-center gap-8 sm:gap-12 transition-opacity duration-300"
              style={{
                opacity: showOptions ? 1 : 0,
                pointerEvents: showOptions ? 'auto' : 'none',
              }}
            >
              <button
                type="button"
                onClick={handleAccept}
                className="bg-transparent border border-[#f498b0]/75 hover:border-[#f498b0] px-9 py-2.5 rounded-full text-2xl sm:text-3xl italic tracking-wide text-[#ffe6ee] cursor-pointer transition-all hover:scale-105"
                style={{ boxShadow: '0 0 24px rgba(244, 152, 176, 0.35), inset 0 0 10px rgba(244, 152, 176, 0.14)' }}
              >
                {config.acceptLabel}
              </button>

              {!activeNoPos && (
                <button
                  type="button"
                  onClick={handleNoInteraction}
                  className="bg-transparent border border-[#f498b0]/55 hover:border-[#f498b0] px-9 py-2.5 rounded-full text-2xl sm:text-3xl italic tracking-wide text-[#f498b0] cursor-pointer transition-all hover:scale-105"
                  style={{ boxShadow: '0 0 18px rgba(244, 152, 176, 0.22)' }}
                >
                  No
                </button>
              )}
            </div>
          </div>
        )}

        {/* Playful Moving No Button (6 safe positions, then returns beside Yes) */}
        {(phase === 'QUESTION' || phase === 'WAITING') && showOptions && activeNoPos && (
          <button
            type="button"
            onClick={handleNoInteraction}
            className="absolute z-30 bg-transparent border border-[#f498b0]/65 hover:border-[#f498b0] px-8 py-2.5 rounded-full text-xl sm:text-2xl italic tracking-wide text-[#f498b0] cursor-pointer"
            style={{
              ...activeNoPos,
              transition: 'all 300ms cubic-bezier(0.22, 1, 0.36, 1)',
              fontFamily: "'Cormorant Garamond', Georgia, serif",
              boxShadow: '0 0 20px rgba(244, 152, 176, 0.32)',
            }}
          >
            No
          </button>
        )}

        {/* Acceptance Message */}
        {phase === 'ACCEPTED' && showAcceptMsg && (
          <div
            className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center z-20 pointer-events-none transition-opacity duration-1000"
            style={{
              opacity: acceptFadeOut ? 0 : 1,
              fontFamily: "'Cormorant Garamond', Georgia, serif",
              color: config.particleColor || '#f498b0',
              textShadow: '0 0 28px rgba(244, 152, 176, 0.42)',
              letterSpacing: '0.04em',
            }}
          >
            {(config.acceptLines || []).map((line, i) => (
              <p key={i} className="text-2xl sm:text-3xl md:text-4xl italic font-normal leading-relaxed m-0">
                {line}
              </p>
            ))}
          </div>
        )}

        {/* Genuine Decline Acknowledgment */}
        {phase === 'DECLINED' && (
          <div
            className="absolute inset-x-0 bottom-12 sm:bottom-16 flex flex-col items-center gap-4 px-6 text-center z-20"
            style={{
              fontFamily: "'Cormorant Garamond', Georgia, serif",
              color: config.particleColor || '#f498b0',
            }}
          >
            <p className="text-2xl sm:text-3xl italic font-normal m-0" style={{ textShadow: '0 0 24px rgba(244, 152, 176, 0.35)' }}>
              Whatever you choose, you&apos;ll always be someone special.
            </p>
            <div className="flex items-center gap-6">
              <button
                type="button"
                onClick={handleReturnToQuestion}
                className="bg-transparent border-0 text-sm sm:text-base italic tracking-wider text-[#f498b0]/65 hover:text-[#f498b0] cursor-pointer transition-colors"
              >
                Return to the question
              </button>
              <button
                type="button"
                onClick={handleReplayPlayful}
                className="bg-transparent border-0 text-sm sm:text-base italic tracking-wider text-[#f498b0]/55 hover:text-[#f498b0] cursor-pointer transition-colors"
              >
                Replay playful moment
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
