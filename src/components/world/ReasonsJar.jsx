import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { gsap } from 'gsap';
import { REASONS_JAR_CONFIG } from '../../config/memoriesConfig';
import { loadFeatureProgress, saveFeatureProgress } from '../../utils/worldProgressStorage';
import { GlassJar } from '../reasons-jar/GlassJar';
import { FoldedNoteChit } from '../reasons-jar/FoldedNoteChit';
import {
  buildChitPile,
  initializeJarState,
  pickRandomNoteId,
} from '../reasons-jar/reasonsJarHelpers';

export function ReasonsJar({
  experienceId = 'default',
  config = REASONS_JAR_CONFIG,
  onBack,
}) {
  const allReasons = useMemo(() => config.reasons || [], [config.reasons]);
  const reasonMap = useMemo(() => {
    const map = new Map();
    for (const r of allReasons) map.set(r.id, r);
    return map;
  }, [allReasons]);

  const [jarState, setJarState] = useState(() => {
    const saved = loadFeatureProgress(experienceId, 'reasons', null);
    return initializeJarState(saved, allReasons);
  });

  // Persist jar membership & discovered progress
  useEffect(() => {
    saveFeatureProgress(experienceId, 'reasons', jarState);
  }, [experienceId, jarState]);

  const reducedMotion = useMemo(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  // Active transaction state
  const [phase, setPhase] = useState('IDLE'); // IDLE | OPENING | READING | RETURNING
  const [activeNote, setActiveNote] = useState(null);
  const [sourceJar, setSourceJar] = useState(null); // 'unseen' | 'seen'

  const tlRef = useRef(null);
  const unseenLidRef = useRef(null);
  const unseenBodyRef = useRef(null);
  const unseenOpeningRef = useRef(null);

  const seenLidRef = useRef(null);
  const seenBodyRef = useRef(null);
  const seenOpeningRef = useRef(null);

  const chitWrapperRef = useRef(null);
  const topHalfRef = useRef(null);
  const bottomHalfRef = useRef(null);
  const foldShadowRef = useRef(null);

  // Cleanup active GSAP timelines on unmount
  useEffect(() => {
    return () => {
      tlRef.current?.kill();
      tlRef.current = null;
    };
  }, []);

  const unseenChits = useMemo(
    () => buildChitPile(jarState.unseenIds.length, 1),
    [jarState.unseenIds.length]
  );
  const seenChits = useMemo(
    () => buildChitPile(jarState.seenIds.length, 2),
    [jarState.seenIds.length]
  );

  const getJarRefs = (jarKey) =>
    jarKey === 'unseen'
      ? { lid: unseenLidRef.current, body: unseenBodyRef.current, opening: unseenOpeningRef.current }
      : { lid: seenLidRef.current, body: seenBodyRef.current, opening: seenOpeningRef.current };

  const getOffsetToCenter = (el) => {
    if (!el || typeof window === 'undefined') return { x: 0, y: 0 };
    const rect = el.getBoundingClientRect();
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight / 2;
    return {
      x: rect.left + rect.width / 2 - cx,
      y: rect.top + rect.height / 2 - cy,
    };
  };

  const handleOpenFromJar = useCallback(
    (jarKey) => {
      if (phase !== 'IDLE') return;
      const pool = jarKey === 'unseen' ? jarState.unseenIds : jarState.seenIds;
      if (pool.length === 0) return;

      const pickedId = pickRandomNoteId(
        pool,
        jarState.lastPickedId,
        jarState.discoveredIds,
        jarKey === 'unseen'
      );
      const note = reasonMap.get(pickedId);
      if (!note) return;

      setSourceJar(jarKey);
      setActiveNote(note);
      setPhase('OPENING');

      if (reducedMotion) {
        setPhase('READING');
        return;
      }

      requestAnimationFrame(() => {
        const { lid, body, opening } = getJarRefs(jarKey);
        const wrapper = chitWrapperRef.current;
        const topHalf = topHalfRef.current;
        const shadow = foldShadowRef.current;
        if (!lid || !body || !opening || !wrapper || !topHalf) {
          setPhase('READING');
          return;
        }

        const jarOffset = getOffsetToCenter(body);
        const neckOffset = getOffsetToCenter(opening);

        tlRef.current?.kill();
        const tl = gsap.timeline({
          onComplete: () => setPhase('READING'),
        });
        tlRef.current = tl;

        // Initial folded state at bottom of jar
        gsap.set(wrapper, {
          x: jarOffset.x,
          y: jarOffset.y + 40,
          scale: 0.14,
          opacity: 0,
          rotation: -8,
        });
        gsap.set(topHalf, { rotationX: -175 });
        if (shadow) gsap.set(shadow, { opacity: 0.55 });

        // Stage B: Unscrew lid (0.7s)
        tl.to(lid, {
          rotationY: -450,
          y: -12,
          duration: 0.7,
          ease: 'power2.inOut',
        })
          // Stage C: Lift & move lid aside (0.4s)
          .to(lid, {
            y: -42,
            x: jarKey === 'unseen' ? -68 : 68,
            duration: 0.4,
            ease: 'power2.out',
          })
          // Extract chit from pile through neck (0.7s)
          .to(
            wrapper,
            {
              opacity: 1,
              x: neckOffset.x,
              y: neckOffset.y - 36,
              scale: 0.24,
              rotation: 4,
              duration: 0.7,
              ease: 'power2.out',
            },
            '-=0.1'
          )
          // Approach viewer (0.6s)
          .to(wrapper, {
            x: 0,
            y: 0,
            scale: 1,
            rotation: 0,
            duration: 0.6,
            ease: 'power3.out',
          })
          // Unfold single central hinge (0.7s)
          .to(topHalf, {
            rotationX: 0,
            duration: 0.7,
            ease: 'power2.out',
          });

        if (shadow) {
          tl.to(
            shadow,
            {
              opacity: 0,
              duration: 0.55,
              ease: 'power2.out',
            },
            '<'
          );
        }
      });
    },
    [phase, jarState, reasonMap, reducedMotion]
  );

  const handleReturnToJar = useCallback(
    (destJar) => {
      if (phase !== 'READING' || !activeNote || !sourceJar) return;
      setPhase('RETURNING');

      const commitTransfer = () => {
        setJarState((prev) => {
          const noteId = activeNote.id;
          const nextUnseen = prev.unseenIds.filter((id) => id !== noteId);
          const nextSeen = prev.seenIds.filter((id) => id !== noteId);
          if (destJar === 'unseen') {
            nextUnseen.push(noteId);
          } else {
            nextSeen.push(noteId);
          }
          const nextDiscovered = prev.discoveredIds.includes(noteId)
            ? prev.discoveredIds
            : [...prev.discoveredIds, noteId];
          return {
            unseenIds: nextUnseen,
            seenIds: nextSeen,
            discoveredIds: nextDiscovered,
            lastPickedId: noteId,
          };
        });
        setActiveNote(null);
        setSourceJar(null);
        setPhase('IDLE');
      };

      if (reducedMotion) {
        commitTransfer();
        return;
      }

      const srcRefs = getJarRefs(sourceJar);
      const dstRefs = getJarRefs(destJar);
      const wrapper = chitWrapperRef.current;
      const topHalf = topHalfRef.current;
      const shadow = foldShadowRef.current;

      if (!wrapper || !topHalf || !dstRefs.body || !dstRefs.opening || !dstRefs.lid) {
        commitTransfer();
        return;
      }

      const dstJarOffset = getOffsetToCenter(dstRefs.body);
      const dstNeckOffset = getOffsetToCenter(dstRefs.opening);
      const isDifferentJar = sourceJar !== destJar;

      tlRef.current?.kill();
      const tl = gsap.timeline({
        onComplete: commitTransfer,
      });
      tlRef.current = tl;

      // Stage A: Fold paper back in half (0.6s)
      tl.to(topHalf, {
        rotationX: -175,
        duration: 0.6,
        ease: 'power2.inOut',
      });
      if (shadow) {
        tl.to(shadow, { opacity: 0.55, duration: 0.45 }, '<');
      }

      // Stage B: If destination is different, close source lid & open destination lid
      if (isDifferentJar) {
        if (srcRefs.lid) {
          tl.to(
            srcRefs.lid,
            {
              x: 0,
              y: 0,
              rotationY: 0,
              duration: 0.7,
              ease: 'power2.inOut',
            },
            '-=0.2'
          );
        }
        tl.to(
          dstRefs.lid,
          {
            rotationY: -450,
            y: -12,
            duration: 0.6,
            ease: 'power2.inOut',
          },
          '<'
        ).to(dstRefs.lid, {
          y: -42,
          x: destJar === 'unseen' ? -68 : 68,
          duration: 0.4,
          ease: 'power2.out',
        });
      }

      // Stage C: Move folded chit above destination jar opening (0.7s)
      tl.to(wrapper, {
        x: dstNeckOffset.x,
        y: dstNeckOffset.y - 38,
        scale: 0.22,
        rotation: 6,
        duration: 0.7,
        ease: 'power2.inOut',
      })
        // Stage D: Drop & settle inside destination jar (0.6s)
        .to(wrapper, {
          x: dstJarOffset.x,
          y: dstJarOffset.y + 42,
          scale: 0.14,
          rotation: -12,
          opacity: 0,
          duration: 0.6,
          ease: 'power2.in',
        })
        // Stage E: Close & tighten destination lid (0.8s)
        .to(dstRefs.lid, {
          x: 0,
          y: -12,
          duration: 0.35,
          ease: 'power2.inOut',
        })
        .to(dstRefs.lid, {
          y: 0,
          rotationY: 0,
          duration: 0.45,
          ease: 'power2.in',
        });
    },
    [phase, activeNote, sourceJar, reducedMotion]
  );

  const isBusy = phase !== 'IDLE';

  return (
    <div className="relative min-h-screen w-full bg-black px-4 pt-8 pb-16 text-white sm:px-8">
      {/* Header */}
      <header className="mx-auto flex max-w-4xl flex-col items-center text-center">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="mb-6 inline-flex items-center gap-2 self-start rounded-full border border-white/15 bg-white/[0.03] px-4 py-1.5 text-xs tracking-wider text-white/75 transition-colors hover:border-[#f498b0]/50 hover:text-[#f498b0]"
            style={{ fontFamily: "'Manrope', sans-serif" }}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Our World
          </button>
        )}

        <h1
          className="text-3xl italic sm:text-4xl md:text-5xl"
          style={{
            color: '#f498b0',
            fontFamily: "'Cormorant Garamond', Georgia, serif",
            fontWeight: 500,
          }}
        >
          {config.heading || 'A jar full of reasons.'}
        </h1>
        <p
          className="mt-2.5 max-w-md text-sm text-white/65 sm:text-base"
          style={{ fontFamily: "'Manrope', sans-serif" }}
        >
          {config.subtitle || 'Because one reason could never be enough.'}
        </p>
      </header>

      {/* Two Realistic Glass Jars Side by Side */}
      <main className="mx-auto mt-10 flex max-w-3xl flex-row items-start justify-center gap-6 sm:mt-14 sm:gap-16">
        <GlassJar
          label="Yet to discover"
          countText={`${jarState.unseenIds.length} ${
            jarState.unseenIds.length === 1 ? 'reason' : 'reasons'
          } waiting`}
          actionLabel="Pick a little note"
          chits={unseenChits}
          isEmpty={jarState.unseenIds.length === 0}
          emptyTitle="You've discovered every little reason."
          emptySubtitle="And there are still a thousand more."
          disabled={isBusy}
          isActive={sourceJar === 'unseen'}
          onClick={() => handleOpenFromJar('unseen')}
          lidRef={unseenLidRef}
          jarBodyRef={unseenBodyRef}
          openingRef={unseenOpeningRef}
        />

        <GlassJar
          label="Already loved"
          countText={`${jarState.seenIds.length} ${
            jarState.seenIds.length === 1 ? 'reason' : 'reasons'
          } already loved`}
          actionLabel="Read a reason again"
          chits={seenChits}
          isEmpty={jarState.seenIds.length === 0}
          emptyTitle="Your favourite little discoveries will live here."
          disabled={isBusy}
          isActive={sourceJar === 'seen'}
          onClick={() => handleOpenFromJar('seen')}
          lidRef={seenLidRef}
          jarBodyRef={seenBodyRef}
          openingRef={seenOpeningRef}
        />
      </main>

      {/* Physical Folded Chit & Reading Controls */}
      <FoldedNoteChit
        note={activeNote}
        visible={phase !== 'IDLE'}
        isReading={phase === 'READING'}
        chitWrapperRef={chitWrapperRef}
        topHalfRef={topHalfRef}
        bottomHalfRef={bottomHalfRef}
        foldShadowRef={foldShadowRef}
        onReturnToUnseen={() => handleReturnToJar('unseen')}
        onKeepInSeen={() => handleReturnToJar('seen')}
      />
    </div>
  );
}

export default ReasonsJar;
