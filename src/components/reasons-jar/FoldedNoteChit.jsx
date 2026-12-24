import React from 'react';

export function FoldedNoteChit({
  note,
  visible,
  isReading,
  chitWrapperRef,
  topHalfRef,
  bottomHalfRef,
  foldShadowRef,
  onReturnToUnseen,
  onKeepInSeen,
}) {
  if (!visible || !note) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-40 flex flex-col items-center justify-center px-4">
      {/* Subtle backdrop dim only while reading */}
      <div
        className={`fixed inset-0 bg-black/55 transition-opacity duration-300 ${
          isReading ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      />

      {/* Physical Folded Chit (Single Central Hinge) */}
      <div
        ref={chitWrapperRef}
        className="relative z-10 w-[290px] sm:w-[340px]"
        style={{
          perspective: '1200px',
          transformStyle: 'preserve-3d',
          willChange: 'transform, opacity',
        }}
      >
        {/* Top Half (rotates open from central fold) */}
        <div
          ref={topHalfRef}
          className="relative h-[120px] w-full overflow-hidden rounded-t-[4px] border-x border-t border-[#2b1913]/25 shadow-md sm:h-[135px]"
          style={{
            transformOrigin: 'bottom center',
            transformStyle: 'preserve-3d',
            backgroundImage: "url('/aged_parchment.jpg')",
            backgroundSize: 'cover',
            backgroundPosition: 'top center',
          }}
        >
          {/* Inner top half content (visible when unfolded) */}
          <div className="flex h-full w-full flex-col justify-end px-6 pb-2 text-center">
            <span
              className="text-[11px] tracking-[0.22em] uppercase"
              style={{ color: 'rgba(43, 25, 19, 0.55)', fontFamily: "'Manrope', sans-serif" }}
            >
              A little reason
            </span>
          </div>

          {/* Dynamic fold shadow */}
          <div
            ref={foldShadowRef}
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-black/35 opacity-0"
          />
        </div>

        {/* Central Fold Crease */}
        <div className="relative z-20 h-[2px] w-full bg-[#2b1913]/30 shadow-sm" />

        {/* Bottom Half (stationary base of the unfolded sheet) */}
        <div
          ref={bottomHalfRef}
          className="relative min-h-[145px] max-h-[210px] w-full overflow-y-auto rounded-b-[4px] border-x border-b border-[#2b1913]/25 px-6 pt-3 pb-6 text-center shadow-xl sm:min-h-[160px]"
          style={{
            backgroundImage: "url('/aged_parchment.jpg')",
            backgroundSize: 'cover',
            backgroundPosition: 'bottom center',
          }}
        >
          <p
            className="text-[22px] leading-snug sm:text-[25px]"
            style={{
              color: '#2b1913',
              fontFamily: "'Caveat', cursive",
            }}
          >
            {note.text}
          </p>
        </div>
      </div>

      {/* Reading-State Destination Controls */}
      {isReading && (
        <div className="pointer-events-auto relative z-20 mt-6 flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            onClick={onReturnToUnseen}
            className="rounded-full border border-white/20 bg-black/80 px-5 py-2 text-xs tracking-wider text-[#f498b0]/90 transition-colors hover:border-[#f498b0] hover:text-[#f498b0]"
            style={{ fontFamily: "'Manrope', sans-serif" }}
          >
            Put back in Unseen
          </button>

          <button
            type="button"
            onClick={onKeepInSeen}
            className="rounded-full border border-[#f498b0]/50 bg-[#f498b0]/15 px-5 py-2 text-xs font-medium tracking-wider text-[#f498b0] transition-colors hover:bg-[#f498b0]/25"
            style={{ fontFamily: "'Manrope', sans-serif" }}
          >
            Keep in Seen
          </button>
        </div>
      )}
    </div>
  );
}
