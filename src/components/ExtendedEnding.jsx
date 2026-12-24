import React, { useRef, useEffect, useState, useMemo, useCallback } from 'react';
import gsap from 'gsap';
import { MasterRoseExperience } from '../scene/MasterRoseExperience';
import { UniverseOfMemories } from './UniverseOfMemories';
import { TwoLivesOneStory } from './TwoLivesOneStory';
import { VoiceConfession } from './VoiceConfession';
import { TypographicBouquet143 } from './TypographicBouquet143';
import { FinalProposalSection } from './FinalProposalSection';
import { OurStoryEnding } from './OurStoryEnding';
import { soundtrack } from '../audio/soundtrackManager';

const WAITING_WORDS = ["Because", "the", "beautiful", "things", "take", "time."];

export function ExtendedEnding({
  isMobile = false,
  isPortrait = false,
  onReplay,
  onExploreWorld,
}) {
  const containerRef = useRef(null);
  const scrollTrackRef = useRef(null);
  const letterSectionRef = useRef(null);
  const oneMoreScrollRef = useRef(null);
  const roseSectionRef = useRef(null);
  const finaleTimelineRef = useRef(null);
  const hasTriggeredFinaleRef = useRef(false);
  const isPinnedRef = useRef(false);

  // Scroll Progress State: 0.0 to 1.0 based on real vertical document scroll
  const [scrollProgress, setScrollProgress] = useState(0);
  const [oneMoreScrollOpacity, setOneMoreScrollOpacity] = useState(0);

  // Finale State: controlled by continuous automatic GSAP timeline once triggered
  const [finalePhase, setFinalePhase] = useState('IDLE'); // 'IDLE' | 'WAITING' | 'DISSOLVING' | 'COUNTDOWN' | 'ROSE_FORMING' | 'ROSE_SETTLED'
  const [waitTextOpacity, setWaitTextOpacity] = useState(0);
  const [sentenceWordIndex, setSentenceWordIndex] = useState(0);
  const [sentenceOpacity, setSentenceOpacity] = useState(0);
  const [isDissolving, setIsDissolving] = useState(false);
  const [dissolveBlur, setDissolveBlur] = useState(0);
  const [countdownNum, setCountdownNum] = useState(null);
  const [countdownScale, setCountdownScale] = useState(0.9);
  const [countdownOpacity, setCountdownOpacity] = useState(0);
  const [isPinned, setIsPinned] = useState(false);
  const [roseFormationProgress, setRoseFormationProgress] = useState(0);
  const [roseCanvasOpacity, setRoseCanvasOpacity] = useState(0);
  const [showStoryEnding, setShowStoryEnding] = useState(false);

  // Keep ref in sync with React state for zero-stale-closure scroll handlers
  useEffect(() => {
    isPinnedRef.current = isPinned;
  }, [isPinned]);

  // Dissolution stardust particles generated once
  const stardustSparks = useMemo(() => {
    const sparks = [];
    for (let i = 0; i < 45; i++) {
      sparks.push({
        id: i,
        x: (Math.random() - 0.5) * 420,
        y: (Math.random() - 0.5) * 120,
        dx: (Math.random() - 0.5) * 160,
        dy: -40 - Math.random() * 80,
        size: 1.5 + Math.random() * 2.5,
        opacity: 0.5 + Math.random() * 0.5,
      });
    }
    return sparks;
  }, []);

  // Cleanup timeline on unmount
  useEffect(() => {
    return () => {
      if (finaleTimelineRef.current) {
        finaleTimelineRef.current.kill();
        finaleTimelineRef.current = null;
      }
    };
  }, []);

  // Master Function: Starts the Automatic Pinned Sequence inside the Rose Section
  // WAITING MESSAGE -> MESSAGE DISSOLVES -> COUNTDOWN (3, 2, 1, 0) -> ROSE FORMATION -> UNPIN
  const startAutomaticFinale = useCallback(() => {
    if (hasTriggeredFinaleRef.current) return;
    hasTriggeredFinaleRef.current = true;

    const track = scrollTrackRef.current;
    const roseSection = roseSectionRef.current;

    // Snap cleanly to the independent Rose Section so the letter is 100% above and outside the viewport
    if (track && roseSection) {
      track.scrollTop = roseSection.offsetTop;
    }

    // Pin viewport for the countdown & rose formation duration
    isPinnedRef.current = true;
    setIsPinned(true);
    setOneMoreScrollOpacity(0);
    setFinalePhase('WAITING');

    // Audio hush during intimate waiting message
    soundtrack.setReadingVolume(0.24, 1.5);

    const tl = gsap.timeline({
      onComplete: () => {
        isPinnedRef.current = false;
        setIsPinned(false); // Release pin once rose formation is complete
        setFinalePhase('ROSE_SETTLED');
      },
    });
    finaleTimelineRef.current = tl;

    const animObj = {
      waitOp: 0,
      sentenceOp: 0,
      wordIdx: 0,
      dissolveBlur: 0,
      dissolveProgress: 0,
      cdNum: null,
      cdScale: 0.9,
      cdOp: 0,
      roseFormation: 0,
      roseCanvasOp: 0,
    };

    // STEP 1 — WAITING MESSAGE
    tl.to(animObj, {
      waitOp: 1.0,
      duration: 0.9,
      ease: 'power2.out',
      onUpdate: () => setWaitTextOpacity(animObj.waitOp),
    }, 0.0);

    tl.to(animObj, {
      sentenceOp: 1.0,
      duration: 0.5,
      ease: 'power1.out',
      onUpdate: () => setSentenceOpacity(animObj.sentenceOp),
    }, 1.4);

    tl.to(animObj, {
      wordIdx: WAITING_WORDS.length,
      duration: 2.0,
      ease: 'none',
      onUpdate: () => setSentenceWordIndex(Math.floor(animObj.wordIdx)),
    }, 1.4);

    // Reading hold: 3.4s - 5.0s
    tl.to({}, { duration: 1.6 }, 3.4);

    // STEP 2 — MESSAGE DISSOLVES
    tl.add(() => {
      setFinalePhase('DISSOLVING');
      setIsDissolving(true);
    }, 5.0);

    tl.to(animObj, {
      waitOp: 0,
      sentenceOp: 0,
      dissolveBlur: 10,
      dissolveProgress: 1.0,
      duration: 1.2,
      ease: 'power2.in',
      onUpdate: () => {
        setWaitTextOpacity(animObj.waitOp);
        setSentenceOpacity(animObj.sentenceOp);
        setDissolveBlur(animObj.dissolveBlur);
      },
    }, 5.0);

    // Hold black screen very briefly (6.2s - 6.7s)
    tl.add(() => {
      setIsDissolving(false);
      setFinalePhase('COUNTDOWN');
    }, 6.2);
    tl.to({}, { duration: 0.5 }, 6.2);

    // STEP 3 & 4 — AUTOMATIC PINNED COUNTDOWN (3, 2, 1, 0)
    const scheduleNumber = (num, startAt) => {
      tl.add(() => setCountdownNum(num), startAt);
      tl.fromTo(
        animObj,
        { cdScale: 0.86, cdOp: 0 },
        {
          cdScale: 1.02,
          cdOp: 1.0,
          duration: 0.7,
          ease: 'power2.out',
          onUpdate: () => {
            setCountdownScale(animObj.cdScale);
            setCountdownOpacity(animObj.cdOp);
          },
        },
        startAt
      );
      tl.to(
        animObj,
        {
          cdOp: 0,
          cdScale: 1.06,
          duration: 0.45,
          ease: 'power2.in',
          onUpdate: () => {
            setCountdownScale(animObj.cdScale);
            setCountdownOpacity(animObj.cdOp);
          },
        },
        startAt + 0.75
      );
    };

    scheduleNumber(3, 6.7);
    scheduleNumber(2, 7.9);
    scheduleNumber(1, 9.1);
    scheduleNumber(0, 10.3);

    // STEP 5 — COUNTDOWN DISAPPEARS & ROSE FORMATION BEGINS AUTOMATICALLY INSIDE ITS OWN SECTION
    tl.add(() => {
      setCountdownNum(null);
      setFinalePhase('ROSE_FORMING');
      soundtrack.setClimaxVolume(0.60, 2.5);
    }, 11.5);

    tl.to(animObj, {
      roseCanvasOp: 1.0,
      duration: 0.4,
      ease: 'power1.out',
      onUpdate: () => setRoseCanvasOpacity(animObj.roseCanvasOp),
    }, 11.5);

    // Rose formation: 0.0 -> 1.0 automatically over 4.2 seconds (pin released on timeline complete)
    tl.to(animObj, {
      roseFormation: 1.0,
      duration: 4.2,
      ease: 'power2.out',
      onUpdate: () => setRoseFormationProgress(animObj.roseFormation),
    }, 11.6);
  }, []);

  // Master scroll listener tracking physical document sections (forward & reverse scrolling)
  useEffect(() => {
    const track = scrollTrackRef.current;
    if (!track) return;

    const handleScroll = () => {
      const roseSection = roseSectionRef.current;
      const letterSection = letterSectionRef.current;

      // While pinned, hold scroll cleanly at the top of the Rose Section
      if (isPinnedRef.current) {
        if (roseSection && Math.abs(track.scrollTop - roseSection.offsetTop) > 1) {
          track.scrollTop = roseSection.offsetTop;
        }
        return;
      }

      const scrollTop = track.scrollTop;
      const maxScroll = track.scrollHeight - track.clientHeight;
      if (maxScroll <= 0) return;

      const progress = Math.min(1.0, Math.max(0.0, scrollTop / maxScroll));
      setScrollProgress(progress);

      if (!letterSection || !roseSection) return;

      const letterRect = letterSection.getBoundingClientRect();
      const roseRect = roseSection.getBoundingClientRect();
      const vh = track.clientHeight || window.innerHeight;

      // Update "One more scroll..." visibility cleanly while between letter exit and rose section
      if (!hasTriggeredFinaleRef.current) {
        if (letterRect.bottom <= vh * 0.45 && roseRect.top > vh * 0.15) {
          const fadeIn = Math.min(1, Math.max(0, (vh * 0.45 - letterRect.bottom) / (vh * 0.25)));
          const fadeOut = Math.min(1, Math.max(0, (roseRect.top - vh * 0.15) / (vh * 0.30)));
          setOneMoreScrollOpacity(Math.min(fadeIn, fadeOut));
        } else {
          setOneMoreScrollOpacity(0);
        }

        // Strict trigger condition:
        // 1. The handwritten letter has COMPLETELY exited the top of the viewport (letterRect.bottom <= 0)
        // 2. The independent Rose Section has entered significantly into view
        if (letterRect.bottom <= 0 && roseRect.top <= vh * 0.18) {
          startAutomaticFinale();
        }
      } else {
        setOneMoreScrollOpacity(0);
      }
    };

    track.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();

    return () => {
      track.removeEventListener('scroll', handleScroll);
    };
  }, [startAutomaticFinale]);

  // Keyboard & touch helpers (allow natural forward AND reverse scrolling whenever not pinned!)
  useEffect(() => {
    const track = scrollTrackRef.current;
    if (!track) return;

    const handleWheel = (e) => {
      if (isPinnedRef.current) {
        e.preventDefault();
      }
    };

    const handleKeyDown = (e) => {
      if (isPinnedRef.current) {
        if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' ', 'Home', 'End'].includes(e.key)) {
          e.preventDefault();
        }
        return;
      }
      if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') {
        track.scrollTop += (e.key === ' ' || e.key === 'PageDown') ? window.innerHeight * 0.75 : 80;
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        track.scrollTop -= (e.key === 'PageUp') ? window.innerHeight * 0.75 : 80;
      }
    };

    let touchStartY = 0;
    const handleTouchStart = (e) => {
      if (e.touches && e.touches.length > 0) {
        touchStartY = e.touches[0].clientY;
      }
    };

    const handleTouchMove = (e) => {
      if (isPinnedRef.current) {
        if (e.cancelable) e.preventDefault();
        return;
      }
      // On desktop touchpads / mobile native overflow-y-scroll handles scroll naturally;
      // this fallback only prevents locked state without double-scrolling.
      void touchStartY;
    };

    window.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: false });

    return () => {
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
    };
  }, []);

  // Expose state and timeline controls for verification and replay
  useEffect(() => {
    window.__CURRENT_SCROLL_PROGRESS__ = scrollProgress;
    window.__FINALE_PHASE__ = finalePhase;
    window.__COUNTDOWN_NUMBER__ = countdownNum;
    window.__ROSE_FORMATION__ = roseFormationProgress;
    window.__ROSE_CANVAS_OPACITY__ = roseCanvasOpacity;
    window.__FINALE_TIMELINE__ = finaleTimelineRef.current;
    window.__START_AUTOMATIC_FINALE__ = startAutomaticFinale;
    window.__IS_FINALE_PINNED__ = isPinned;
    window.__FINALE_DEBUG__ = {
      waitTextOpacity,
      sentenceWordIndex,
      sentenceOpacity,
      isDissolving,
      countdownNum,
    };
  });

  useEffect(() => {
    window.__EXTENDED_ENDING_SCROLL_TO__ = (target) => {
      const track = scrollTrackRef.current;
      const roseSection = roseSectionRef.current;
      if (!track) return;
      const maxScroll = track.scrollHeight - track.clientHeight;
      const nextTop = Math.min(maxScroll, Math.max(0, target * maxScroll));
      track.scrollTop = nextTop;
      setScrollProgress(maxScroll > 0 ? nextTop / maxScroll : 0);

      if (roseSection && letterSectionRef.current) {
        const letterRect = letterSectionRef.current.getBoundingClientRect();
        const roseRect = roseSection.getBoundingClientRect();
        const vh = track.clientHeight || window.innerHeight;
        if (letterRect.bottom <= 0 && roseRect.top <= vh * 0.18 && !hasTriggeredFinaleRef.current) {
          startAutomaticFinale();
        }
      }
    };
    return () => {
      delete window.__EXTENDED_ENDING_SCROLL_TO__;
    };
  }, [startAutomaticFinale]);

  // Initial invitation fade (0.0 -> 0.08)
  const initialInviteOpacity = Math.max(0, 1.0 - scrollProgress / 0.08);

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 w-screen h-screen bg-[#000000] select-none overflow-hidden z-40 m-0 p-0"
    >
      {/* ========================================================================= */}
      {/* MASTER NATIVE SCROLL CONTAINER — ALL SECTIONS IN TRUE DOCUMENT FLOW       */}
      {/* No shared fixed rose canvas behind the letter!                            */}
      {/* ========================================================================= */}
      <div
        ref={scrollTrackRef}
        className={`relative w-full h-full overflow-x-hidden touch-pan-y bg-[#000000] ${
          isPinned ? 'overflow-y-hidden pointer-events-none' : 'overflow-y-scroll pointer-events-auto'
        }`}
        style={{
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
          WebkitOverflowScrolling: 'touch',
          touchAction: isPinned ? 'none' : 'pan-y',
        }}
      >
        {/* SECTION 1: Initial Screen — Pure Black with "Scroll to reveal" (100vh) */}
        <section className="w-full h-screen min-h-screen flex flex-col items-center justify-center relative select-none bg-[#000000]">
          <div
            className="flex flex-col items-center justify-center text-center transition-opacity duration-300 pointer-events-none"
            style={{
              opacity: initialInviteOpacity,
              color: '#f498b0',
              fontFamily: "'Cormorant Garamond', Georgia, serif",
              fontStyle: 'italic',
              letterSpacing: '0.08em',
              textShadow: '0 0 20px rgba(244, 152, 176, 0.40)',
            }}
          >
            <span className="text-2xl sm:text-3xl md:text-4xl animate-pulse">
              Scroll to reveal
            </span>
            <span className="text-sm mt-3 text-[#f498b0]/60 tracking-widest uppercase">
              ↓
            </span>
          </div>
        </section>

        {/* SECTION 2: Independent Handwritten Love Letter Section */}
        {/* Fully separated in document flow; exits completely above viewport before Rose Section enters */}
        <section
          ref={letterSectionRef}
          className="w-full flex flex-col items-center justify-center px-4 sm:px-6 md:px-8 pt-12 sm:pt-16 md:pt-24 pb-20 sm:pb-28 md:pb-36 relative select-none bg-[#000000]"
        >
          <div
            className="relative w-full max-w-md sm:max-w-lg md:max-w-xl rounded-md"
            style={{
              boxShadow:
                '0 25px 70px rgba(0, 0, 0, 0.95), 0 0 40px rgba(210, 180, 140, 0.18)',
            }}
          >
            <img
              src="/love_letter.jpg"
              alt="Handwritten Love Letter"
              className="w-full h-auto block select-none pointer-events-none rounded-md"
              loading="eager"
            />
          </div>
        </section>

        {/* SECTION 3: "One more scroll..." Transition Section (full 100vh buffer below the letter) */}
        <section
          ref={oneMoreScrollRef}
          className="w-full h-screen min-h-screen flex flex-col items-center justify-center relative select-none bg-[#000000]"
        >
          <div
            className="flex flex-col items-center justify-center text-center transition-opacity duration-300 pointer-events-none"
            style={{
              opacity: oneMoreScrollOpacity,
              color: '#f498b0',
              fontFamily: "'Cormorant Garamond', Georgia, serif",
              fontStyle: 'italic',
              letterSpacing: '0.06em',
              textShadow: '0 0 20px rgba(244, 152, 176, 0.40)',
            }}
          >
            <span className="text-2xl sm:text-3xl md:text-4xl animate-pulse">
              One more scroll...
            </span>
            <span className="text-xs mt-3 text-[#f498b0]/60 tracking-widest uppercase">
              ↓
            </span>
          </div>
        </section>

        {/* SECTION 4: Independent Waiting Message, Countdown & Final Particle Rose Section */}
        {/* The rose canvas is positioned ABSOLUTE inside THIS section (never fixed to viewport), */}
        {/* so scrolling back up moves the entire rose naturally downwards out of view! */}
        <section
          ref={roseSectionRef}
          className="w-full h-screen min-h-screen relative overflow-hidden bg-[#000000] select-none"
        >
          {/* 3D WebGL Master Particle Rose Layer — owned physically by Section 4 */}
          <div
            className="absolute inset-0 w-full h-full pointer-events-none z-10 transition-opacity duration-300 [&_*]:pointer-events-none"
            style={{
              opacity: roseCanvasOpacity,
              visibility: roseCanvasOpacity > 0 ? 'visible' : 'hidden',
              pointerEvents: 'none',
            }}
          >
            <MasterRoseExperience
              formationProgress={roseFormationProgress}
              isMobile={isMobile}
              isPortrait={isPortrait}
            />
          </div>

          {/* Waiting Message & Countdown Overlay — scoped strictly to Section 4 */}
          {(finalePhase === 'WAITING' || finalePhase === 'DISSOLVING' || finalePhase === 'COUNTDOWN') && (
            <div className="absolute inset-0 bg-[#000000] z-20 pointer-events-none select-none flex flex-col items-center justify-center">
              {/* 1. WAITING MESSAGE OVERLAY */}
              {(waitTextOpacity > 0.01 || sentenceOpacity > 0.01 || isDissolving) && (
                <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
                  {/* Stardust dissolution particles */}
                  {isDissolving && (
                    <div className="absolute inset-0 pointer-events-none overflow-hidden">
                      {stardustSparks.map((s) => (
                        <span
                          key={s.id}
                          className="absolute left-1/2 top-1/2 rounded-full bg-[#f498b0] animate-pulse"
                          style={{
                            width: `${s.size}px`,
                            height: `${s.size}px`,
                            transform: `translate(${s.x + s.dx * 0.5}px, ${s.y + s.dy * 0.5}px)`,
                            opacity: s.opacity,
                            boxShadow: '0 0 10px rgba(244, 152, 176, 0.8)',
                            transition: 'all 1.2s cubic-bezier(0.1, 0.8, 0.2, 1)',
                          }}
                        />
                      ))}
                    </div>
                  )}

                  {/* "Wait..." */}
                  <h2
                    className="text-3xl sm:text-4xl md:text-5xl font-serif italic text-[#f498b0] mb-6 transition-all"
                    style={{
                      fontFamily: "'Cormorant Garamond', Georgia, serif",
                      opacity: waitTextOpacity,
                      filter: `blur(${dissolveBlur}px)`,
                      textShadow: '0 0 24px rgba(244, 152, 176, 0.45)',
                      letterSpacing: '0.04em',
                    }}
                  >
                    Wait...
                  </h2>

                  {/* "Because the beautiful things take time." Word-by-word reveal */}
                  <div
                    className="flex flex-wrap items-center justify-center gap-x-2 text-2xl sm:text-3xl md:text-4xl font-serif italic text-[#f498b0] max-w-2xl transition-all"
                    style={{
                      fontFamily: "'Cormorant Garamond', Georgia, serif",
                      opacity: sentenceOpacity,
                      filter: `blur(${dissolveBlur}px)`,
                      textShadow: '0 0 24px rgba(244, 152, 176, 0.40)',
                      letterSpacing: '0.03em',
                    }}
                  >
                    {sentenceWordIndex > 0 &&
                      WAITING_WORDS.slice(0, sentenceWordIndex).map((word, idx) => (
                        <span
                          key={idx}
                          className="transition-all duration-300 transform inline-block"
                          style={{
                            opacity: 1,
                            transform: 'translateY(0)',
                            filter: 'blur(0px)',
                          }}
                        >
                          {word}
                        </span>
                      ))}
                  </div>
                </div>
              )}

              {/* 2. AUTOMATIC COUNTDOWN OVERLAY (3, 2, 1, 0) */}
              {countdownNum !== null && (
                <div className="absolute inset-0 flex items-center justify-center select-none">
                  <span
                    className="text-7xl sm:text-8xl md:text-9xl font-serif italic text-[#f498b0] transition-all"
                    style={{
                      fontFamily: "'Cormorant Garamond', Georgia, serif",
                      opacity: countdownOpacity,
                      transform: `scale(${countdownScale})`,
                      textShadow: '0 0 40px rgba(244, 152, 176, 0.60)',
                    }}
                  >
                    {countdownNum}
                  </span>
                </div>
              )}
            </div>
          )}
        </section>

        {/* SECTION 7: Independent Universe of Memories (mounted directly after the Rose Section) */}
        <UniverseOfMemories
          scrollContainerRef={scrollTrackRef}
          isMobile={isMobile}
          isPortrait={isPortrait}
        />

        {/* SECTION 8: Independent Two Lives, One Story */}
        <TwoLivesOneStory
          scrollContainerRef={scrollTrackRef}
          isMobile={isMobile}
          isPortrait={isPortrait}
        />

        {/* SECTION 9: Independent Personalized Voice Confession */}
        <VoiceConfession
          scrollContainerRef={scrollTrackRef}
          isMobile={isMobile}
          isPortrait={isPortrait}
        />

        {/* SECTION 9.5: 143 Languages, One Feeling — Typographic Rose Bouquet */}
        <TypographicBouquet143
          scrollContainerRef={scrollTrackRef}
          isMobile={isMobile}
        />

        {/* SECTION 10: Independent Final Proposal */}
        <FinalProposalSection
          scrollContainerRef={scrollTrackRef}
          onAcceptedComplete={() => setShowStoryEnding(true)}
          isMobile={isMobile}
          isPortrait={isPortrait}
        />
      </div>

      {/* SECTION 11: Shown strictly after Section 10 acceptance completes */}
      {showStoryEnding && (
        <OurStoryEnding
          isMobile={isMobile}
          onExploreWorld={onExploreWorld}
          onReplay={onReplay}
        />
      )}
    </div>
  );
}
