import React, { useEffect, useState, useMemo, useRef } from 'react';
import { OUR_LITTLE_WORLD_CONFIG, TWO_LIVES_CONFIG } from '../config/memoriesConfig';
import { calculateRelationshipDuration } from '../utils/relationshipDuration';
import { worldAudio } from '../audio/worldAudioManager';
import { SecretHearts } from './world/SecretHearts';
import { OpenWhenLetters } from './world/OpenWhenLetters';
import { ReasonsJar } from './world/ReasonsJar';
import { SoundtrackOfUs } from './world/SoundtrackOfUs';
import { FavouritePlaces } from './world/FavouritePlaces';
import { MemoryAlbum } from './world/MemoryAlbum';
import { RelationshipQuiz } from './world/RelationshipQuiz';
import { WhoIsMoreLikelyTo } from './world/WhoIsMoreLikelyTo';
import { OurFutureBucketList } from './world/OurFutureBucketList';
import { OurSpecialDates } from './world/OurSpecialDates';
import { FutureLetter } from './world/FutureLetter';

function pad2(n) {
  return String(n).padStart(2, '0');
}

function formatTime(sec) {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${pad2(s)}`;
}

const DISCOVERY_ITEMS = [
  { id: 'secret-hearts', title: 'Secret Hearts', note: 'Tap to fill & reveal', style: 'hearts' },
  { id: 'soundtrack', title: 'The Soundtrack of Us', note: 'Songs that hold us', style: 'vinyl' },
  { id: 'places', title: 'Our Favourite Places', note: 'Where we have been', style: 'place' },
  { id: 'album', title: 'Our Memory Album', note: 'Moments kept close', style: 'album' },
  { id: 'open-when', title: 'Open When You Need Me', note: 'Sealed for the right day', style: 'envelope' },
  { id: 'reasons', title: 'Reasons Why I Love You', note: 'Folded little notes', style: 'notes' },
  { id: 'quiz', title: 'How Well Do You Know Me?', note: 'A little quiz for us', style: 'quiz' },
  { id: 'likely-to', title: 'Who Is More Likely To?', note: 'Play together', style: 'likely' },
  { id: 'bucket-list', title: 'Our Future Bucket List', note: 'Dreams to check off', style: 'checklist' },
  { id: 'special-dates', title: 'Our Special Dates', note: 'Days worth counting', style: 'calendar' },
  { id: 'future-letter', title: 'Letter to Our Future Selves', note: 'A sealed time capsule', style: 'capsule' },
];

export function OurLittleWorld({ config = OUR_LITTLE_WORLD_CONFIG, onBackToStory }) {
  const { theme, primarySong } = config;
  const firstName = TWO_LIVES_CONFIG.firstName || 'A';
  const secondName = TWO_LIVES_CONFIG.secondName || 'B';
  const initials = `${(TWO_LIVES_CONFIG.firstInitial || firstName[0]).toUpperCase()} & ${(TWO_LIVES_CONFIG.secondInitial || secondName[0]).toUpperCase()}`;

  const [menuOpen, setMenuOpen] = useState(false);
  const [activeView, setActiveView] = useState('home'); // 'home' | 'secret-hearts' | 'open-when' | 'reasons'
  const [entered, setEntered] = useState(false);
  const [duration, setDuration] = useState(() => calculateRelationshipDuration(config.relationshipStartDate));
  const [audioState, setAudioState] = useState(() => worldAudio.getState());
  const [currentSong, setCurrentSong] = useState(primarySong);
  const [needsGesture, setNeedsGesture] = useState(false);
  const heartRef = useRef(null);

  const reducedMotion = useMemo(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  // Gentle entrance reveal
  useEffect(() => {
    if (reducedMotion) {
      setEntered(true);
      return;
    }
    const id = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(id);
  }, [reducedMotion]);

  // Live calendar-aware relationship counter (recalculates from Date.now() every second & on tab focus)
  useEffect(() => {
    const tick = () => setDuration(calculateRelationshipDuration(config.relationshipStartDate));
    tick();
    const timer = setInterval(tick, 1000);
    const onVis = () => {
      if (document.visibilityState === 'visible') tick();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [config.relationshipStartDate]);

  // Initialize shared persistent Our Little World audio controller
  useEffect(() => {
    const unsub = worldAudio.subscribe(setAudioState);
    if (primarySong?.audioUrl) {
      worldAudio.init({
        audioUrl: primarySong.audioUrl,
        repeat: primarySong.defaultRepeat ?? true,
        volume: primarySong.defaultVolume ?? 0.65,
      });
    }
    return () => unsub();
  }, [primarySong?.audioUrl, primarySong?.defaultRepeat, primarySong?.defaultVolume]);

  const handleTogglePlay = async () => {
    if (!primarySong?.audioUrl) return;
    if (audioState.isPlaying) {
      worldAudio.pause();
    } else {
      const res = await worldAudio.play();
      setNeedsGesture(!res.ok && res.reason === 'AUTOPLAY_BLOCKED');
    }
  };

  const handleReplay = () => {
    worldAudio.stop();
    setMenuOpen(false);
    if (onBackToStory) onBackToStory();
  };

  const openView = (viewId) => {
    setActiveView(viewId);
    setMenuOpen(false);
    const el = document.querySelector('[data-section="our-little-world"]');
    if (el) el.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
  };

  const scrollToTop = () => {
    openView('home');
  };

  const progressPct = audioState.duration > 0 ? (audioState.currentTime / audioState.duration) * 100 : 0;

  return (
    <div
      data-section="our-little-world"
      className="fixed inset-0 w-screen h-screen overflow-y-auto overflow-x-hidden select-text"
      style={{
        backgroundColor: theme.ivory,
        color: theme.brown,
        fontFamily: "'Manrope', system-ui, sans-serif",
        backgroundImage:
          'radial-gradient(rgba(121, 38, 60, 0.03) 1px, transparent 0)',
        backgroundSize: '28px 28px',
      }}
    >
      {/* Minimal Editorial Header */}
      <header
        className="sticky top-0 z-30 w-full backdrop-blur-sm border-b"
        style={{
          backgroundColor: 'rgba(250, 245, 237, 0.90)',
          borderColor: 'rgba(194, 155, 117, 0.28)',
        }}
      >
        <div className="max-w-5xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
          <button
            type="button"
            onClick={scrollToTop}
            className="bg-transparent border-0 p-0 cursor-pointer text-xl sm:text-2xl tracking-tight"
            style={{
              fontFamily: "'Instrument Serif', Georgia, serif",
              color: theme.burgundy,
            }}
          >
            {config.title}
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-expanded={menuOpen}
            aria-label="Toggle navigation menu"
            className="bg-transparent border-0 p-2 cursor-pointer text-sm tracking-wide transition-opacity hover:opacity-70"
            style={{ color: theme.brown }}
          >
            {menuOpen ? 'Close' : 'Menu'}
          </button>
        </div>

        {/* Minimal Navigation Drawer */}
        {menuOpen && (
          <nav
            aria-label="Our Little World sections"
            className="w-full border-t"
            style={{
              backgroundColor: theme.ivory,
              borderColor: 'rgba(194, 155, 117, 0.24)',
            }}
          >
            <div className="max-w-5xl mx-auto px-5 sm:px-8 py-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {(config.navigationGroups || []).map((group) => (
                <div key={group.label}>
                  <p
                    className="text-xs uppercase tracking-[0.18em] mb-3"
                    style={{ color: theme.gold }}
                  >
                    {group.label}
                  </p>
                  <ul className="list-none m-0 p-0 space-y-2.5">
                    {group.items.map((item) => (
                      <li key={item.id}>
                        {item.active ? (
                          <button
                            type="button"
                            onClick={() => openView(item.id === 'time-together' ? 'home' : item.id)}
                            className={`bg-transparent border-0 p-0 text-sm cursor-pointer ${
                              (item.id === 'time-together' && activeView === 'home') || activeView === item.id
                                ? 'underline underline-offset-4'
                                : 'hover:opacity-70'
                            }`}
                            style={{ color: theme.burgundy }}
                          >
                            {item.label}
                          </button>
                        ) : (
                          <span
                            className="text-sm opacity-45"
                            title="Coming in a later phase"
                          >
                            {item.label}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <div
              className="max-w-5xl mx-auto px-5 sm:px-8 py-4 border-t flex items-center justify-between"
              style={{ borderColor: 'rgba(194, 155, 117, 0.20)' }}
            >
              <span className="text-xs opacity-55" style={{ fontFamily: "'Caveat', cursive", fontSize: '1rem' }}>
                {initials}
              </span>
              <button
                type="button"
                onClick={handleReplay}
                className="bg-transparent border-0 p-0 text-sm cursor-pointer hover:opacity-70 transition-opacity"
                style={{ color: theme.burgundy }}
              >
                Replay Our Story
              </button>
            </div>
          </nav>
        )}
      </header>

      {/* Main Content */}
      {activeView === 'secret-hearts' && (
        <SecretHearts
          experienceId={config.experienceId}
          theme={theme}
          onBack={() => openView('home')}
        />
      )}

      {activeView === 'open-when' && (
        <OpenWhenLetters
          experienceId={config.experienceId}
          theme={theme}
          onBack={() => openView('home')}
        />
      )}

      {activeView === 'reasons' && (
        <ReasonsJar
          experienceId={config.experienceId}
          theme={theme}
          onBack={() => openView('home')}
        />
      )}

      {activeView === 'soundtrack' && (
        <SoundtrackOfUs
          experienceId={config.experienceId}
          theme={theme}
          onSelectSong={(track) => setCurrentSong({ ...primarySong, ...track })}
          onBack={() => openView('home')}
        />
      )}

      {activeView === 'places' && (
        <FavouritePlaces
          theme={theme}
          onBack={() => openView('home')}
        />
      )}

      {activeView === 'album' && (
        <MemoryAlbum
          experienceId={config.experienceId}
          theme={theme}
          onBack={() => openView('home')}
        />
      )}

      {activeView === 'quiz' && (
        <RelationshipQuiz
          theme={theme}
          onBack={() => openView('home')}
        />
      )}

      {activeView === 'likely-to' && (
        <WhoIsMoreLikelyTo
          theme={theme}
          onBack={() => openView('home')}
        />
      )}

      {activeView === 'bucket-list' && (
        <OurFutureBucketList
          experienceId={config.experienceId}
          theme={theme}
          onBack={() => openView('home')}
        />
      )}

      {activeView === 'special-dates' && (
        <OurSpecialDates
          experienceId={config.experienceId}
          theme={theme}
          onBack={() => openView('home')}
        />
      )}

      {activeView === 'future-letter' && (
        <FutureLetter
          theme={theme}
          onBack={() => openView('home')}
        />
      )}

      {activeView === 'home' && (
      <main className="max-w-5xl mx-auto px-5 sm:px-8">
        {/* HERO — Our Time Together & Live Relationship Duration Counter */}
        <section
          className="pt-14 sm:pt-20 md:pt-24 pb-16 sm:pb-20 text-center flex flex-col items-center"
          style={{
            opacity: entered ? 1 : 0,
            transform: entered ? 'translateY(0)' : 'translateY(10px)',
            transition: reducedMotion ? 'none' : 'opacity 0.9s ease, transform 0.9s ease',
          }}
        >
          {/* Delicate Hand-Drawn Burgundy Heart */}
          <svg
            ref={heartRef}
            width="46"
            height="42"
            viewBox="0 0 46 42"
            fill="none"
            className="mb-6"
            aria-hidden="true"
          >
            <path
              d="M23 38 C23 38 4 26.2 4 13.8 C4 7.8 8.8 3.5 14.3 3.5 C18.1 3.5 21.4 5.6 23 8.8 C24.6 5.6 27.9 3.5 31.7 3.5 C37.2 3.5 42 7.8 42 13.8 C42 26.2 23 38 23 38 Z"
              stroke={theme.burgundy}
              strokeWidth="1.25"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{
                strokeDasharray: 140,
                strokeDashoffset: entered ? 0 : 140,
                transition: reducedMotion ? 'none' : 'stroke-dashoffset 1.6s ease',
              }}
            />
          </svg>

          <p
            className="text-lg sm:text-xl mb-3 tracking-wide opacity-75"
            style={{ fontFamily: "'Caveat', cursive", color: theme.burgundy }}
          >
            {initials}
          </p>

          <h1
            className="text-4xl sm:text-5xl md:text-6xl font-normal m-0 mb-3 leading-tight"
            style={{
              fontFamily: "'Instrument Serif', Georgia, serif",
              color: theme.burgundy,
            }}
          >
            {config.heroHeading}
          </h1>

          <p
            className="text-base sm:text-lg m-0 mb-12 max-w-md opacity-80"
            style={{ color: theme.brown }}
          >
            {config.heroSubtext}
          </p>

          {/* Live Relationship Counter */}
          {config.isPlaceholderDate && (
            <p className="text-[11px] uppercase tracking-[0.16em] mb-5 opacity-45">
              Development placeholder date — update in memoriesConfig.js
            </p>
          )}

          <div
            className="w-full max-w-3xl border-y py-8 sm:py-10"
            style={{ borderColor: 'rgba(194, 155, 117, 0.35)' }}
          >
            {/* Mobile: Years & Months above Days/Hours/Minutes/Seconds; Desktop: single editorial row */}
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-y-6 sm:gap-y-0 gap-x-4 items-baseline">
              {[
                { label: 'Years', value: duration.years, big: true },
                { label: 'Months', value: duration.months, big: true },
                { label: 'Days', value: duration.days, big: false },
                { label: 'Hours', value: pad2(duration.hours), big: false },
                { label: 'Minutes', value: pad2(duration.minutes), big: false },
                { label: 'Seconds', value: pad2(duration.seconds), big: false },
              ].map((unit) => (
                <div key={unit.label} className="flex flex-col items-center">
                  <span
                    className={`${unit.big ? 'text-5xl sm:text-5xl md:text-6xl' : 'text-3xl sm:text-4xl md:text-5xl'} font-normal leading-none`}
                    style={{
                      fontFamily: "'Instrument Serif', Georgia, serif",
                      color: theme.burgundy,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {unit.value}
                  </span>
                  <span className="text-[11px] uppercase tracking-[0.2em] mt-2 opacity-60">
                    {unit.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <p
            className="text-2xl sm:text-3xl mt-10 m-0"
            style={{
              fontFamily: "'Caveat', cursive",
              color: theme.burgundy,
            }}
          >
            {config.counterClosing}
          </p>
        </section>

        {/* OUR SONG — Minimal Persistent Music Player */}
        <section className="py-10 sm:py-14 flex justify-center">
          <div
            className="w-full max-w-xl p-6 sm:p-8 border"
            style={{
              backgroundColor: 'rgba(235, 209, 213, 0.22)',
              borderColor: 'rgba(194, 155, 117, 0.32)',
            }}
          >
            <p
              className="text-xs uppercase tracking-[0.2em] m-0 mb-5 opacity-70"
              style={{ color: theme.burgundy }}
            >
              {primarySong.heading}
            </p>

            <div className="flex items-center gap-5">
              {/* Artwork */}
              <div
                className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 border flex items-center justify-center overflow-hidden"
                style={{
                  backgroundColor: 'rgba(121, 38, 60, 0.06)',
                  borderColor: 'rgba(194, 155, 117, 0.32)',
                }}
              >
                {primarySong.artworkUrl ? (
                  <img src={primarySong.artworkUrl} alt={primarySong.title} className="w-full h-full object-cover" />
                ) : (
                  <span className="text-2xl" style={{ fontFamily: "'Instrument Serif', serif", color: theme.burgundy }}>
                    ♪
                  </span>
                )}
              </div>

              {/* Metadata & Controls */}
              <div className="flex-1 min-w-0">
                <p
                  className="text-xl sm:text-2xl m-0 truncate"
                  style={{ fontFamily: "'Instrument Serif', Georgia, serif", color: theme.brown }}
                >
                  {primarySong.title}
                </p>
                <p className="text-xs sm:text-sm m-0 mt-0.5 opacity-65 truncate">
                  {primarySong.artist}
                </p>

                {/* Thin Progress Bar */}
                <div
                  className="w-full h-[2px] mt-4 overflow-hidden"
                  style={{ backgroundColor: 'rgba(56, 36, 38, 0.14)' }}
                >
                  <div
                    className="h-full transition-all duration-200"
                    style={{ width: `${progressPct}%`, backgroundColor: theme.burgundy }}
                  />
                </div>

                <div className="flex items-center justify-between mt-3 text-xs">
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={handleTogglePlay}
                      disabled={!primarySong.audioUrl}
                      className="bg-transparent border-0 p-0 cursor-pointer disabled:opacity-40 disabled:cursor-default tracking-wide"
                      style={{ color: theme.burgundy }}
                    >
                      {!primarySong.audioUrl
                        ? 'Audio file pending'
                        : needsGesture
                        ? 'Play our song'
                        : audioState.isPlaying
                        ? 'Pause'
                        : 'Play'}
                    </button>

                    <button
                      type="button"
                      onClick={() => worldAudio.setRepeat(!audioState.repeat)}
                      className="bg-transparent border-0 p-0 cursor-pointer tracking-wide transition-opacity"
                      style={{
                        color: theme.brown,
                        opacity: audioState.repeat ? 0.9 : 0.4,
                      }}
                    >
                      Repeat {audioState.repeat ? 'on' : 'off'}
                    </button>
                  </div>

                  <span className="opacity-55 tabular-nums">
                    {formatTime(audioState.currentTime)} / {formatTime(audioState.duration)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FEATURE DISCOVERY AREA — "A little more of us." */}
        <section className="py-16 sm:py-24">
          <div className="text-center mb-14">
            <h2
              className="text-3xl sm:text-4xl md:text-5xl font-normal m-0"
              style={{
                fontFamily: "'Instrument Serif', Georgia, serif",
                color: theme.burgundy,
              }}
            >
              A little more of us.
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-12">
            {DISCOVERY_ITEMS.map((item, idx) => (
              <div
                key={item.id}
                className="flex flex-col items-start border-b pb-6"
                style={{ borderColor: 'rgba(194, 155, 117, 0.30)' }}
              >
                <span
                  className="text-xs tracking-[0.2em] mb-3 opacity-50 tabular-nums"
                  style={{ color: theme.gold }}
                >
                  {pad2(idx + 1)}
                </span>

                {/* Subtle varied editorial motif per future feature */}
                {item.style === 'hearts' && (
                  <div className="flex gap-2 mb-3" aria-hidden="true">
                    {[0, 1, 2].map((h) => (
                      <svg key={h} width="18" height="16" viewBox="0 0 24 22" fill="none">
                        <path
                          d="M12 20 C12 20 2 13.5 2 7 C2 3.8 4.6 1.5 7.5 1.5 C9.5 1.5 11.2 2.6 12 4.3 C12.8 2.6 14.5 1.5 16.5 1.5 C19.4 1.5 22 3.8 22 7 C22 13.5 12 20 12 20 Z"
                          stroke={theme.burgundy}
                          strokeWidth="1.2"
                        />
                      </svg>
                    ))}
                  </div>
                )}

                {item.style === 'likely' && (
                  <p
                    className="text-xl mb-2 m-0 opacity-75"
                    style={{ fontFamily: "'Caveat', cursive", color: theme.burgundy }}
                  >
                    {firstName} or {secondName}?
                  </p>
                )}

                {item.style === 'envelope' && (
                  <div
                    className="w-12 h-8 border mb-3 relative"
                    style={{ borderColor: theme.gold, backgroundColor: 'rgba(235, 209, 213, 0.35)' }}
                    aria-hidden="true"
                  >
                    <div
                      className="absolute inset-x-0 top-0 h-4 border-b"
                      style={{ borderColor: theme.gold, clipPath: 'polygon(0 0, 100% 0, 50% 100%)' }}
                    />
                  </div>
                )}

                <h3
                  className="text-2xl font-normal m-0 mb-1"
                  style={{
                    fontFamily: "'Instrument Serif', Georgia, serif",
                    color: theme.brown,
                  }}
                >
                  {['secret-hearts', 'open-when', 'reasons', 'soundtrack', 'places', 'album', 'quiz', 'likely-to', 'bucket-list', 'special-dates', 'future-letter'].includes(item.id) ? (
                    <button
                      type="button"
                      onClick={() => openView(item.id)}
                      className="bg-transparent border-0 p-0 text-left cursor-pointer hover:opacity-75 transition-opacity"
                      style={{ font: 'inherit', color: theme.burgundy }}
                    >
                      {item.title}
                    </button>
                  ) : (
                    item.title
                  )}
                </h3>
                <p className="text-sm m-0 opacity-60">{item.note}</p>
              </div>
            ))}
          </div>
        </section>

        {/* HOMEPAGE CLOSING */}
        <footer className="py-16 sm:py-20 text-center flex flex-col items-center gap-6">
          <p
            className="text-2xl sm:text-3xl m-0"
            style={{ fontFamily: "'Caveat', cursive", color: theme.burgundy }}
          >
            {config.closingSignature}
          </p>
          <button
            type="button"
            onClick={handleReplay}
            className="bg-transparent border-0 p-0 text-sm tracking-wide cursor-pointer opacity-60 hover:opacity-100 transition-opacity"
            style={{ color: theme.brown }}
          >
            Replay Our Story
          </button>
        </footer>
      </main>
      )}
    </div>
  );
}
