import React from 'react';

export function GlassJar({
  label,
  countText,
  actionLabel,
  chits = [],
  isEmpty = false,
  emptyTitle,
  emptySubtitle,
  disabled = false,
  isActive = false,
  onClick,
  lidRef,
  jarBodyRef,
  openingRef,
}) {
  return (
    <div className="flex flex-col items-center select-none">
      {/* Interactive Jar Container */}
      <button
        type="button"
        onClick={onClick}
        disabled={disabled || isEmpty}
        aria-label={`${label}: ${countText}. ${actionLabel}`}
        className={`group relative flex flex-col items-center bg-transparent border-0 p-2 focus:outline-none ${
          disabled || isEmpty ? 'cursor-default' : 'cursor-pointer'
        }`}
        style={{ perspective: '900px' }}
      >
        {/* Wooden Screw-Top Lid */}
        <div
          ref={lidRef}
          className="relative z-30 mb-[-4px] flex flex-col items-center"
          style={{
            transformStyle: 'preserve-3d',
            willChange: 'transform',
          }}
        >
          {/* Lid top bevel */}
          <div
            className="h-[10px] w-[108px] rounded-t-[10px] sm:w-[124px]"
            style={{
              background:
                'linear-gradient(90deg, #4b2c1a 0%, #7d4e2d 22%, #9a653f 48%, #6e4124 78%, #3e2213 100%)',
              boxShadow: 'inset 0 2px 3px rgba(255,230,200,0.22), 0 2px 6px rgba(0,0,0,0.7)',
            }}
          />
          {/* Lid grooved body */}
          <div
            className="relative h-[18px] w-[114px] rounded-b-[4px] sm:w-[130px]"
            style={{
              background:
                'repeating-linear-gradient(90deg, rgba(0,0,0,0.18) 0px, rgba(0,0,0,0.18) 2px, transparent 2px, transparent 6px), linear-gradient(90deg, #3c2112 0%, #6d4125 25%, #885634 50%, #5e361d 80%, #341b0e 100%)',
              boxShadow:
                'inset 0 -2px 4px rgba(0,0,0,0.55), 0 4px 10px rgba(0,0,0,0.65)',
            }}
          />
        </div>

        {/* Threaded Glass Neck */}
        <div
          ref={openingRef}
          className="relative z-20 h-[20px] w-[98px] sm:w-[112px]"
          style={{
            background:
              'linear-gradient(90deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.05) 22%, rgba(255,255,255,0.02) 75%, rgba(255,255,255,0.20) 100%)',
            borderLeft: '1.5px solid rgba(255,255,255,0.32)',
            borderRight: '1.5px solid rgba(255,255,255,0.28)',
            boxShadow: 'inset 0 3px 6px rgba(0,0,0,0.65)',
          }}
        >
          {/* Screw threads */}
          <div className="absolute inset-x-0 top-[4px] h-[2px] bg-white/25" />
          <div className="absolute inset-x-0 top-[10px] h-[2px] bg-white/20" />
          <div className="absolute inset-x-0 top-[16px] h-[2px] bg-white/15" />
        </div>

        {/* Curved Glass Shoulders + Body */}
        <div
          ref={jarBodyRef}
          className={`relative z-10 h-[210px] w-[160px] overflow-hidden rounded-t-[34px] rounded-b-[26px] transition-transform duration-300 sm:h-[240px] sm:w-[184px] ${
            !disabled && !isEmpty ? 'group-hover:scale-[1.02]' : ''
          }`}
          style={{
            background:
              'linear-gradient(105deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.04) 18%, rgba(255,255,255,0.015) 55%, rgba(255,255,255,0.06) 85%, rgba(255,255,255,0.18) 100%)',
            border: isActive
              ? '1.5px solid rgba(244, 152, 176, 0.55)'
              : '1.5px solid rgba(255, 255, 255, 0.28)',
            boxShadow:
              'inset 6px 0 14px rgba(255,255,255,0.14), inset -6px 0 14px rgba(255,255,255,0.10), inset 0 -14px 18px rgba(255,255,255,0.12), 0 18px 36px rgba(0,0,0,0.85)',
          }}
        >
          {/* Left vertical glass specular highlight */}
          <div
            className="pointer-events-none absolute top-[18px] bottom-[22px] left-[12px] w-[10px] rounded-full"
            style={{
              background:
                'linear-gradient(180deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0.07) 60%, rgba(255,255,255,0.18) 100%)',
              filter: 'blur(1px)',
            }}
          />

          {/* Right subtle rim reflection */}
          <div
            className="pointer-events-none absolute top-[22px] bottom-[26px] right-[10px] w-[4px] rounded-full"
            style={{
              background: 'rgba(255,255,255,0.16)',
            }}
          />

          {/* Folded Paper Chits Pile inside Jar */}
          <div className="pointer-events-none absolute inset-x-[10px] bottom-[14px] top-[34px]">
            {chits.map((chit) => (
              <div
                key={chit.key}
                className="absolute h-[20px] w-[34px] rounded-[2px] sm:h-[22px] sm:w-[38px]"
                style={{
                  left: `${chit.leftPct}%`,
                  bottom: `${chit.bottomPx}px`,
                  transform: `rotate(${chit.rotateDeg}deg)`,
                  background: chit.tone,
                  zIndex: chit.zIndex,
                  border: '1px solid rgba(43,25,19,0.22)',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.45)',
                }}
              >
                {/* Central single-fold crease */}
                <div className="absolute inset-x-0 top-1/2 h-[1px] bg-[#2b1913]/25" />
              </div>
            ))}
          </div>

          {/* Aged Parchment Jar Label */}
          <div
            className="pointer-events-none absolute top-[44%] left-1/2 z-20 -translate-x-1/2 -translate-y-1/2 rounded-[3px] px-3 py-1.5 text-center shadow-md"
            style={{
              backgroundImage: "url('/aged_parchment.jpg')",
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              border: '1px solid rgba(43,25,19,0.3)',
              minWidth: '104px',
            }}
          >
            <span
              className="block text-[13px] font-medium leading-tight sm:text-[14px]"
              style={{
                color: '#2b1913',
                fontFamily: "'Cormorant Garamond', Georgia, serif",
              }}
            >
              {label}
            </span>
          </div>

          {/* Thick Glass Bottom */}
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[12px]"
            style={{
              background:
                'linear-gradient(180deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.22) 100%)',
              borderTop: '1px solid rgba(255,255,255,0.16)',
            }}
          />
        </div>
      </button>

      {/* Count & Action Control */}
      <div className="mt-3 flex flex-col items-center text-center">
        <span
          className="text-xs tracking-[0.14em] text-white/65"
          style={{ fontFamily: "'Manrope', sans-serif" }}
        >
          {countText}
        </span>

        {isEmpty ? (
          <div className="mt-2 max-w-[190px]">
            <p
              className="text-xs italic text-[#f498b0]/85"
              style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
            >
              {emptyTitle}
            </p>
            {emptySubtitle && (
              <p
                className="mt-0.5 text-[11px] text-white/50"
                style={{ fontFamily: "'Manrope', sans-serif" }}
              >
                {emptySubtitle}
              </p>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            className="mt-2 rounded-full border border-[#f498b0]/35 bg-[#f498b0]/10 px-4 py-1.5 text-xs tracking-wider text-[#f498b0] transition-colors hover:bg-[#f498b0]/20 disabled:cursor-not-allowed disabled:opacity-40"
            style={{ fontFamily: "'Manrope', sans-serif" }}
          >
            {actionLabel}
          </button>
        )}
      </div>
    </div>
  );
}
