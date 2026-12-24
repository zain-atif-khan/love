import React, { useState, useEffect, useMemo, useRef } from 'react';
import { MEMORY_ALBUM_CONFIG } from '../../config/memoriesConfig';
import { loadFeatureProgress, saveFeatureProgress } from '../../utils/worldProgressStorage';
import { worldAudio } from '../../audio/worldAudioManager';
import { trackMedia } from '../../audio/temporaryMute';

export function MemoryAlbum({
  experienceId,
  theme,
  config = MEMORY_ALBUM_CONFIG,
  onBack,
}) {
  const pages = config.pages || [];
  const totalPages = pages.length + 1; // +1 for closing page

  const [pageIdx, setPageIdx] = useState(() => {
    const saved = loadFeatureProgress(experienceId, 'album');
    const idx = Number(saved.ids[0]);
    return Number.isInteger(idx) && idx >= 0 && idx < totalPages ? idx : 0;
  });
  const [turning, setTurning] = useState(false);
  const [lightboxPhoto, setLightboxPhoto] = useState(null);
  const videoRef = useRef(null);
  const attachVideo = React.useCallback(video => {
    videoRef.current = video;
    if (!video) return;
    const release = trackMedia(video);
    return () => {
      release();
      videoRef.current = null;
    };
  }, []);
  const prevVolRef = useRef(null);

  const reducedMotion = useMemo(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  useEffect(() => {
    saveFeatureProgress(experienceId, 'album', { ids: [String(pageIdx)], cycle: 1 });
  }, [experienceId, pageIdx]);

  // Ensure any playing video stops and restores music when changing pages or unmounting
  useEffect(() => {
    return () => {
      if (prevVolRef.current !== null) {
        worldAudio.setVolume(prevVolRef.current);
        prevVolRef.current = null;
      }
    };
  }, [pageIdx]);

  const goToPage = (next) => {
    if (turning || next < 0 || next >= totalPages || next === pageIdx) return;
    if (videoRef.current && !videoRef.current.paused) {
      videoRef.current.pause();
    }
    if (reducedMotion) {
      setPageIdx(next);
      return;
    }
    setTurning(true);
    setTimeout(() => {
      setPageIdx(next);
      setTurning(false);
    }, 260);
  };

  // Keyboard arrow navigation
  useEffect(() => {
    const onKey = (e) => {
      if (lightboxPhoto && e.key === 'Escape') {
        setLightboxPhoto(null);
        return;
      }
      if (e.key === 'ArrowRight') goToPage(pageIdx + 1);
      if (e.key === 'ArrowLeft') goToPage(pageIdx - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const handleVideoPlay = () => {
    if (prevVolRef.current === null) prevVolRef.current = worldAudio.getState().volume;
    worldAudio.setVolume(Math.min(0.12, prevVolRef.current));
  };

  const handleVideoPauseOrEnd = () => {
    if (prevVolRef.current !== null) {
      worldAudio.setVolume(prevVolRef.current);
      prevVolRef.current = null;
    }
  };

  const isClosing = pageIdx === pages.length;
  const page = !isClosing ? pages[pageIdx] : null;

  const renderPhotoFrame = (ph, idx, extraClass = '') => (
    <button
      key={idx}
      type="button"
      onClick={() => ph.src && setLightboxPhoto(ph)}
      className={`bg-transparent border p-2 sm:p-3 cursor-pointer flex items-center justify-center overflow-hidden ${extraClass}`}
      style={{
        backgroundColor: '#FFFBF4',
        borderColor: 'rgba(194, 155, 117, 0.42)',
        boxShadow: '0 8px 22px rgba(56, 36, 38, 0.08)',
      }}
      aria-label={ph.alt || ph.label}
    >
      {ph.src ? (
        <img src={ph.src} alt={ph.alt || ph.label} loading="lazy" className="w-full h-full object-contain block" />
      ) : (
        <div
          className="w-full aspect-[4/3] flex items-center justify-center text-sm italic opacity-50"
          style={{ backgroundColor: 'rgba(235, 209, 213, 0.25)', fontFamily: "'Caveat', cursive", color: theme.burgundy }}
        >
          {ph.label || 'Photo Placeholder'}
        </div>
      )}
    </button>
  );

  return (
    <section className="max-w-4xl mx-auto px-5 sm:px-8 py-12 sm:py-16">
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
      </header>

      {/* Open Scrapbook Page */}
      <div
        className="relative min-h-[420px] p-7 sm:p-12 border"
        style={{
          backgroundColor: '#FFFBF4',
          borderColor: 'rgba(194, 155, 117, 0.48)',
          boxShadow: '0 22px 54px rgba(56, 36, 38, 0.11)',
          opacity: turning ? 0 : 1,
          transform: turning ? 'perspective(1200px) rotateY(-8deg)' : 'perspective(1200px) rotateY(0deg)',
          transition: reducedMotion ? 'none' : 'opacity 0.25s ease, transform 0.3s ease',
        }}
      >
        {isClosing ? (
          <div className="min-h-[320px] flex flex-col items-center justify-center text-center gap-4">
            {(config.closingLines || []).map((line, i) => (
              <p
                key={i}
                className="text-2xl sm:text-3xl m-0 leading-relaxed"
                style={{ fontFamily: "'Caveat', cursive", color: theme.burgundy }}
              >
                {line}
              </p>
            ))}
          </div>
        ) : (
          <div>
            <p className="text-xs uppercase tracking-[0.2em] m-0 mb-2 opacity-50" style={{ color: theme.gold }}>
              {page.date}
            </p>
            <h2
              className="text-3xl font-normal m-0 mb-6"
              style={{ fontFamily: "'Instrument Serif', Georgia, serif", color: theme.burgundy }}
            >
              {page.title}
            </h2>

            {page.layout === 'F' ? (
              <div className="space-y-4">
                {page.videoUrl ? (
                  <video
                    ref={attachVideo}
                    src={page.videoUrl}
                    poster={page.posterUrl || undefined}
                    controls
                    onPlay={handleVideoPlay}
                    onPause={handleVideoPauseOrEnd}
                    onEnded={handleVideoPauseOrEnd}
                    className="w-full max-h-[360px] bg-[#000000]"
                  />
                ) : (
                  <div
                    className="w-full aspect-video border flex items-center justify-center text-sm italic opacity-55"
                    style={{ backgroundColor: 'rgba(235, 209, 213, 0.22)', borderColor: 'rgba(194, 155, 117, 0.35)' }}
                  >
                    Optional short video memory placeholder
                  </div>
                )}
              </div>
            ) : page.layout === 'B' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {(page.photos || []).map((ph, idx) => renderPhotoFrame(ph, idx))}
              </div>
            ) : page.layout === 'E' ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                {(page.photos || []).map((ph, idx) =>
                  renderPhotoFrame(ph, idx, idx % 2 === 1 ? 'sm:rotate-2' : 'sm:-rotate-1')
                )}
              </div>
            ) : (
              <div className="max-w-lg mx-auto">
                {(page.photos || []).slice(0, 1).map((ph, idx) => renderPhotoFrame(ph, idx))}
              </div>
            )}

            <p
              className="text-2xl leading-snug mt-7 m-0 text-center"
              style={{ fontFamily: "'Caveat', cursive", color: theme.brown }}
            >
              {page.caption}
            </p>
          </div>
        )}
      </div>

      {/* Page Controls */}
      <div className="flex items-center justify-between mt-7 text-sm">
        <button
          type="button"
          onClick={() => goToPage(pageIdx - 1)}
          disabled={pageIdx === 0 || turning}
          className="bg-transparent border-0 p-0 cursor-pointer disabled:opacity-30 disabled:cursor-default"
          style={{ color: theme.burgundy }}
        >
          ← Previous
        </button>

        <div className="flex items-center gap-4 text-xs opacity-60 tabular-nums">
          <span>
            {pageIdx + 1} / {totalPages}
          </span>
          {pageIdx > 0 && (
            <button
              type="button"
              onClick={() => goToPage(0)}
              className="bg-transparent border-0 p-0 cursor-pointer underline underline-offset-4"
              style={{ color: theme.brown }}
            >
              First page
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => goToPage(pageIdx + 1)}
          disabled={pageIdx === totalPages - 1 || turning}
          className="bg-transparent border-0 p-0 cursor-pointer disabled:opacity-30 disabled:cursor-default"
          style={{ color: theme.burgundy }}
        >
          Next →
        </button>
      </div>

      {/* Accessible Lightbox */}
      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-50 bg-[#000000]/90 flex items-center justify-center p-6"
          onClick={() => setLightboxPhoto(null)}
        >
          <img
            src={lightboxPhoto.src}
            alt={lightboxPhoto.alt || lightboxPhoto.label}
            className="max-w-full max-h-[85vh] object-contain"
          />
        </div>
      )}
    </section>
  );
}
