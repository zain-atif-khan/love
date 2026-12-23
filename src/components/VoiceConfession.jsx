import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import { VOICE_CONFESSION_CONFIG } from '../config/memoriesConfig';
import { soundtrack } from '../audio/soundtrackManager';

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

/**
 * Samples fine particles directly from rendered DOM text lines onto an offscreen canvas.
 */
function sampleTextLines(containerEl) {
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

  const lines = containerEl.querySelectorAll('[data-voice-line]');
  lines.forEach((el) => {
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const cs = window.getComputedStyle(el);
    ctx.font = `${cs.fontStyle || 'italic'} ${cs.fontWeight || '400'} ${cs.fontSize || '34px'} ${cs.fontFamily || '"Cormorant Garamond", Georgia, serif'}`;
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
        const dist = 28 + Math.random() * 80;
        pts.push({
          x,
          y,
          tx: vw / 2 + Math.cos(ang) * (105 + (Math.random() - 0.5) * 40),
          ty: vh / 2 + Math.sin(ang) * (105 + (Math.random() - 0.5) * 40),
          dx: Math.cos(ang) * dist,
          dy: Math.sin(ang) * dist - 24,
          r: 0.7 + Math.random() * 0.9,
          alpha: (a / 255) * 0.92,
          delay: Math.random() * 0.25,
        });
      }
    }
  }
  return pts;
}

export function VoiceConfession({
  scrollContainerRef,
  config = VOICE_CONFESSION_CONFIG,
  isMobile = false,
  isPortrait = false,
}) {
  const sectionRef = useRef(null);
  const canvasRef = useRef(null);
  const openingRef = useRef(null);
  const closingRef = useRef(null);

  const audioRef = useRef(null);
  const audioCtxRef = useRef(null);
  const analyserRef = useRef(null);
  const freqDataRef = useRef(null);
  const hasEnteredRef = useRef(false);
  const isInViewRef = useRef(false);
  const completedRef = useRef(false);
  const smoothedAmpRef = useRef(0);
  const phaseRef = useRef('IDLE'); // IDLE | OPENING | OPENING_DISSOLVE | LISTENING | SETTLING | CLOSING | CLOSING_DISSOLVE | DONE
  const phaseStartRef = useRef(0);
  const openingParticlesRef = useRef([]);
  const closingParticlesRef = useRef([]);

  const [phase, setPhase] = useState('IDLE');
  const [needsUserGesture, setNeedsUserGesture] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);
  const [openingWordCount, setOpeningWordCount] = useState(0);
  const [closingWordCount, setClosingWordCount] = useState(0);

  const openingLinesWords = useMemo(
    () => (config.openingLines || []).map((l) => l.split(/\s+/).filter(Boolean)),
    [config.openingLines]
  );
  const closingLinesWords = useMemo(
    () => (config.closingLines || []).map((l) => l.split(/\s+/).filter(Boolean)),
    [config.closingLines]
  );
  const totalOpeningWords = useMemo(() => openingLinesWords.reduce((s, a) => s + a.length, 0), [openingLinesWords]);
  const totalClosingWords = useMemo(() => closingLinesWords.reduce((s, a) => s + a.length, 0), [closingLinesWords]);

  const setPhaseSync = useCallback((next) => {
    phaseRef.current = next;
    phaseStartRef.current = performance.now();
    setPhase(next);
  }, []);

  // Lazily create a single HTMLAudioElement + Web Audio AnalyserNode when audioUrl is provided
  const ensureAudio = useCallback(() => {
    if (!config.audioUrl) return null;
    if (audioRef.current) return audioRef.current;

    const audio = new Audio(config.audioUrl);
    audio.preload = 'metadata';
    audio.crossOrigin = 'anonymous';
    audio.volume = clamp01(config.voiceVolume ?? 1.0);
    audio.addEventListener('ended', () => {
      if (!completedRef.current) {
        completedRef.current = true;
        soundtrack.setClimaxVolume(0.60, 2.2);
        setPhaseSync('SETTLING');
      }
    });
    audioRef.current = audio;

    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        const ac = new AC();
        const src = ac.createMediaElementSource(audio);
        const analyser = ac.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.82;
        src.connect(analyser);
        analyser.connect(ac.destination);
        audioCtxRef.current = ac;
        analyserRef.current = analyser;
        freqDataRef.current = new Uint8Array(analyser.frequencyBinCount);
      }
    } catch {
      // Fallback: audio still plays cleanly even if Web Audio graph is restricted
    }

    return audio;
  }, [config.audioUrl, config.voiceVolume, setPhaseSync]);

  const playVoice = useCallback(async () => {
    const audio = ensureAudio();
    if (!audio) {
      // No real customer audio configured yet — remain calmly alive without faking a voice
      setNeedsUserGesture(false);
      setIsPaused(false);
      return;
    }
    try {
      if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
        await audioCtxRef.current.resume();
      }
      soundtrack.setReadingVolume(config.musicDuckVolume ?? 0.10, 1.2);
      await audio.play();
      setNeedsUserGesture(false);
      setIsPaused(false);
    } catch {
      setNeedsUserGesture(true);
    }
  }, [ensureAudio, config.musicDuckVolume]);

  const handlePauseToggle = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) {
      setIsPaused((p) => !p);
      return;
    }
    if (audio.paused) {
      playVoice();
    } else {
      audio.pause();
      setIsPaused(true);
      soundtrack.setClimaxVolume(0.45, 1.2);
    }
  }, [playVoice]);

  const handleSkip = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = audioRef.current.duration || 0;
    }
    completedRef.current = true;
    setNeedsUserGesture(false);
    soundtrack.setClimaxVolume(0.60, 2.0);
    setPhaseSync('SETTLING');
  }, [setPhaseSync]);

  const resetSection = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    hasEnteredRef.current = false;
    completedRef.current = false;
    smoothedAmpRef.current = 0;
    setNeedsUserGesture(false);
    setIsPaused(false);
    setShowTranscript(false);
    setOpeningWordCount(0);
    setClosingWordCount(0);
    setPhaseSync('IDLE');
  }, [setPhaseSync]);

  useEffect(() => {
    window.__RESET_VOICE_CONFESSION__ = resetSection;
    return () => {
      delete window.__RESET_VOICE_CONFESSION__;
    };
  }, [resetSection]);

  // Observe Section 9 entry & exit inside the scroll container
  useEffect(() => {
    const section = sectionRef.current;
    const scroller = scrollContainerRef?.current;
    if (!section || !scroller) return;

    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        const visible = entry.isIntersecting && entry.intersectionRatio >= 0.45;
        isInViewRef.current = visible;

        if (visible) {
          if (!hasEnteredRef.current) {
            hasEnteredRef.current = true;
            soundtrack.setReadingVolume(config.musicDuckVolume ?? 0.10, 1.5);
            setPhaseSync('OPENING');
          } else if (phaseRef.current === 'LISTENING' && audioRef.current && audioRef.current.paused && !completedRef.current && !isPaused) {
            playVoice();
          }
        } else {
          // User scrolled away: pause voice recording (preserving position) & restore music smoothly
          if (audioRef.current && !audioRef.current.paused) {
            audioRef.current.pause();
          }
          if (hasEnteredRef.current && !completedRef.current) {
            soundtrack.setClimaxVolume(0.55, 1.4);
          }
        }
      },
      { root: scroller, threshold: [0, 0.45, 0.85] }
    );

    io.observe(section);
    return () => io.disconnect();
  }, [scrollContainerRef, config.musicDuckVolume, isPaused, playVoice, setPhaseSync]);

  // Phase timer progression (word-by-word reveals & transitions)
  useEffect(() => {
    let timers = [];
    if (phase === 'OPENING') {
      setOpeningWordCount(0);
      for (let i = 1; i <= totalOpeningWords; i++) {
        timers.push(setTimeout(() => setOpeningWordCount(i), i * 190));
      }
      const readDone = totalOpeningWords * 190 + 1800;
      timers.push(
        setTimeout(() => {
          openingParticlesRef.current = sampleTextLines(openingRef.current);
          setPhaseSync('OPENING_DISSOLVE');
        }, readDone)
      );
    } else if (phase === 'OPENING_DISSOLVE') {
      timers.push(
        setTimeout(() => {
          setPhaseSync('LISTENING');
          playVoice();
        }, 1600)
      );
    } else if (phase === 'SETTLING') {
      timers.push(setTimeout(() => setPhaseSync('CLOSING'), 2400));
    } else if (phase === 'CLOSING') {
      setClosingWordCount(0);
      for (let i = 1; i <= totalClosingWords; i++) {
        timers.push(setTimeout(() => setClosingWordCount(i), i * 200));
      }
      const closeDone = totalClosingWords * 200 + 2000;
      timers.push(
        setTimeout(() => {
          closingParticlesRef.current = sampleTextLines(closingRef.current);
          setPhaseSync('CLOSING_DISSOLVE');
        }, closeDone)
      );
    } else if (phase === 'CLOSING_DISSOLVE') {
      timers.push(setTimeout(() => setPhaseSync('DONE'), 1800));
    }

    return () => timers.forEach(clearTimeout);
  }, [phase, totalOpeningWords, totalClosingWords, playVoice, setPhaseSync]);

  // Circular Particle Voice Waveform Renderer (60fps, zero React re-renders)
  useEffect(() => {
    const cvs = canvasRef.current;
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    if (!ctx) return;

    const RING_COUNT = isMobile ? 160 : 240;
    const ringMeta = Array.from({ length: RING_COUNT }, (_, i) => ({
      angle: (i / RING_COUNT) * Math.PI * 2,
      seed: Math.random() * Math.PI * 2,
      layer: i % 3,
      size: 0.9 + Math.random() * 1.15,
    }));

    const AMBIENT_COUNT = isMobile ? 90 : 150;
    const ambient = Array.from({ length: AMBIENT_COUNT }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.55 + Math.random() * 0.9,
      p: Math.random() * Math.PI * 2,
    }));

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      cvs.width = w * dpr;
      cvs.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    let disposed = false;

    const draw = (now) => {
      if (disposed) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const cx = w / 2;
      const cy = h / 2;
      const baseR = Math.min(w, h) * (isMobile ? (isPortrait ? 0.24 : 0.22) : 0.19);
      const t = now * 0.001;
      const ph = phaseRef.current;
      const elapsed = (now - phaseStartRef.current) * 0.001;

      ctx.clearRect(0, 0, w, h);

      // Compute real audio amplitude if analyser is active
      let targetAmp = 0;
      if (ph === 'LISTENING') {
        if (analyserRef.current && freqDataRef.current && audioRef.current && !audioRef.current.paused) {
          analyserRef.current.getByteFrequencyData(freqDataRef.current);
          let sum = 0;
          const bins = Math.min(48, freqDataRef.current.length);
          for (let i = 0; i < bins; i++) sum += freqDataRef.current[i];
          targetAmp = clamp01((sum / bins) / 145);
        } else {
          // Subtle living idle wave when no real recording is loaded yet
          targetAmp = 0.08 + 0.06 * (Math.sin(t * 1.1) * 0.5 + 0.5);
        }
      }
      smoothedAmpRef.current += (targetAmp - smoothedAmpRef.current) * 0.12;
      const amp = smoothedAmpRef.current;

      // Ambient delicate dust
      const showRing = ph === 'LISTENING' || ph === 'SETTLING' || ph === 'OPENING_DISSOLVE';
      if (showRing) {
        for (let i = 0; i < ambient.length; i++) {
          const a = ambient[i];
          const px = a.x * w + Math.sin(t * 0.25 + a.p) * 8;
          const py = a.y * h + Math.cos(t * 0.2 + a.p) * 8;
          const op = (0.12 + 0.16 * (Math.sin(t + a.p) * 0.5 + 0.5)) * (ph === 'SETTLING' ? Math.max(0, 1 - elapsed / 2.4) : 1);
          ctx.fillStyle = `rgba(244, 152, 176, ${op.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(px, py, a.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Opening text particle dissolution into the circular ring
      if (ph === 'OPENING_DISSOLVE') {
        const dt = clamp01(elapsed / 1.5);
        const pts = openingParticlesRef.current;
        for (let i = 0; i < pts.length; i++) {
          const pt = pts[i];
          const lt = clamp01((dt - pt.delay) / (1 - pt.delay));
          const ease = lt * lt * (3 - 2 * lt);
          const px = pt.x + (pt.tx - pt.x) * ease;
          const py = pt.y + (pt.ty - pt.y) * ease;
          ctx.fillStyle = `rgba(244, 152, 176, ${(pt.alpha * (1 - lt * 0.65)).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(px, py, pt.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Circular Audio-Responsive Particle Waveform
      if (ph === 'LISTENING' || ph === 'SETTLING') {
        const settleFade = ph === 'SETTLING' ? Math.max(0, 1 - Math.max(0, elapsed - 1.1) / 1.3) : 1;
        const expandOut = ph === 'SETTLING' ? Math.max(0, elapsed - 1.1) * 55 : 0;

        for (let i = 0; i < ringMeta.length; i++) {
          const m = ringMeta[i];
          let binAmp = amp;
          if (freqDataRef.current && audioRef.current && !audioRef.current.paused) {
            const binIdx = i % Math.min(48, freqDataRef.current.length);
            binAmp = (freqDataRef.current[binIdx] / 255) * 0.85 + amp * 0.15;
          }
          const wave = Math.sin(m.angle * 6 + t * 2.1 + m.layer) * (3 + binAmp * 26);
          const rad = baseR + m.layer * 10 + wave + binAmp * 22 + expandOut * (0.6 + (m.layer * 0.3));
          const px = cx + Math.cos(m.angle + t * 0.04) * rad;
          const py = cy + Math.sin(m.angle + t * 0.04) * rad;
          const op = (0.35 + binAmp * 0.60) * settleFade;
          const bright = binAmp > 0.45 && i % 5 === 0;
          ctx.fillStyle = bright
            ? `rgba(255, 232, 240, ${op.toFixed(3)})`
            : `rgba(244, 152, 176, ${op.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(px, py, m.size + binAmp * 0.9, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Closing text particle dissolution into darkness
      if (ph === 'CLOSING_DISSOLVE') {
        const dt = clamp01(elapsed / 1.7);
        const pts = closingParticlesRef.current;
        for (let i = 0; i < pts.length; i++) {
          const pt = pts[i];
          const lt = clamp01((dt - pt.delay) / (1 - pt.delay));
          const a = pt.alpha * (1 - lt * lt);
          if (a <= 0.01) continue;
          ctx.fillStyle = `rgba(244, 152, 176, ${a.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(pt.x + pt.dx * lt, pt.y + pt.dy * lt, pt.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
        audioRef.current = null;
      }
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, [isMobile, isPortrait]);

  let openIdx = 0;
  let closeIdx = 0;

  return (
    <section
      ref={sectionRef}
      data-section="voice-confession"
      className="relative w-full bg-[#000000] select-none"
      style={{ height: '140vh' }}
    >
      <div className="sticky top-0 left-0 w-full h-screen bg-[#000000] overflow-hidden flex items-center justify-center">
        {/* Particle Waveform & Text Dissolution Canvas */}
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none z-10" />

        {/* Opening Message */}
        {phase === 'OPENING' && (
          <div
            ref={openingRef}
            className="relative z-20 px-6 text-center max-w-3xl pointer-events-none"
            style={{
              color: config.particleColor || '#f498b0',
              fontFamily: "'Cormorant Garamond', Georgia, serif",
              textShadow: '0 0 28px rgba(244, 152, 176, 0.35)',
              letterSpacing: '0.04em',
            }}
          >
            {openingLinesWords.map((words, li) => (
              <p key={li} data-voice-line={`open-${li}`} className="text-2xl sm:text-3xl md:text-4xl italic font-normal leading-relaxed m-0">
                {words.map((word, wi) => {
                  const idx = ++openIdx;
                  const visible = idx <= openingWordCount;
                  return (
                    <span
                      key={wi}
                      className="inline-block mr-[0.26em] last:mr-0 transition-opacity duration-500"
                      style={{ opacity: visible ? 1 : 0 }}
                    >
                      {word}
                    </span>
                  );
                })}
              </p>
            ))}
          </div>
        )}

        {/* Discreet Text-Only Controls during Listening */}
        {phase === 'LISTENING' && (
          <div
            className="absolute inset-x-0 bottom-10 sm:bottom-14 flex flex-col items-center gap-3 px-6 z-30"
            style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", color: '#f498b0' }}
          >
            {needsUserGesture && (
              <button
                type="button"
                onClick={playVoice}
                className="text-xl sm:text-2xl italic tracking-wide bg-transparent border-0 text-[#f498b0] cursor-pointer hover:opacity-100 opacity-90 transition-opacity"
                style={{ textShadow: '0 0 20px rgba(244, 152, 176, 0.45)' }}
              >
                Listen to my message
              </button>
            )}

            <div className="flex items-center gap-6 text-sm sm:text-base italic tracking-wider text-[#f498b0]/65">
              {config.audioUrl && (
                <button
                  type="button"
                  onClick={handlePauseToggle}
                  className="bg-transparent border-0 text-inherit cursor-pointer hover:text-[#f498b0] transition-colors"
                >
                  {isPaused ? 'Resume' : 'Pause'}
                </button>
              )}
              <button
                type="button"
                onClick={handleSkip}
                className="bg-transparent border-0 text-inherit cursor-pointer hover:text-[#f498b0] transition-colors"
              >
                Skip
              </button>
              {config.transcript && (
                <button
                  type="button"
                  onClick={() => setShowTranscript((v) => !v)}
                  className="bg-transparent border-0 text-inherit cursor-pointer hover:text-[#f498b0] transition-colors"
                >
                  {showTranscript ? 'Hide words' : 'Read words'}
                </button>
              )}
            </div>

            {showTranscript && config.transcript && (
              <p className="max-w-lg text-center text-sm sm:text-base italic leading-relaxed text-[#f8d7e1]/75 mt-1">
                {config.transcript}
              </p>
            )}
          </div>
        )}

        {/* Closing Message */}
        {phase === 'CLOSING' && (
          <div
            ref={closingRef}
            className="relative z-20 px-6 text-center max-w-3xl pointer-events-none"
            style={{
              color: config.particleColor || '#f498b0',
              fontFamily: "'Cormorant Garamond', Georgia, serif",
              textShadow: '0 0 28px rgba(244, 152, 176, 0.35)',
              letterSpacing: '0.04em',
            }}
          >
            {closingLinesWords.map((words, li) => (
              <p key={li} data-voice-line={`close-${li}`} className="text-2xl sm:text-3xl md:text-4xl italic font-normal leading-relaxed m-0">
                {words.map((word, wi) => {
                  const idx = ++closeIdx;
                  const visible = idx <= closingWordCount;
                  return (
                    <span
                      key={wi}
                      className="inline-block mr-[0.26em] last:mr-0 transition-opacity duration-500"
                      style={{ opacity: visible ? 1 : 0 }}
                    >
                      {word}
                    </span>
                  );
                })}
              </p>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
