import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { MemoryAlbumCover } from './MemoryAlbumCover';
import { MemoryAlbumPage } from './MemoryAlbumPage';

gsap.registerPlugin(ScrollTrigger);

const STUB_HEIGHT = 18;
const PERF_RADIUS = 5;
const PERF_STEP = 16;

function ticketPerforationMask() {
  const circles = [];
  for (let x = PERF_STEP / 2; x <= 380; x += PERF_STEP) {
    circles.push(`<circle cx="${x}" cy="0" r="${PERF_RADIUS}" fill="black" />`);
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="380" height="600" viewBox="0 0 380 600" preserveAspectRatio="none"><rect width="380" height="600" fill="white"/>${circles.join('')}</svg>`;
  return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
}

function topStubPerforationMask() {
  const circles = [];
  for (let x = PERF_STEP / 2; x <= 380; x += PERF_STEP) {
    circles.push(`<circle cx="${x}" cy="${STUB_HEIGHT}" r="${PERF_RADIUS}" fill="black" />`);
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="380" height="${STUB_HEIGHT}" viewBox="0 0 380 ${STUB_HEIGHT}" preserveAspectRatio="none"><rect width="380" height="${STUB_HEIGHT}" fill="white"/>${circles.join('')}</svg>`;
  return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
}

function applyHorizontalTicketTear(el, rawT) {
  if (!el) return;
  const t = Math.max(0, Math.min(1, rawT));
  if (t <= 0.001) {
    el.style.opacity = '1';
    el.style.transform = 'translate3d(0,0,0) rotate(0deg)';
    el.style.pointerEvents = 'auto';
    return;
  }
  if (t >= 0.999) {
    el.style.opacity = '0';
    el.style.transform = 'translate3d(120%, 260px, 0) rotate(18deg)';
    el.style.pointerEvents = 'none';
    return;
  }
  const ease = 1 - Math.pow(1 - t, 2.2);
  const dx = ease * 115;
  const dy = Math.pow(t, 1.7) * 240;
  const rot = ease * 16;
  const op = Math.max(0, 1 - Math.pow(t, 2.4));
  el.style.opacity = String(op);
  el.style.transform = `translate3d(${dx}%, ${dy}px, 0) rotate(${rot}deg)`;
  el.style.pointerEvents = t > 0.35 ? 'none' : 'auto';
}

export function MobileMemoryAlbum({
  config,
  pages,
  initialPageIndex = 0,
  onPageIndexChange,
  onSelectPhoto,
}) {
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const layerRefs = useRef([]);
  const stRef = useRef(null);

  // Stack: Front Cover (0), pages[0..N-1] (1..N), Back Cover (N+1)
  const items = useMemo(() => {
    return [
      { id: 'mobile-front-cover', type: 'front-cover' },
      ...pages.map((p) => ({ id: p.id, type: 'page', page: p })),
      { id: 'mobile-back-cover', type: 'back-cover' },
    ];
  }, [pages]);

  const totalTearable = items.length - 1; // Back cover stays pinned at the bottom
  const [activeIndex, setActiveIndex] = useState(
    Math.max(0, Math.min(totalTearable, initialPageIndex))
  );
  const activeIndexRef = useRef(activeIndex);

  const ticketMask = useMemo(() => ticketPerforationMask(), []);
  const stubMask = useMemo(() => topStubPerforationMask(), []);

  const syncLayersToIndex = useCallback(
    (idx) => {
      for (let i = 0; i < totalTearable; i++) {
        const el = layerRefs.current[i];
        if (el) applyHorizontalTicketTear(el, i < idx ? 1 : 0);
      }
    },
    [totalTearable]
  );

  useEffect(() => {
    syncLayersToIndex(activeIndexRef.current);
  }, [syncLayersToIndex]);

  // GSAP ScrollTrigger for mobile perforated tearing
  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return undefined;

    const scrollDistance = Math.max(1800, totalTearable * 340);

    const ctx = gsap.context(() => {
      stRef.current = ScrollTrigger.create({
        trigger: section,
        start: 'top top',
        end: `+=${scrollDistance}`,
        pin: stage,
        scrub: 0.35,
        anticipatePin: 1,
        onUpdate: (self) => {
          const exactPos = self.progress * totalTearable;
          const nextIdx = Math.min(totalTearable, Math.floor(exactPos + 0.02));
          if (nextIdx !== activeIndexRef.current) {
            activeIndexRef.current = nextIdx;
            setActiveIndex(nextIdx);
            onPageIndexChange?.(nextIdx);
          }

          for (let i = 0; i < totalTearable; i++) {
            const el = layerRefs.current[i];
            if (!el) continue;
            const localT = exactPos - i;
            applyHorizontalTicketTear(el, localT);
          }
        },
      });
    }, section);

    return () => {
      ctx.revert();
      stRef.current = null;
    };
  }, [totalTearable, onPageIndexChange]);

  const goToIndex = useCallback(
    (nextIdx) => {
      const clamped = Math.max(0, Math.min(totalTearable, nextIdx));
      activeIndexRef.current = clamped;
      setActiveIndex(clamped);
      onPageIndexChange?.(clamped);
      syncLayersToIndex(clamped);
    },
    [totalTearable, onPageIndexChange, syncLayersToIndex]
  );

  // Pointer drag-to-tear on the active top card
  const dragState = useRef({ active: false, startX: 0, idx: 0 });

  const handlePointerDown = (idx, e) => {
    if (idx !== activeIndexRef.current || idx >= totalTearable) return;
    dragState.current = { active: true, startX: e.clientX, idx };
  };

  const handlePointerMove = (e) => {
    if (!dragState.current.active) return;
    const dx = e.clientX - dragState.current.startX;
    if (dx > 0) {
      const el = layerRefs.current[dragState.current.idx];
      applyHorizontalTicketTear(el, Math.min(1, dx / 180));
    }
  };

  const handlePointerUp = (e) => {
    if (!dragState.current.active) return;
    const dx = e.clientX - dragState.current.startX;
    const idx = dragState.current.idx;
    dragState.current.active = false;
    if (dx > 75) {
      goToIndex(idx + 1);
    } else {
      applyHorizontalTicketTear(layerRefs.current[idx], 0);
    }
  };

  return (
    <section
      ref={sectionRef}
      className="memory-album-scope relative w-full bg-black"
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      <div
        ref={stageRef}
        className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-black px-4 py-6"
      >
        {/* Book stack */}
        <div className="relative h-[475px] w-[330px] max-w-[90vw]">
          {/* Top perforated leather stub */}
          <div
            className="pointer-events-none absolute top-0 right-0 left-0 z-30"
            style={{
              height: `${STUB_HEIGHT}px`,
              backgroundColor: '#24130C',
              borderTopLeftRadius: '6px',
              borderTopRightRadius: '6px',
              WebkitMaskImage: stubMask,
              maskImage: stubMask,
              boxShadow: '0 4px 12px rgba(0,0,0,0.6)',
            }}
          />

          {/* Stacked tearable pages */}
          {items.map((item, idx) => {
            const zIndex = items.length - idx;
            const isTearable = idx < totalTearable;
            return (
              <div
                key={item.id}
                ref={(el) => {
                  layerRefs.current[idx] = el;
                }}
                onPointerDown={isTearable ? (e) => handlePointerDown(idx, e) : undefined}
                className="absolute inset-x-0 bottom-0 overflow-hidden rounded-b-[6px] shadow-2xl"
                style={{
                  top: `${STUB_HEIGHT - 2}px`,
                  zIndex,
                  WebkitMaskImage: item.type === 'page' ? ticketMask : undefined,
                  maskImage: item.type === 'page' ? ticketMask : undefined,
                  willChange: 'transform, opacity',
                }}
              >
                {item.type === 'front-cover' && (
                  <MemoryAlbumCover
                    variant="front"
                    title={config.coverTitle}
                    subtitle={config.coverSubtitle}
                    initials={config.coverInitials}
                    isMobile
                    onOpen={() => goToIndex(1)}
                  />
                )}
                {item.type === 'page' && (
                  <MemoryAlbumPage
                    page={item.page}
                    onSelectPhoto={onSelectPhoto}
                    isMobile
                  />
                )}
                {item.type === 'back-cover' && (
                  <MemoryAlbumCover
                    variant="back"
                    initials={config.coverInitials}
                    isMobile
                  />
                )}
              </div>
            );
          })}
        </div>

        {/* Minimalist mobile controls */}
        <div className="mt-6 flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => goToIndex(activeIndex - 1)}
            disabled={activeIndex <= 0}
            className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs text-white/85 transition-colors hover:border-[#f498b0]/50 hover:text-[#f498b0] disabled:opacity-35"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Prev
          </button>

          <span
            className="min-w-[74px] text-center text-xs tracking-[0.18em] text-white/60"
            style={{ fontFamily: "'Manrope', sans-serif" }}
          >
            {activeIndex === 0
              ? 'Cover'
              : activeIndex >= totalTearable
                ? 'Back'
                : `${activeIndex} / ${totalTearable - 1}`}
          </span>

          <button
            type="button"
            onClick={() => goToIndex(activeIndex + 1)}
            disabled={activeIndex >= totalTearable}
            className="inline-flex items-center gap-1 rounded-full border border-[#f498b0]/40 bg-[#f498b0]/10 px-3.5 py-2 text-xs text-[#f498b0] transition-colors hover:bg-[#f498b0]/20 disabled:opacity-35"
          >
            Next
            <ChevronRight className="h-3.5 w-3.5" />
          </button>

          {activeIndex > 0 && (
            <button
              type="button"
              onClick={() => goToIndex(0)}
              aria-label="Back to cover"
              className="inline-flex items-center justify-center rounded-full border border-white/10 p-2 text-white/55 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
