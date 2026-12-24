import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Grabfold } from 'grabfold';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { MemoryAlbumCover } from './MemoryAlbumCover';
import { MemoryAlbumPage } from './MemoryAlbumPage';
import { buildDesktopSheets } from './memoryAlbumHelpers';

gsap.registerPlugin(ScrollTrigger);

const BOOK_W = 400;
const BOOK_H = 515;

function buildBookKeyframes(totalSteps) {
  const keyframes = [{ step: 0, progress: 0 }];
  const openingEnd = 0.06;
  const closingStart = 0.94;

  if (totalSteps <= 1) {
    keyframes.push({ step: 1, progress: 1 });
    return keyframes;
  }

  keyframes.push({ step: 1, progress: openingEnd });
  const interiorSteps = totalSteps - 2;
  if (interiorSteps > 0) {
    const interiorSpan = closingStart - openingEnd;
    for (let s = 2; s < totalSteps; s++) {
      const frac = (s - 1) / interiorSteps;
      keyframes.push({ step: s, progress: openingEnd + frac * interiorSpan });
    }
  }
  keyframes.push({ step: totalSteps, progress: 1 });
  return keyframes;
}

function progressToBookStep(progress, keyframes) {
  if (progress <= 0) return 0;
  if (progress >= 1) return keyframes[keyframes.length - 1].step;
  for (let i = 0; i < keyframes.length - 1; i++) {
    const k0 = keyframes[i];
    const k1 = keyframes[i + 1];
    if (progress >= k0.progress && progress <= k1.progress) {
      const localT = (progress - k0.progress) / (k1.progress - k0.progress);
      return k0.step + localT * (k1.step - k0.step);
    }
  }
  return keyframes[keyframes.length - 1].step;
}

function applyGrabfoldStep(book, step, totalSteps) {
  if (!book || typeof book.jumpTo !== 'function') return;
  const clamped = Math.max(0, Math.min(totalSteps, Math.round(step)));
  book.jumpTo(clamped);
}

function CoverHingeCrease({ side }) {
  return (
    <div
      className="pointer-events-none absolute inset-y-0 z-20 w-[10px]"
      style={{
        [side]: 0,
        background:
          side === 'left'
            ? 'linear-gradient(90deg, rgba(0,0,0,0.5) 0%, rgba(255,255,255,0.06) 45%, transparent 100%)'
            : 'linear-gradient(270deg, rgba(0,0,0,0.5) 0%, rgba(255,255,255,0.06) 45%, transparent 100%)',
      }}
    />
  );
}

function GutterCurvatureShading({ side }) {
  return (
    <div
      className="pointer-events-none absolute inset-y-0 z-20 w-[26px]"
      style={{
        [side]: 0,
        background:
          side === 'left'
            ? 'linear-gradient(90deg, rgba(43,25,19,0.24) 0%, rgba(43,25,19,0.06) 55%, transparent 100%)'
            : 'linear-gradient(270deg, rgba(43,25,19,0.24) 0%, rgba(43,25,19,0.06) 55%, transparent 100%)',
      }}
    />
  );
}

export function DesktopMemoryAlbum({
  config,
  pages,
  initialStep = 0,
  onStepChange,
  onSelectPhoto,
}) {
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const bookContainerRef = useRef(null);
  const bookRef = useRef(null);
  const stRef = useRef(null);

  const sheets = useMemo(() => buildDesktopSheets(pages), [pages]);
  // Total individual pages in Grabfold: front cover (1) + 2*sheets + back cover (1)
  const totalPages = 2 + sheets.length * 2;
  const totalSteps = sheets.length + 1;
  const keyframes = useMemo(() => buildBookKeyframes(totalSteps), [totalSteps]);

  const [currentStep, setCurrentStep] = useState(
    Math.max(0, Math.min(totalSteps, initialStep))
  );
  const currentStepRef = useRef(currentStep);

  const jumpToStep = useCallback(
    (nextStep) => {
      const clamped = Math.max(0, Math.min(totalSteps, nextStep));
      currentStepRef.current = clamped;
      setCurrentStep(clamped);
      onStepChange?.(clamped);
      queueMicrotask(() => {
        applyGrabfoldStep(bookRef.current, clamped, totalSteps);
      });
    },
    [totalSteps, onStepChange]
  );

  // Mount Grabfold instance
  useEffect(() => {
    const container = bookContainerRef.current;
    if (!container) return undefined;

    const book = new Grabfold(container, {
      sheets: sheets.length + 2,
      covers: 'hard',
      pageRatio: BOOK_W / BOOK_H,
      fit: 'contain',
      layout: 'spread',
      render: (slot, pageRef) => {
        const idx = pageRef.index;
        const root = createRoot(slot);

        if (idx === 0) {
          root.render(
            <div className="relative h-full w-full overflow-hidden">
              <MemoryAlbumCover
                variant="front"
                title={config.coverTitle}
                subtitle={config.coverSubtitle}
                initials={config.coverInitials}
                onOpen={() => jumpToStep(1)}
              />
              <CoverHingeCrease side="left" />
            </div>
          );
        } else if (idx === totalPages - 1) {
          root.render(
            <div className="relative h-full w-full overflow-hidden">
              <MemoryAlbumCover variant="back" initials={config.coverInitials} />
              <CoverHingeCrease side="right" />
            </div>
          );
        } else {
          const interiorIdx = idx - 1;
          const sheetIdx = Math.floor(interiorIdx / 2);
          const isFrontOfSheet = interiorIdx % 2 === 0;
          const sheet = sheets[sheetIdx];
          const pageData = isFrontOfSheet ? sheet?.front : sheet?.back;
          root.render(
            <div className="relative h-full w-full overflow-hidden">
              <MemoryAlbumPage page={pageData} onSelectPhoto={onSelectPhoto} />
              <GutterCurvatureShading side={isFrontOfSheet ? 'left' : 'right'} />
            </div>
          );
        }

        return () => {
          queueMicrotask(() => root.unmount());
        };
      },
    });

    bookRef.current = book;

    const offChange = book.on('change', (ev) => {
      const step = Math.round(ev.position);
      if (step !== currentStepRef.current) {
        currentStepRef.current = step;
        setCurrentStep(step);
        onStepChange?.(step);
      }
    });

    if (initialStep > 0) {
      queueMicrotask(() => {
        applyGrabfoldStep(book, initialStep, totalSteps);
      });
    }

    return () => {
      offChange?.();
      book.destroy?.();
      bookRef.current = null;
    };
  }, [config, sheets, totalPages, totalSteps, initialStep, onStepChange, onSelectPhoto, jumpToStep]);

  // GSAP ScrollTrigger pinning + scrub
  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return undefined;

    const scrollDistance = Math.max(1600, totalSteps * 320);

    const ctx = gsap.context(() => {
      stRef.current = ScrollTrigger.create({
        trigger: section,
        start: 'top top',
        end: `+=${scrollDistance}`,
        pin: stage,
        scrub: 0.45,
        anticipatePin: 1,
        onUpdate: (self) => {
          const targetStep = Math.round(progressToBookStep(self.progress, keyframes));
          if (targetStep !== currentStepRef.current) {
            currentStepRef.current = targetStep;
            setCurrentStep(targetStep);
            onStepChange?.(targetStep);
            queueMicrotask(() => {
              applyGrabfoldStep(bookRef.current, targetStep, totalSteps);
            });
          }
        },
      });
    }, section);

    return () => {
      ctx.revert();
      stRef.current = null;
    };
  }, [keyframes, totalSteps, onStepChange]);

  // Keyboard arrow navigation
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'ArrowRight') {
        jumpToStep(currentStepRef.current + 1);
      } else if (e.key === 'ArrowLeft') {
        jumpToStep(currentStepRef.current - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [jumpToStep]);

  return (
    <section ref={sectionRef} className="memory-album-scope relative w-full bg-black">
      <div
        ref={stageRef}
        className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-black px-6 py-8"
      >
        {/* Book stage */}
        <div
          ref={bookContainerRef}
          className="relative flex items-center justify-center"
          style={{
            width: `${BOOK_W * 2}px`,
            height: `${BOOK_H}px`,
            maxWidth: '94vw',
            filter: 'drop-shadow(0 28px 50px rgba(0,0,0,0.85))',
          }}
        />

        {/* Minimalist blush-pink & black controls */}
        <div className="mt-7 flex items-center gap-3">
          <button
            type="button"
            onClick={() => jumpToStep(currentStep - 1)}
            disabled={currentStep <= 0}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 text-xs tracking-wider text-white/85 transition-colors hover:border-[#f498b0]/50 hover:text-[#f498b0] disabled:cursor-not-allowed disabled:opacity-35"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Previous
          </button>

          <span
            className="min-w-[84px] text-center text-xs tracking-[0.2em] text-white/60"
            style={{ fontFamily: "'Manrope', sans-serif" }}
          >
            {currentStep === 0
              ? 'Cover'
              : currentStep >= totalSteps
                ? 'Back'
                : `${currentStep} / ${totalSteps - 1}`}
          </span>

          <button
            type="button"
            onClick={() => jumpToStep(currentStep + 1)}
            disabled={currentStep >= totalSteps}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#f498b0]/40 bg-[#f498b0]/10 px-4 py-2 text-xs tracking-wider text-[#f498b0] transition-colors hover:bg-[#f498b0]/20 disabled:cursor-not-allowed disabled:opacity-35"
          >
            Next
            <ChevronRight className="h-3.5 w-3.5" />
          </button>

          {currentStep > 0 && (
            <button
              type="button"
              onClick={() => jumpToStep(0)}
              title="Back to cover"
              className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-transparent px-3 py-2 text-xs text-white/55 transition-colors hover:border-white/25 hover:text-white/90"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Beginning
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
