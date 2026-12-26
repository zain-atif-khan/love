import React, { useState, useEffect, useMemo } from 'react';
import { SOUNDTRACK_CONFIG } from '../../config/memoriesConfig';
import { worldAudio } from '../../audio/worldAudioManager';
import { loadFeatureProgress, saveFeatureProgress } from '../../utils/worldProgressStorage';

function formatTime(sec) {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function SoundtrackOfUs({
  experienceId,
  theme = { burgundy: '#f498b0', gold: '#d4ac86', brown: '#e8d8d0' },
  config = SOUNDTRACK_CONFIG,
  onSelectSong,
  onBack,
}) {
  const tracks = config.tracks || [];
  const [selectedId, setSelectedId] = useState(() => {
    const saved = loadFeatureProgress(experienceId, 'soundtrack');
    return saved.ids[0] || tracks[0]?.id || null;
  });
  const [audioState, setAudioState] = useState(() => worldAudio.getState());
  const [needsGesture, setNeedsGesture] = useState(false);

  const reducedMotion = useMemo(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  useEffect(() => {
    return worldAudio.subscribe(setAudioState);
  }, []);

  useEffect(() => {
    if (selectedId) {
      saveFeatureProgress(experienceId, 'soundtrack', { ids: [selectedId], cycle: 1 });
    }
  }, [experienceId, selectedId]);

  const currentIdx = Math.max(0, tracks.findIndex((t) => t.id === selectedId));
  const current = tracks[currentIdx] || tracks[0];

  const handleSelect = async (track) => {
    setSelectedId(track.id);
    if (onSelectSong) onSelectSong(track);
    if (track.audioUrl) {
      worldAudio.init({ audioUrl: track.audioUrl, repeat: audioState.repeat, volume: audioState.volume });
      const res = await worldAudio.play();
      setNeedsGesture(!res.ok && res.reason === 'AUTOPLAY_BLOCKED');
    } else {
      setNeedsGesture(false);
    }
  };

  const handleTogglePlay = async () => {
    if (!current?.audioUrl) return;
    if (audioState.isPlaying) {
      worldAudio.pause();
    } else {
      worldAudio.init({ audioUrl: current.audioUrl, repeat: audioState.repeat, volume: audioState.volume });
      const res = await worldAudio.play();
      setNeedsGesture(!res.ok && res.reason === 'AUTOPLAY_BLOCKED');
    }
  };

  const handlePrev = () => {
    if (tracks.length === 0) return;
    handleSelect(tracks[(currentIdx - 1 + tracks.length) % tracks.length]);
  };

  const handleNext = () => {
    if (tracks.length === 0) return;
    handleSelect(tracks[(currentIdx + 1) % tracks.length]);
  };

  const pct = audioState.duration > 0 ? (audioState.currentTime / audioState.duration) * 100 : 0;
  const isSpinning = audioState.isPlaying && current?.audioUrl && worldAudio.url === current.audioUrl;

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

      {/* Primary Vinyl Record & Sleeve Presentation */}
      {current && (
        <div
          className="grid grid-cols-1 md:grid-cols-12 gap-10 items-center pb-14 border-b"
          style={{ borderColor: 'rgba(194, 155, 117, 0.32)' }}
        >
          <div className="md:col-span-6 flex items-center justify-center relative py-4">
            {/* Vinyl Record sliding gently behind/beside sleeve */}
            <div className="relative w-56 h-56 sm:w-64 sm:h-64 flex items-center">
              <div
                className="absolute right-0 w-44 h-44 sm:w-52 sm:h-52 rounded-full flex items-center justify-center"
                style={{
                  background:
                    'repeating-radial-gradient(circle, #2a1c1e 0px, #2a1c1e 2px, #1e1315 3px, #1e1315 5px)',
                  boxShadow: '0 14px 36px rgba(56, 36, 38, 0.22)',
                  transform: 'translateX(28%)',
                  animation: isSpinning && !reducedMotion ? 'spin 9s linear infinite' : 'none',
                }}
                aria-hidden="true"
              >
                <div
                  className="w-16 h-16 rounded-full flex items-center justify-center border"
                  style={{ backgroundColor: theme.burgundy, borderColor: 'rgba(250, 245, 237, 0.35)' }}
                >
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: theme.ivory }} />
                </div>
              </div>

              {/* Sleeve Artwork */}
              <div
                className="relative z-10 w-48 h-48 sm:w-56 sm:h-56 border flex items-center justify-center overflow-hidden"
                style={{
                  backgroundColor: '#F3E8DC',
                  borderColor: 'rgba(194, 155, 117, 0.5)',
                  boxShadow: '0 18px 40px rgba(56, 36, 38, 0.16)',
                }}
              >
                {current.artworkUrl ? (
                  <img src={current.artworkUrl} alt={current.title} className="w-full h-full object-cover" />
                ) : (
                  <span
                    className="text-5xl opacity-70"
                    style={{ fontFamily: "'Instrument Serif', serif", color: theme.burgundy }}
                  >
                    ♪
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Track Details & Controls */}
          <div className="md:col-span-6 text-center md:text-left">
            {current.occasion && (
              <p className="text-xs uppercase tracking-[0.2em] m-0 mb-2 opacity-55" style={{ color: theme.gold }}>
                {current.occasion}
                {current.date ? ` · ${current.date}` : ''}
              </p>
            )}
            <h2
              className="text-3xl sm:text-4xl font-normal m-0 mb-1"
              style={{ fontFamily: "'Instrument Serif', Georgia, serif", color: theme.burgundy }}
            >
              {current.title}
            </h2>
            <p className="text-sm m-0 mb-5 opacity-65">{current.artist}</p>

            <p
              className="text-2xl leading-snug m-0 mb-7"
              style={{ fontFamily: "'Caveat', cursive", color: theme.brown }}
            >
              “{current.memory}”
            </p>

            {/* Thin Seek Bar */}
            <div
              className="w-full h-[3px] cursor-pointer overflow-hidden mb-4"
              style={{ backgroundColor: 'rgba(56, 36, 38, 0.14)' }}
              onClick={(e) => {
                if (!audioState.duration) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                worldAudio.seek(ratio * audioState.duration);
              }}
            >
              <div className="h-full" style={{ width: `${pct}%`, backgroundColor: theme.burgundy }} />
            </div>

            <div className="flex flex-wrap items-center justify-center md:justify-between gap-4 text-xs">
              <div className="flex items-center gap-5">
                <button type="button" onClick={handlePrev} className="bg-transparent border-0 p-0 cursor-pointer opacity-65 hover:opacity-100" style={{ color: theme.brown }}>
                  Prev
                </button>
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  disabled={!current.audioUrl}
                  className="bg-transparent border-0 border-b border-[#79263C]/55 pb-0.5 cursor-pointer disabled:opacity-40 disabled:cursor-default"
                  style={{ color: theme.burgundy }}
                >
                  {!current.audioUrl
                    ? 'Audio pending'
                    : needsGesture
                    ? 'Play our song'
                    : isSpinning
                    ? 'Pause'
                    : 'Play'}
                </button>
                <button type="button" onClick={handleNext} className="bg-transparent border-0 p-0 cursor-pointer opacity-65 hover:opacity-100" style={{ color: theme.brown }}>
                  Next
                </button>
                <button
                  type="button"
                  onClick={() => worldAudio.setRepeat(!audioState.repeat)}
                  className="bg-transparent border-0 p-0 cursor-pointer"
                  style={{ color: theme.brown, opacity: audioState.repeat ? 0.9 : 0.4 }}
                >
                  Repeat {audioState.repeat ? 'on' : 'off'}
                </button>
              </div>
              <span className="opacity-55 tabular-nums">
                {formatTime(audioState.currentTime)} / {formatTime(audioState.duration)}
              </span>
            </div>

            {current.externalUrl && (
              <a
                href={current.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block mt-4 text-xs underline underline-offset-4 opacity-70 hover:opacity-100"
                style={{ color: theme.burgundy }}
              >
                Open in music service
              </a>
            )}
          </div>
        </div>
      )}

      {/* Personalized Playlist */}
      <div className="pt-10 space-y-1">
        {tracks.map((track, i) => {
          const active = track.id === current?.id;
          return (
            <button
              key={track.id}
              type="button"
              onClick={() => handleSelect(track)}
              className="w-full bg-transparent border-0 border-b py-4 px-2 flex items-baseline justify-between gap-4 text-left cursor-pointer transition-opacity hover:opacity-100"
              style={{
                borderColor: 'rgba(194, 155, 117, 0.25)',
                opacity: active ? 1 : 0.72,
              }}
            >
              <div className="flex items-baseline gap-4 min-w-0">
                <span className="text-xs opacity-45 tabular-nums">{String(i + 1).padStart(2, '0')}</span>
                <span
                  className="text-xl sm:text-2xl truncate"
                  style={{
                    fontFamily: "'Instrument Serif', Georgia, serif",
                    color: active ? theme.burgundy : theme.brown,
                  }}
                >
                  {track.title}
                </span>
              </div>
              <span className="text-xs opacity-55 shrink-0">{track.artist}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
