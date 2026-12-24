import React, { useEffect, useMemo, useRef } from 'react';
import { TWO_LIVES_CONFIG } from '../config/memoriesConfig';
import { createStoryStage, duration } from '../scene/twoLivesStage';

export function TwoLivesOneStory({ scrollContainerRef, config = TWO_LIVES_CONFIG, isMobile }) {
  const section = useRef(null);
  const host = useRef(null);
  const openingCanvasRef = useRef(null);
  const closingCanvasRef = useRef(null);
  const openingWrapRef = useRef(null);
  const closingWrapRef = useRef(null);
  const openingWordRefs = useRef([]);
  const closingWordRefs = useRef([]);
  const skip = useRef(null);
  const cue = useRef(null);

  const openingWords = useMemo(
    () => String(config?.openingMessage || 'Two different lives.').split(/\s+/).filter(Boolean),
    [config?.openingMessage]
  );

  const closingLinesWords = useMemo(() => {
    const lines = config?.closingLines || [
      'Two different lives.',
      'One beautiful story.',
      'And a lifetime still waiting to be written.',
    ];
    let offset = 0;
    return lines.map((line) => {
      const words = String(line).split(/\s+/).filter(Boolean);
      const startOffset = offset;
      offset += words.length;
      return { words, startOffset };
    });
  }, [config?.closingLines]);

  useEffect(() => {
    const root = scrollContainerRef?.current;
    const node = section.current;
    const stage = host.current;
    const button = skip.current;
    const hint = cue.current;
    if (!root || !node || !stage || !button || !hint) return undefined;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let state = 'waiting';
    let movie = null;
    let frame = 0;
    let start = null;
    let elapsed = 0;
    let overflow = '';
    let observer = null;
    let debugTime = null;

    const size = new ResizeObserver(() => {
      if (state === 'playing') {
        root.scrollTop = node.offsetTop;
      }
      movie?.resize();
    });

    function keyboard(event) {
      if (state !== 'playing') return;
      if (event.key === 'Escape') {
        finish();
        return;
      }
      if (['ArrowDown', 'ArrowUp', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) {
        event.stopImmediatePropagation();
        if (event.target !== button) event.preventDefault();
      }
    }

    function align() {
      if (state !== 'playing') return;
      if (Math.abs(root.scrollTop - node.offsetTop) > 1) {
        root.scrollTop = node.offsetTop;
      }
    }

    function visibility() {
      cancelAnimationFrame(frame);
      if (document.hidden) {
        if (start != null) {
          elapsed += performance.now() - start;
          start = null;
        }
      } else if (movie && state === 'playing') {
        start = performance.now();
        frame = requestAnimationFrame(tick);
      }
    }

    function cleanupListeners() {
      observer?.disconnect();
      size.disconnect();
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('keydown', keyboard, true);
      root.removeEventListener('scroll', align);
      button.removeEventListener('click', finish);
    }

    function finish() {
      if (state === 'complete') return;
      cleanupListeners();
      if (state === 'playing') {
        root.style.overflowY = overflow;
      }
      movie?.dispose();
      movie = null;
      state = 'complete';
      button.hidden = true;
      hint.hidden = false;
      if (openingWrapRef.current) openingWrapRef.current.style.opacity = '0';
      if (closingWrapRef.current) closingWrapRef.current.style.opacity = '0';
      node.dataset.phase = 'complete';
      window.__TWO_LIVES_PROGRESS__ = 1;
    }

    function tick(now) {
      if (!movie || state !== 'playing') return;
      const t =
        debugTime != null
          ? debugTime
          : (elapsed + Math.max(0, start != null ? now - start : 0)) / 1000;
      if (debugTime == null && t >= duration) {
        finish();
        return;
      }
      const phase = movie.render(t);
      if (node.dataset.phase !== phase) node.dataset.phase = phase;
      window.__TWO_LIVES_PROGRESS__ = Math.min(1, t / duration);
      frame = requestAnimationFrame(tick);
    }

    async function enter(force = false) {
      if (state === 'playing') return;
      if (state === 'complete' && !force) return;
      state = 'playing';
      observer?.disconnect();
      overflow = root.style.overflowY;
      root.style.overflowY = 'hidden';
      root.scrollTop = node.offsetTop;
      root.addEventListener('scroll', align, { passive: true });
      window.addEventListener('keydown', keyboard, true);
      button.hidden = false;
      hint.hidden = true;
      button.addEventListener('click', finish);
      elapsed = 0;
      start = null;
      debugTime = null;

      try {
        await Promise.race([
          document.fonts.ready,
          new Promise((resolve) => setTimeout(resolve, 900)),
        ]);
        if (state !== 'playing') return;
        movie = createStoryStage(stage, config, isMobile, reduced.matches, {
          openingWords: openingWordRefs.current,
          openingWrap: openingWrapRef.current,
          openingCanvas: openingCanvasRef.current,
          closingWords: closingWordRefs.current,
          closingWrap: closingWrapRef.current,
          closingCanvas: closingCanvasRef.current,
        });
        size.observe(stage);
        document.addEventListener('visibilitychange', visibility);
        visibility();
      } catch (error) {
        console.error('Section 8 could not start:', error);
        finish();
      }
    }

    function reset() {
      cleanupListeners();
      movie?.dispose();
      movie = null;
      state = 'waiting';
      elapsed = 0;
      start = null;
      debugTime = null;
      button.hidden = true;
      hint.hidden = true;
      if (openingWrapRef.current) openingWrapRef.current.style.opacity = '0';
      if (closingWrapRef.current) closingWrapRef.current.style.opacity = '0';
      node.dataset.phase = 'waiting';
      window.__TWO_LIVES_PROGRESS__ = 0;
      observer?.observe(stage);
    }

    // Deterministic verification hooks (does not alter normal user flow)
    window.__RESET_TWO_LIVES__ = reset;
    window.__SEEK_TWO_LIVES__ = async (seconds) => {
      if (state !== 'playing') {
        await enter(true);
      }
      debugTime = typeof seconds === 'number' ? seconds : null;
      if (movie && debugTime != null) {
        const phase = movie.render(debugTime);
        node.dataset.phase = phase;
        window.__TWO_LIVES_PROGRESS__ = Math.min(1, debugTime / duration);
      }
    };

    observer = new IntersectionObserver(
      ([entry]) => {
        if (state !== 'waiting' || !entry?.isIntersecting) return;
        const delta = node.offsetTop - root.scrollTop;
        if (delta <= root.clientHeight * 0.10 && delta > -root.clientHeight) {
          enter();
        }
      },
      { root, threshold: [0, 0.05, 0.25, 0.5, 0.75, 0.9, 1] }
    );

    node.dataset.phase = 'waiting';
    button.hidden = true;
    hint.hidden = true;
    window.__TWO_LIVES_PROGRESS__ = 0;
    observer.observe(stage);

    return () => {
      cleanupListeners();
      if (state === 'playing') {
        root.style.overflowY = overflow;
      }
      movie?.dispose();
      movie = null;
      delete window.__TWO_LIVES_PROGRESS__;
      delete window.__RESET_TWO_LIVES__;
      delete window.__SEEK_TWO_LIVES__;
    };
  }, [scrollContainerRef, config, isMobile]);

  return (
    <section
      ref={section}
      data-section="two-lives-one-story"
      className="relative w-full bg-[#000000] select-none"
      style={{ height: '105vh' }}
    >
      <div className="sticky top-0 left-0 w-full h-screen overflow-hidden bg-[#000000]">
        {/* Three.js Particle Stage */}
        <div ref={host} className="absolute inset-0 w-full h-full pointer-events-none z-10" aria-hidden="true" />

        {/* Accurate DOM-glyph Dissolution Canvases */}
        <canvas ref={openingCanvasRef} className="absolute inset-0 w-full h-full pointer-events-none z-30" />
        <canvas ref={closingCanvasRef} className="absolute inset-0 w-full h-full pointer-events-none z-30" />

        {/* Opening Message ("Two different lives.") */}
        <div
          ref={openingWrapRef}
          className="absolute inset-0 flex items-center justify-center px-6 text-center pointer-events-none z-20"
          style={{
            opacity: 0,
            color: config?.particleColor || '#f498b0',
            fontFamily: "'Cormorant Garamond', Georgia, serif",
            letterSpacing: '0.04em',
            textShadow: '0 0 28px rgba(244, 152, 176, 0.35)',
          }}
        >
          <p data-glyph-line="opening" className="text-3xl sm:text-4xl md:text-5xl italic font-normal m-0">
            {openingWords.map((word, wi) => (
              <span
                key={`o-${wi}`}
                ref={(el) => {
                  openingWordRefs.current[wi] = el;
                }}
                className="inline-block mr-[0.26em] last:mr-0"
                style={{ opacity: 0, willChange: 'opacity, transform' }}
              >
                {word}
              </span>
            ))}
          </p>
        </div>

        {/* Closing Message Below Heart (responsive height-safe placement) */}
        <div
          ref={closingWrapRef}
          className="absolute inset-x-0 bottom-[6%] sm:bottom-[8%] md:bottom-[9%] flex flex-col items-center justify-end gap-1.5 sm:gap-2 px-6 text-center pointer-events-none z-20"
          style={{
            opacity: 0,
            color: config?.particleColor || '#f498b0',
            fontFamily: "'Cormorant Garamond', Georgia, serif",
            letterSpacing: '0.04em',
            textShadow: '0 0 24px rgba(244, 152, 176, 0.32)',
          }}
        >
          {closingLinesWords.map(({ words, startOffset }, li) => (
            <p
              key={`cl-${li}`}
              data-glyph-line={`closing-${li}`}
              className={
                li < 2
                  ? 'text-xl sm:text-2xl md:text-3xl italic font-normal m-0 leading-snug'
                  : 'text-base sm:text-lg md:text-xl italic font-normal m-0 mt-0.5 leading-snug text-[#f9c6d4]'
              }
            >
              {words.map((word, wi) => {
                const idx = startOffset + wi;
                return (
                  <span
                    key={`cw-${li}-${wi}`}
                    ref={(el) => {
                      closingWordRefs.current[idx] = el;
                    }}
                    className="inline-block mr-[0.26em] last:mr-0"
                    style={{ opacity: 0, willChange: 'opacity, transform' }}
                  >
                    {word}
                  </span>
                );
              })}
            </p>
          ))}
        </div>

        <div className="sr-only">
          {config?.openingMessage} {config?.firstName} &amp; {config?.secondName}.{' '}
          {(config?.closingLines || []).join(' ')}
        </div>

        <button
          ref={skip}
          hidden
          type="button"
          className="absolute bottom-[3%] right-[3%] z-40 cursor-pointer text-white/55 hover:text-white text-xs tracking-widest p-3 transition-colors"
        >
          Skip
        </button>

        <p
          ref={cue}
          hidden
          className="absolute inset-x-0 top-1/2 -translate-y-1/2 z-40 text-center text-sm tracking-widest text-white/60 pointer-events-none m-0"
          style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
        >
          Scroll to continue.
        </p>
      </div>
    </section>
  );
}
