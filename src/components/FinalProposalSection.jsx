import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import { FINAL_PROPOSAL_CONFIG, TWO_LIVES_CONFIG } from '../config/memoriesConfig';

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(e0, e1, x) {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

/**
 * Samples fine particles directly from the recipient's rendered name glyphs.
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
  ctx.font = `italic 400 ${fs}px ${family}`;
  const m = ctx.measureText(name).width;
  if (m > maxWidth * 0.92 && m > 0) {
    fs = Math.max(22, Math.floor(fs * ((maxWidth * 0.92) / m)));
    ctx.font = `italic 400 ${fs}px ${family}`;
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
      if (a > 105) {
        const ang = Math.random() * Math.PI * 2;
        const dist = 160 + Math.random() * 240;
        const tx = centerX + (x - cw / 2);
        const ty = centerY + (y - ch / 2);
        pts.push({
          sx: tx + Math.cos(ang) * dist,
          sy: ty + Math.sin(ang) * dist,
          tx,
          ty,
          dx: Math.cos(ang) * (40 + Math.random() * 90),
          dy: Math.sin(ang) * (40 + Math.random() * 90) - 35,
          r: 0.75 + Math.random() * 0.7,
          a: (a / 255) * 0.94,
          seed: Math.random(),
        });
      }
    }
  }
  return pts;
}

/**
 * Generates delicate heart contour particles framing the recipient's name.
 */
function buildHeartParticles(count, centerX, centerY, scale) {
  const pts = [];
  for (let i = 0; i < count; i++) {
    const t = Math.random() * Math.PI * 2;
    const edge = Math.random() < 0.78 ? 0.94 + Math.random() * 0.08 : 0.76 + Math.random() * 0.22;
    const x = 16 * Math.pow(Math.sin(t), 3) * scale * edge;
    const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * scale * edge;
    const tx = centerX + x;
    const ty = centerY + y;
    const ang = Math.atan2(y, x);
    const spread = 140 + Math.random() * 220;
    pts.push({
      sx: tx + Math.cos(ang) * spread,
      sy: ty + Math.sin(ang) * spread,
      tx,
      ty,
      ox: x,
      oy: y,
      dx: Math.cos(ang) * (70 + Math.random() * 140),
      dy: Math.sin(ang) * (70 + Math.random() * 140) - 40,
      r: 0.7 + Math.random() * 1.0,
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
  const phaseRef = useRef('IDLE'); // IDLE | DARK | NAME | HEART | QUESTION | WAITING | ACCEPTED | PAUSED | DONE
  const phaseStartRef = useRef(0);
  const namePtsRef = useRef([]);
  const heartPtsRef = useRef([]);

  const [phase, setPhase] = useState('IDLE');
  const [introWordCount, setIntroWordCount] = useState(0);
  const [showQuestion, setShowQuestion] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [showAcceptMsg, setShowAcceptMsg] = useState(false);
  const [acceptFadeOut, setAcceptFadeOut] = useState(false);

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

  const [notYetPosIdx, setNotYetPosIdx] = useState(0);
  const [notYetAttempts, setNotYetAttempts] = useState(0);
  const [activeCuteMsg, setActiveCuteMsg] = useState(null);
  const cutePoolRef = useRef([]);

  const drawCuteMessage = useCallback(() => {
    const pool = config.cuteMessages || [];
    if (!pool.length) return null;
    if (cutePoolRef.current.length === 0) {
      const shuffled = [...pool];
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      cutePoolRef.current = shuffled;
    }
    return cutePoolRef.current.pop();
  }, [config.cuteMessages]);

  const handlePlayfulNotYet = useCallback(() => {
    const positions = config.notYetPositions || [];
    if (positions.length > 1) {
      let nextIdx = notYetPosIdx;
      while (nextIdx === notYetPosIdx) {
        nextIdx = Math.floor(Math.random() * positions.length);
      }
      setNotYetPosIdx(nextIdx);
    }
    setNotYetAttempts((c) => {
      const next = c + 1;
      if (next >= 4) {
        const msg = drawCuteMessage();
        if (msg) setActiveCuteMsg(msg);
      }
      return next;
    });
  }, [config.notYetPositions, notYetPosIdx, drawCuteMessage]);

  const resetProposal = useCallback(() => {
    hasEnteredRef.current = false;
    respondedRef.current = false;
    cutePoolRef.current = [];
    setNotYetPosIdx(0);
    setNotYetAttempts(0);
    setActiveCuteMsg(null);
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
      delete window.__RESET_FINAL_PROPOSAL__;
    };
  }, [resetProposal]);

  const handleAccept = useCallback(() => {
    if (respondedRef.current) return;
    respondedRef.current = true;
    setActiveCuteMsg(null);
    setShowOptions(false);
    setShowQuestion(false);
    setPhaseSync('ACCEPTED');
  }, [setPhaseSync]);

  const handleNeedMoment = useCallback(() => {
    if (respondedRef.current) return;
    setShowOptions(false);
    setPhaseSync('PAUSED');
  }, [setPhaseSync]);

  const handleReturnToQuestion = useCallback(() => {
    if (respondedRef.current) return;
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

  // Phase timing orchestration
  useEffect(() => {
    const timers = [];
    if (phase === 'DARK') {
      timers.push(setTimeout(() => setPhaseSync('NAME'), 2400));
    } else if (phase === 'NAME') {
      timers.push(setTimeout(() => setPhaseSync('HEART'), 3800));
    } else if (phase === 'HEART') {
      timers.push(setTimeout(() => setPhaseSync('QUESTION'), 3400));
    } else if (phase === 'QUESTION') {
      setIntroWordCount(0);
      for (let i = 1; i <= totalIntroWords; i++) {
        timers.push(setTimeout(() => setIntroWordCount(i), i * 270));
      }
      const qTime = totalIntroWords * 180 + 700;
      timers.push(setTimeout(() => setShowQuestion(true), qTime));
      timers.push(
        setTimeout(() => {
          setShowOptions(true);
          setPhaseSync('WAITING');
        }, qTime + 1100)
      );
    } else if (phase === 'ACCEPTED') {
      timers.push(setTimeout(() => setShowAcceptMsg(true), 1400));
      timers.push(setTimeout(() => setAcceptFadeOut(true), 5800));
      timers.push(setTimeout(() => {
        setPhaseSync('DONE');
        if (onAcceptedComplete) onAcceptedComplete();
      }, 7600));
    }
    return () => timers.forEach(clearTimeout);
  }, [phase, totalIntroWords, setPhaseSync, onAcceptedComplete]);

  // Particle Name + Heart + Celebration Wave Renderer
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
      const cy = h * (isMobile ? 0.34 : 0.36);
      const heartScale = Math.min(w, h) * (isMobile ? (isPortrait ? 0.0155 : 0.014) : 0.0128);
      const maxNameW = Math.min(w * 0.42, heartScale * 18);
      const fontPx = Math.round(Math.min(68, Math.max(34, heartScale * 6.2)));

      namePtsRef.current = sampleNameParticles(recipientName, cx, cy, maxNameW, fontPx);
      heartPtsRef.current = buildHeartParticles(isMobile ? 520 : 820, cx, cy, heartScale);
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
      const cy = h * (isMobile ? 0.34 : 0.36);
      const t = now * 0.001;
      const ph = phaseRef.current;
      const elapsed = (now - phaseStartRef.current) * 0.001;

      ctx.clearRect(0, 0, w, h);

      // Determine normalized visual states
      let nameForm = 0;
      let heartForm = 0;
      let beat = 0;
      let waveT = 0;
      let driftOut = 0;

      if (ph === 'NAME') {
        nameForm = smoothstep(0, 2.0, elapsed);
      } else if (ph === 'HEART') {
        nameForm = 1;
        heartForm = smoothstep(0, 1.8, elapsed);
      } else if (ph === 'QUESTION' || ph === 'WAITING' || ph === 'PAUSED') {
        nameForm = 1;
        heartForm = 1;
      } else if (ph === 'ACCEPTED') {
        nameForm = 1;
        heartForm = 1;
        beat = Math.exp(-Math.pow((elapsed - 0.55) / 0.25, 2));
        waveT = clamp01((elapsed - 0.4) / 1.8);
        driftOut = smoothstep(1.3, 4.4, elapsed);
      } else if (ph === 'DONE') {
        nameForm = 0;
        heartForm = 0;
      }

      const breath = ph === 'QUESTION' || ph === 'WAITING' || ph === 'PAUSED' ? 1 + Math.sin(t * 1.45) * 0.018 : 1;
      const heartScaleMult = breath + beat * 0.095;

      // 1. Expanding celebration wave (single delicate blush-pink pulse on Yes)
      if (waveT > 0.01 && waveT < 0.99) {
        const waveScale = 1 + waveT * 1.9;
        const waveAlpha = Math.sin(waveT * Math.PI) * 0.38;
        ctx.strokeStyle = `rgba(244, 152, 176, ${waveAlpha.toFixed(3)})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        const hs = Math.min(w, h) * (isMobile ? (isPortrait ? 0.0155 : 0.014) : 0.0128) * waveScale;
        for (let i = 0; i <= 80; i++) {
          const ang = (i / 80) * Math.PI * 2;
          const hx = cx + 16 * Math.pow(Math.sin(ang), 3) * hs;
          const hy = cy - (13 * Math.cos(ang) - 5 * Math.cos(2 * ang) - 2 * Math.cos(3 * ang) - Math.cos(4 * ang)) * hs;
          if (i === 0) ctx.moveTo(hx, hy);
          else ctx.lineTo(hx, hy);
        }
        ctx.stroke();
      }

      // 2. Heart particles framing the name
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
          const a = ease * (0.55 + beat * 0.38) * (1 - driftOut * 0.9);
          if (a <= 0.01) continue;
          ctx.fillStyle = beat > 0.3 && i % 4 === 0
            ? `rgba(255, 232, 240, ${a.toFixed(3)})`
            : `rgba(244, 152, 176, ${a.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(x, y, p.r * (1 + beat * 0.35), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 3. Recipient's name particles inside the heart
      if (nameForm > 0.01) {
        const nPts = namePtsRef.current;
        for (let i = 0; i < nPts.length; i++) {
          const p = nPts[i];
          const lf = clamp01((nameForm - p.seed * 0.28) / 0.72);
          const ease = lf * lf * (3 - 2 * lf);
          let x = p.sx + (p.tx - p.sx) * ease;
          let y = p.sy + (p.ty - p.sy) * ease;
          x += p.dx * driftOut * driftOut;
          y += p.dy * driftOut * driftOut;
          const a = p.a * ease * (1 - driftOut * 0.92);
          if (a <= 0.01) continue;
          ctx.fillStyle = `rgba(248, 198, 212, ${a.toFixed(3)})`;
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
      style={{ height: '220vh' }}
    >
      <div className="sticky top-0 left-0 w-full h-screen bg-[#000000] overflow-hidden">
        {/* Particle Name & Heart Canvas */}
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none z-10" />

        {/* Proposal Message & Discreet Response Controls */}
        {(phase === 'QUESTION' || phase === 'WAITING') && (
          <div
            className="absolute inset-x-0 bottom-10 sm:bottom-14 md:bottom-16 flex flex-col items-center text-center px-6 z-20"
            style={{
              fontFamily: "'Cormorant Garamond', Georgia, serif",
              color: config.particleColor || '#f498b0',
              letterSpacing: '0.03em',
            }}
          >
            {/* Introductory message word by word */}
            <div className="max-w-2xl mb-4 sm:mb-6 pointer-events-none">
              {introLinesWords.map((words, li) => (
                <p key={li} className="text-lg sm:text-xl md:text-2xl italic font-normal leading-relaxed m-0 text-[#f498b0]/85">
                  {words.map((word, wi) => {
                    const idx = ++introIdx;
                    return (
                      <span
                        key={wi}
                        className="inline-block mr-[0.25em] last:mr-0 transition-opacity duration-500"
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
              className="text-3xl sm:text-4xl md:text-5xl italic font-normal m-0 mb-6 sm:mb-8 transition-all duration-1000 pointer-events-none"
              style={{
                opacity: showQuestion ? 1 : 0,
                transform: showQuestion ? 'translateY(0)' : 'translateY(10px)',
                textShadow: '0 0 28px rgba(244, 152, 176, 0.42)',
              }}
            >
              {config.question}
            </h2>

            {/* Two genuine stationary response options — revealed only after the question appears */}
            <div
              className="flex items-center justify-center gap-10 sm:gap-14 transition-opacity duration-700"
              style={{
                opacity: showOptions ? 1 : 0,
                pointerEvents: showOptions ? 'auto' : 'none',
              }}
            >
              <button
                type="button"
                onClick={handleAccept}
                className="bg-transparent border border-[#f498b0]/65 hover:border-[#f498b0] px-7 py-2 rounded-full text-xl sm:text-2xl italic tracking-wide text-[#f498b0] cursor-pointer transition-all"
                style={{ boxShadow: '0 0 18px rgba(244, 152, 176, 0.25)' }}
              >
                {config.acceptLabel}
              </button>
              <button
                type="button"
                onClick={handleNeedMoment}
                className="bg-transparent border border-[#f498b0]/35 hover:border-[#f498b0]/70 px-7 py-2 rounded-full text-lg sm:text-xl italic tracking-wide text-[#f498b0]/80 hover:text-[#f498b0] cursor-pointer transition-all"
              >
                No
              </button>
            </div>
          </div>
        )}

        {/* Playful Movable "Not yet" Button (never blocks genuine Yes/No) */}
        {(phase === 'QUESTION' || phase === 'WAITING') && showOptions && config.notYetPositions && (
          <>
            <button
              type="button"
              onClick={handlePlayfulNotYet}
              onMouseEnter={handlePlayfulNotYet}
              className="absolute z-30 bg-transparent border border-[#f498b0]/40 px-5 py-1.5 rounded-full text-sm sm:text-base italic tracking-wide text-[#f498b0]/75 hover:text-[#f498b0] cursor-pointer"
              style={{
                ...config.notYetPositions[notYetPosIdx],
                transition: 'all 480ms cubic-bezier(0.22, 1, 0.36, 1)',
                fontFamily: "'Cormorant Garamond', Georgia, serif",
              }}
            >
              {config.notYetLabel || 'Not yet'}
            </button>

            {activeCuteMsg && (
              <p
                key={`${notYetAttempts}-${activeCuteMsg}`}
                className="absolute top-12 sm:top-16 inset-x-0 px-6 text-center text-lg sm:text-xl italic z-20 pointer-events-none transition-opacity duration-700"
                style={{
                  color: '#ffe0eb',
                  fontFamily: "'Cormorant Garamond', Georgia, serif",
                  textShadow: '0 0 18px rgba(244, 152, 176, 0.55)',
                }}
              >
                {activeCuteMsg}
              </p>
            )}
          </>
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

        {/* Alternative Response ("I need a moment") */}
        {phase === 'PAUSED' && (
          <div
            className="absolute inset-x-0 bottom-12 sm:bottom-16 flex flex-col items-center gap-4 px-6 text-center z-20"
            style={{
              fontFamily: "'Cormorant Garamond', Georgia, serif",
              color: config.particleColor || '#f498b0',
            }}
          >
            <p className="text-2xl sm:text-3xl italic font-normal m-0" style={{ textShadow: '0 0 24px rgba(244, 152, 176, 0.35)' }}>
              {config.pauseMessage}
            </p>
            <button
              type="button"
              onClick={handleReturnToQuestion}
              className="bg-transparent border-0 text-sm sm:text-base italic tracking-wider text-[#f498b0]/65 hover:text-[#f498b0] cursor-pointer transition-colors"
            >
              Return to the question
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
