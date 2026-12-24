import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import { VOICE_CONFESSION_CONFIG } from '../config/memoriesConfig';
import { trackMedia } from '../audio/temporaryMute';
import { soundtrack } from '../audio/soundtrackManager';

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function formatTime(sec) {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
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
          dx: Math.cos(ang) * dist,
          dy: Math.sin(ang) * dist - 22,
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
  const closingRef = useRef(null);

  const audioRef = useRef(null);
  const untrackAudio = useRef(null);
  const audioCtxRef = useRef(null);
  const analyserRef = useRef(null);
  const freqDataRef = useRef(null);
  const rollingBufferRef = useRef(new Float32Array(120));
  const lastSampleTimeRef = useRef(0);
  const hasEnteredRef = useRef(false);
  const completedRef = useRef(false);
  const smoothedAmpRef = useRef(0);
  const phaseRef = useRef('IDLE'); // IDLE | FORMING | LISTENING | SETTLING | CLOSING | CLOSING_DISSOLVE | DONE
  const phaseStartRef = useRef(0);
  const closingParticlesRef = useRef([]);

  const [phase, setPhase] = useState('IDLE');
  const [needsUserGesture, setNeedsUserGesture] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [headingWordCount, setHeadingWordCount] = useState(0);
  const [showSubtitle, setShowSubtitle] = useState(false);
  const [closingWordCount, setClosingWordCount] = useState(0);

  const headingText = 'Some things are better said than written.';
  const subtitleText = 'A little message, just for you.';
  const headingWords = useMemo(() => headingText.split(/\s+/), []);

  const closingLinesWords = useMemo(
    () => (config.closingLines || ["And after everything I've said, there's still one thing I want to ask you."]).map((l) => l.split(/\s+/).filter(Boolean)),
    [config.closingLines]
  );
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
    audio.addEventListener('loadedmetadata', () => {
      if (Number.isFinite(audio.duration)) setDuration(audio.duration);
    });
    audio.addEventListener('timeupdate', () => setCurrentTime(audio.currentTime || 0));
    audio.addEventListener('play', () => setIsPlaying(true));
    audio.addEventListener('pause', () => setIsPlaying(false));
    audio.addEventListener('ended', () => {
      setIsPlaying(false);
      if (!completedRef.current) {
        completedRef.current = true;
        setIsCompleted(true);
        if (Number.isFinite(audio.duration)) setCurrentTime(audio.duration);
        soundtrack.setClimaxVolume(0.60, 2.2);
      }
    });
    audioRef.current = audio;
    untrackAudio.current = trackMedia(audio);

    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        const ac = new AC();
        const src = ac.createMediaElementSource(audio);
        const analyser = ac.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.80;
        src.connect(analyser);
        analyser.connect(ac.destination);
        audioCtxRef.current = ac;
        analyserRef.current = analyser;
        freqDataRef.current = new Uint8Array(analyser.frequencyBinCount);
      }
    } catch {
      // Audio still plays cleanly if Web Audio graph is restricted
    }

    return audio;
  }, [config.audioUrl, config.voiceVolume, setPhaseSync]);

  const playVoice = useCallback(async () => {
    const audio = ensureAudio();
    if (!audio) {
      setNeedsUserGesture(false);
      setIsPlaying(false);
      return;
    }
    try {
      if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
        await audioCtxRef.current.resume();
      }
      soundtrack.setReadingVolume(config.musicDuckVolume ?? 0.10, 1.4);
      await audio.play();
      setNeedsUserGesture(false);
    } catch {
      setNeedsUserGesture(true);
    }
  }, [ensureAudio, config.musicDuckVolume]);

  const handleReplayVoice = useCallback(() => {
    const audio = ensureAudio();
    if (!audio) return;
    completedRef.current = false;
    setIsCompleted(false);
    audio.currentTime = 0;
    setCurrentTime(0);
    rollingBufferRef.current.fill(0);
    playVoice();
  }, [ensureAudio, playVoice]);

  const handleTogglePlay = useCallback(() => {
    if (isCompleted) {
      handleReplayVoice();
      return;
    }
    const audio = audioRef.current;
    if (!audio) {
      if (config.audioUrl) playVoice();
      return;
    }
    if (audio.paused) {
      playVoice();
    } else {
      audio.pause();
      soundtrack.setClimaxVolume(0.45, 1.2);
    }
  }, [config.audioUrl, isCompleted, handleReplayVoice, playVoice]);

  const handleSeek = useCallback((e) => {
    const audio = audioRef.current;
    if (!audio || !duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = clamp01((e.clientX - rect.left) / rect.width);
    audio.currentTime = ratio * duration;
    setCurrentTime(audio.currentTime);
    rollingBufferRef.current.fill(0);
  }, [duration]);

  const handleSkip = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      if (Number.isFinite(audioRef.current.duration)) {
        audioRef.current.currentTime = audioRef.current.duration;
        setCurrentTime(audioRef.current.duration);
      }
    }
    completedRef.current = true;
    setIsCompleted(true);
    setIsPlaying(false);
    setNeedsUserGesture(false);
    soundtrack.setClimaxVolume(0.60, 2.0);
  }, []);

  const resetSection = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    hasEnteredRef.current = false;
    completedRef.current = false;
    setIsCompleted(false);
    smoothedAmpRef.current = 0;
    rollingBufferRef.current.fill(0);
    setNeedsUserGesture(false);
    setIsPlaying(false);
    setCurrentTime(0);
    setHeadingWordCount(0);
    setShowSubtitle(false);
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
        const visible = entry.isIntersecting && entry.intersectionRatio >= 0.10;

        if (visible) {
          if (!hasEnteredRef.current) {
            hasEnteredRef.current = true;
            soundtrack.setReadingVolume(config.musicDuckVolume ?? 0.10, 1.5);
            setPhaseSync('FORMING');
          } else if (phaseRef.current === 'LISTENING' && audioRef.current && audioRef.current.paused && !completedRef.current) {
            playVoice();
          }
        } else {
          if (audioRef.current && !audioRef.current.paused) {
            audioRef.current.pause();
          }
          if (hasEnteredRef.current && !completedRef.current) {
            soundtrack.setClimaxVolume(0.55, 1.4);
          }
        }
      },
      { root: scroller, threshold: [0, 0.10, 0.35] }
    );

    io.observe(section);
    return () => io.disconnect();
  }, [scrollContainerRef, config.musicDuckVolume, playVoice, setPhaseSync]);

  // Phase timer progression
  useEffect(() => {
    const timers = [];
    if (phase === 'FORMING') {
      setHeadingWordCount(0);
      setShowSubtitle(false);
      for (let i = 1; i <= headingWords.length; i++) {
        timers.push(setTimeout(() => setHeadingWordCount(i), i * 260));
      }
      const subAt = headingWords.length * 260 + 250;
      timers.push(setTimeout(() => setShowSubtitle(true), subAt));
      timers.push(
        setTimeout(() => {
          setPhaseSync('LISTENING');
          playVoice();
        }, subAt + 2200)
      );
    } else if (phase === 'SETTLING') {
      timers.push(setTimeout(() => setPhaseSync('CLOSING'), 2600));
    } else if (phase === 'CLOSING') {
      setClosingWordCount(0);
      for (let i = 1; i <= totalClosingWords; i++) {
        timers.push(setTimeout(() => setClosingWordCount(i), i * 260));
      }
      const closeDone = totalClosingWords * 260 + 4200;
      timers.push(
        setTimeout(() => {
          closingParticlesRef.current = sampleTextLines(closingRef.current);
          setPhaseSync('CLOSING_DISSOLVE');
        }, closeDone)
      );
    } else if (phase === 'CLOSING_DISSOLVE') {
      timers.push(setTimeout(() => setPhaseSync('DONE'), 2400));
    }
    return () => timers.forEach(clearTimeout);
  }, [phase, headingWords.length, totalClosingWords, playVoice, setPhaseSync]);

  // Continuous Travelling Particle-Surface Waveform (ZERO vertical bars, additive glow)
  useEffect(() => {
    const cvs = canvasRef.current;
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    if (!ctx) return;

    const SAMPLES = isMobile ? 140 : 220;
    if (rollingBufferRef.current.length !== SAMPLES) {
      rollingBufferRef.current = new Float32Array(SAMPLES);
    }

    // Seed an organic resting wave silhouette so the section is immediately luminous before playback
    const seedRestingWave = (buf) => {
      for (let i = 0; i < buf.length; i++) {
        const u = i / (buf.length - 1);
        const centerDist = Math.abs(u - 0.5) * 2;
        const env = Math.pow(Math.max(0, 1 - centerDist * centerDist), 1.25);
        const shape = 0.22 + 0.72 * Math.abs(Math.sin(u * Math.PI * 5.2)) * (0.55 + 0.45 * Math.cos(u * Math.PI * 2.1));
        buf[i] = shape * env;
      }
    };
    if (rollingBufferRef.current.every((v) => v < 0.01)) {
      seedRestingWave(rollingBufferRef.current);
    }

    // Tightly packed continuous heartbeat-line particles + minimal subtle aura dust
    const LINE_POINTS = isMobile ? 420 : 680;
    const DUST = Array.from({ length: isMobile ? 26 : 46 }, () => ({
      u: Math.random(),
      v: (Math.random() - 0.5) * 0.45,
      r: 0.55 + Math.random() * 0.75,
      p: Math.random() * Math.PI * 2,
    }));

    // Romantic ECG-inspired heartbeat profile (calm baseline + P, Q, tall R-peak, S, warm T-wave)
    const evalHeartbeat = (phase) => {
      const cyc = ((phase % 1) + 1) % 1;
      const pWave = 0.11 * Math.exp(-Math.pow((cyc - 0.26) / 0.036, 2));
      const qDip = -0.14 * Math.exp(-Math.pow((cyc - 0.36) / 0.014, 2));
      const rPeak = 0.96 * Math.exp(-Math.pow((cyc - 0.40) / 0.015, 2));
      const sDip = -0.28 * Math.exp(-Math.pow((cyc - 0.445) / 0.016, 2));
      const tWave = 0.24 * Math.exp(-Math.pow((cyc - 0.60) / 0.055, 2));
      return pWave + qDip + rPeak + sDip + tWave;
    };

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
      const cy = h * 0.49;
      const waveWidth = w * (isMobile ? 0.92 : 0.88);
      const startX = (w - waveWidth) / 2;
      const maxAmp = Math.min(h * 0.145, 115);
      const t = now * 0.001;
      const ph = phaseRef.current;
      const elapsed = (now - phaseStartRef.current) * 0.001;

      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, w, h);

      let fadeAlpha = 1;
      if (ph === 'FORMING') {
        fadeAlpha = Math.max(0.4, clamp01(elapsed / 0.8));
      } else if (ph === 'LISTENING' || ph === 'IDLE') {
        fadeAlpha = 1;
      } else if (ph === 'SETTLING') {
        fadeAlpha = Math.max(0, 1 - Math.max(0, elapsed - 1.2) / 1.2);
      } else {
        fadeAlpha = 0;
      }

      const audioPlaying = Boolean(analyserRef.current && freqDataRef.current && audioRef.current && !audioRef.current.paused);
      const buf = rollingBufferRef.current;

      // Push real voice audio sample on the right every ~28ms while playing
      if (audioPlaying && now - lastSampleTimeRef.current >= 28) {
        lastSampleTimeRef.current = now;
        analyserRef.current.getByteFrequencyData(freqDataRef.current);
        const bins = freqDataRef.current;
        let sum = 0;
        const count = Math.min(48, bins.length);
        for (let i = 0; i < count; i++) sum += bins[i];
        const linear = clamp01((sum / count) / 180);
        const rawAmp = Math.pow(linear, 1.3);
        const smoothed = smoothedAmpRef.current + (rawAmp - smoothedAmpRef.current) * (rawAmp > smoothedAmpRef.current ? 0.52 : 0.25);
        smoothedAmpRef.current = smoothed;

        // Scroll buffer right-to-left
        for (let i = 0; i < SAMPLES - 1; i++) {
          buf[i] = buf[i + 1];
        }
        buf[SAMPLES - 1] = smoothed;
      }

      if (fadeAlpha > 0.01) {
        ctx.globalCompositeOperation = 'lighter';

        // Left-to-right continuous travelling heartbeat phase
        const travelSpeed = audioPlaying ? 0.42 : 0.26;
        const cyclesAcross = isMobile ? 2.4 : 3.2;
        const phaseShift = -t * travelSpeed;

        const getY = (u) => {
          const centerDist = Math.abs(u - 0.5) * 2;
          const taper = Math.pow(Math.max(0, 1 - centerDist * centerDist), 0.75);
          const bufIdx = Math.min(SAMPLES - 1, Math.max(0, Math.floor(u * (SAMPLES - 1))));
          const voiceAmp = audioPlaying ? (0.30 + buf[bufIdx] * 0.95) : 0.34;
          const ecg = evalHeartbeat(u * cyclesAcross + phaseShift);
          const gentleBreath = Math.sin(u * Math.PI * 4.0 + phaseShift * 3.0) * 0.025;
          return cy - (ecg * voiceAmp + gentleBreath) * maxAmp * taper;
        };

        // Render tightly packed glowing particles along the heartbeat path (subdividing steep spikes!)
        let prevX = startX;
        let prevY = getY(0);
        for (let i = 1; i <= LINE_POINTS; i++) {
          const u = i / LINE_POINTS;
          const x = startX + u * waveWidth;
          const y = getY(u);
          const centerDist = Math.abs(u - 0.5) * 2;
          const edgeFade = Math.pow(Math.max(0, 1 - Math.pow(centerDist, 2.2)), 0.7);
          const dy = y - prevY;
          const steps = Math.max(1, Math.min(7, Math.ceil(Math.abs(dy) / 2.2)));

          for (let s = 0; s < steps; s++) {
            const f = s / steps;
            const px = prevX + (x - prevX) * f;
            const py = prevY + dy * f;
            const shimmer = 0.88 + 0.12 * Math.sin(t * 4.2 + i * 0.45 + s);
            const alphaCore = clamp01(0.86 * edgeFade * shimmer * fadeAlpha);
            if (alphaCore < 0.02) continue;

            // Soft blush-pink glow halo
            ctx.fillStyle = `rgba(244, 152, 176, ${(alphaCore * 0.18).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(px, py, 2.8, 0, Math.PI * 2);
            ctx.fill();

            // Crisp rose-pink core particle
            ctx.fillStyle = `rgba(255, 224, 235, ${alphaCore.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(px, py, 1.05, 0, Math.PI * 2);
            ctx.fill();
          }
          prevX = x;
          prevY = y;
        }

        // Minimal subtle particle aura around the heartbeat line
        for (let i = 0; i < DUST.length; i++) {
          const d = DUST[i];
          const centerDist = Math.abs(d.u - 0.5) * 2;
          const taper = Math.pow(Math.max(0, 1 - centerDist * centerDist), 0.9);
          const px = startX + d.u * waveWidth + Math.sin(t * 0.35 + d.p) * 6;
          const py = cy + d.v * maxAmp * taper + Math.cos(t * 0.30 + d.p) * 7;
          const op = (0.10 + 0.16 * (Math.sin(t * 1.4 + d.p) * 0.5 + 0.5)) * taper * fadeAlpha;
          ctx.fillStyle = `rgba(244, 152, 176, ${op.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(px, py, d.r, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.globalCompositeOperation = 'source-over';
      }

      // Closing text particle dissolution into darkness
      if (ph === 'CLOSING_DISSOLVE') {
        const dt = clamp01(elapsed / 1.9);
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
        untrackAudio.current?.();
      }
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, [isMobile, isPortrait]);

  const progressPct = duration > 0 ? clamp01(currentTime / duration) * 100 : 0;
  let closeIdx = 0;

  return (
    <section
      ref={sectionRef}
      data-section="voice-confession"
      className="relative w-full bg-[#000000] select-none"
      style={{ height: '220vh' }}
    >
      <div className="sticky top-0 left-0 w-full h-screen bg-[#000000] overflow-hidden flex flex-col items-center justify-center">
        {/* Horizontal 3D Particle Sound Wave Canvas */}
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none z-10" />

        {/* Heading & Supporting Line above the Wave (always visible outside closing) */}
        {(phase === 'IDLE' || phase === 'FORMING' || phase === 'LISTENING' || phase === 'SETTLING') && (
          <div
            className="absolute inset-x-0 top-[9%] sm:top-[11%] px-6 text-center z-20 pointer-events-none"
            style={{
              fontFamily: "'Cormorant Garamond', Georgia, serif",
              color: config.particleColor || '#f498b0',
              textShadow: '0 0 28px rgba(244, 152, 176, 0.35)',
              letterSpacing: '0.03em',
            }}
          >
            <h2 className="text-3xl sm:text-4xl md:text-5xl italic font-normal m-0 leading-tight">
              {headingWords.map((word, wi) => (
                <span
                  key={wi}
                  className="inline-block mr-[0.26em] last:mr-0 transition-opacity duration-700"
                  style={{ opacity: phase === 'IDLE' || wi < headingWordCount ? 1 : 0 }}
                >
                  {word}
                </span>
              ))}
            </h2>
            <p
              className="text-sm sm:text-base md:text-lg tracking-[0.14em] mt-4 m-0 transition-opacity duration-1000"
              style={{
                color: 'rgba(244, 152, 176, 0.88)',
                opacity: phase === 'IDLE' || showSubtitle ? 1 : 0,
              }}
            >
              {subtitleText}
            </p>
          </div>
        )}

        {/* Playback Controls below the Wave (always visible outside closing) */}
        {(phase === 'IDLE' || phase === 'FORMING' || phase === 'LISTENING') && (
          <div
            className="absolute inset-x-0 bottom-[7%] sm:bottom-[9%] flex flex-col items-center gap-4 px-6 z-30"
            style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", color: '#f498b0' }}
          >
            {needsUserGesture && (
              <button
                type="button"
                onClick={playVoice}
                className="text-lg sm:text-xl italic tracking-wide bg-transparent border-0 text-[#f498b0] cursor-pointer hover:opacity-100 opacity-90 transition-opacity"
                style={{ textShadow: '0 0 20px rgba(244, 152, 176, 0.45)' }}
              >
                Listen to my message.
              </button>
            )}

            {/* Refined Prominent Glowing Circular Play / Pause / Replay Button */}
            <button
              type="button"
              onClick={handleTogglePlay}
              disabled={!config.audioUrl}
              aria-label={isCompleted ? 'Replay voice confession' : isPlaying ? 'Pause voice confession' : 'Play voice confession'}
              className="w-[88px] h-[88px] sm:w-24 sm:h-24 rounded-full bg-transparent border-[2px] flex items-center justify-center cursor-pointer disabled:opacity-50 disabled:cursor-default transition-all duration-300 hover:scale-105 hover:opacity-95"
              style={{
                borderColor: '#f498b0',
                color: '#ffe8f0',
                boxShadow: '0 0 32px rgba(244, 152, 176, 0.65), inset 0 0 18px rgba(244, 152, 176, 0.26)',
              }}
            >
              {isCompleted ? (
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                  <path d="M3 3v5h5" />
                </svg>
              ) : isPlaying ? (
                <svg width="22" height="22" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true">
                  <rect x="2.5" y="1.5" width="3" height="11" rx="1" />
                  <rect x="8.5" y="1.5" width="3" height="11" rx="1" />
                </svg>
              ) : (
                <svg width="22" height="22" viewBox="0 0 14 14" fill="currentColor" className="translate-x-[1px]" aria-hidden="true">
                  <polygon points="3.5,1.5 12,7 3.5,12.5" />
                </svg>
              )}
            </button>

            {/* Thin Seekable Progress Bar + Italic Times */}
            <div className="w-full max-w-2xl flex items-center gap-4 text-lg italic tracking-wider opacity-90">
              <span className="tabular-nums w-12 text-right">{formatTime(currentTime)}</span>
              <div
                role="slider"
                tabIndex={0}
                aria-label="Voice message progress"
                aria-valuemin={0}
                aria-valuemax={Math.round(duration)}
                aria-valuenow={Math.round(currentTime)}
                onClick={handleSeek}
                className="relative flex-1 h-[3px] rounded-full cursor-pointer"
                style={{ backgroundColor: 'rgba(244, 152, 176, 0.28)' }}
              >
                <div
                  className="absolute inset-y-0 left-0 rounded-full"
                  style={{ width: `${progressPct}%`, backgroundColor: '#f498b0' }}
                />
                <div
                  className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full"
                  style={{
                    left: `${progressPct}%`,
                    backgroundColor: '#ffe6ee',
                    boxShadow: '0 0 12px rgba(244, 152, 176, 0.90)',
                  }}
                />
              </div>
              <span className="tabular-nums w-12">{formatTime(duration)}</span>
            </div>

            {isCompleted ? (
              <p
                className="m-0 text-base sm:text-lg italic tracking-wider text-[#f498b0]/90"
                style={{ textShadow: '0 0 16px rgba(244, 152, 176, 0.35)' }}
              >
                Scroll to reveal one last thing.
              </p>
            ) : (
              <button
                type="button"
                onClick={handleSkip}
                className="bg-transparent border-0 p-0 text-base sm:text-lg italic tracking-wider text-[#f498b0]/75 cursor-pointer hover:text-[#f498b0] transition-colors"
              >
                Skip
              </button>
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
              <p
                key={li}
                data-voice-line={`close-${li}`}
                className="text-2xl sm:text-3xl md:text-4xl italic font-normal leading-relaxed m-0"
              >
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
