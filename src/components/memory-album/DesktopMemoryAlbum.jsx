import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Grabfold } from 'grabfold';
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { MemoryAlbumCover } from './MemoryAlbumCover';
import { MemoryAlbumPage } from './MemoryAlbumPage';
import { buildDesktopSheets } from './memoryAlbumHelpers';

const BOOK_W = 400;
const BOOK_H = 515;

function applyGrabfoldStep(book, step, totalSteps) {
  if (!book) return;
  const clamped = Math.max(0, Math.min(totalSteps, Math.round(step)));
  if (typeof book.turnTo === 'function') {
    book.turnTo(clamped);
  } else if (typeof book.jumpTo === 'function') {
    book.jumpTo(clamped);
  }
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
            ? 'linear-gradient(90deg, rgba(56,35,24,0.24) 0%, rgba(56,35,24,0.06) 55%, transparent 100%)'
            : 'linear-gradient(270deg, rgba(56,35,24,0.24) 0%, rgba(56,35,24,0.06) 55%, transparent 100%)',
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
  const bookContainerRef = useRef(null);
  const bookRef = useRef(null);

  const sheets = useMemo(() => buildDesktopSheets(pages), [pages]);
  const totalPages = 2 + sheets.length * 2;
  const totalSteps = sheets.length + 1;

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

  // Mount Grabfold instance (manual drag + button-driven only, no scroll hijacking)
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
        book.jumpTo?.(Math.max(0, Math.min(totalSteps, initialStep)));
      });
    }

    return () => {
      offChange?.();
      book.destroy?.();
      bookRef.current = null;
    };
  }, [config, sheets, totalPages, totalSteps, initialStep, onStepChange, onSelectPhoto, jumpToStep]);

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
    <section className="memory-album-scope relative w-full bg-black pt-6 pb-16">
      <div className="mx-auto flex max-w-5xl flex-col items-center justify-center px-6">
        {/* Book stage in normal document flow */}
        <div
          ref={bookContainerRef}
          className="relative flex items-center justify-center"
          style={{
            width: `${BOOK_W * 2}px`,
            height: `${BOOK_H}px`,
            maxWidth: '92vw',
            filter: 'drop-shadow(0 28px 50px rgba(0,0,0,0.85))',
          }}
        />

        {/* Minimal blush-pink text controls */}
        <div className="mt-8 flex items-center gap-6">
          <button
            type="button"
            onClick={() => jumpToStep(currentStep - 1)}
            disabled={currentStep <= 0}
            className="inline-flex items-center gap-1.5 bg-transparent border-0 px-2 py-1 text-xs tracking-[0.16em] uppercase text-[#f498b0] transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-30"
            style={{ fontFamily: "'Manrope', sans-serif" }}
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
            className="inline-flex items-center gap-1.5 bg-transparent border-0 px-2 py-1 text-xs tracking-[0.16em] uppercase text-[#f498b0] transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-30"
            style={{ fontFamily: "'Manrope', sans-serif" }}
          >
            Next
            <ChevronRight className="h-3.5 w-3.5" />
          </button>

          {currentStep > 0 && (
            <button
              type="button"
              onClick={() => jumpToStep(0)}
              title="Back to cover"
              className="inline-flex items-center gap-1 bg-transparent border-0 px-2 py-1 text-xs tracking-wider text-white/50 transition-colors hover:text-[#f498b0]"
              style={{ fontFamily: "'Manrope', sans-serif" }}
            >
              <RotateCcw className="h-3 w-3" />
              Beginning
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
