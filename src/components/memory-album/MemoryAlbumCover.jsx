import React from 'react';
import { BookOpen } from 'lucide-react';

export function MemoryAlbumCover({
  variant = 'front',
  title = 'Our Favourite Little Moments',
  subtitle = 'Every page, a piece of us.',
  initials = 'A & M',
  onOpen,
  isMobile = false,
}) {
  if (variant === 'back') {
    return (
      <div
        className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden select-none"
        style={{
          backgroundColor: '#24130C',
          backgroundImage:
            'radial-gradient(ellipse at 50% 45%, rgba(244,152,176,0.06) 0%, rgba(16,8,5,0.65) 100%)',
        }}
      >
        <div
          className="pointer-events-none absolute inset-[12px] rounded-[2px]"
          style={{ border: '1px solid rgba(212,175,135,0.22)' }}
        />
        <div className="relative z-10 flex flex-col items-center px-6 text-center">
          <span
            className="text-[11px] tracking-[0.28em] uppercase"
            style={{ color: 'rgba(212,175,135,0.7)', fontFamily: "'Manrope', sans-serif" }}
          >
            {initials}
          </span>
          <div className="my-3 h-px w-10" style={{ backgroundColor: 'rgba(244,152,176,0.3)' }} />
          <p
            className="text-base italic"
            style={{ color: '#e6c8b8', fontFamily: "'Cormorant Garamond', Georgia, serif" }}
          >
            Every page, a piece of us.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative flex h-full w-full flex-col items-center justify-between overflow-hidden px-7 py-9 select-none"
      style={{
        backgroundColor: '#24130C',
        backgroundImage:
          'radial-gradient(ellipse at 50% 35%, rgba(110,60,42,0.24) 0%, rgba(24,11,7,0.88) 100%)',
      }}
    >
      {/* Subtle leather grain & double gold/blush frame */}
      <div
        className="pointer-events-none absolute inset-[10px] rounded-[3px]"
        style={{ border: '1px solid rgba(212,175,135,0.32)' }}
      />
      <div
        className="pointer-events-none absolute inset-[15px] rounded-[2px]"
        style={{ border: '1px solid rgba(244,152,176,0.16)' }}
      />

      {/* Top initials */}
      <div className="relative z-10 flex flex-col items-center pt-2">
        <span
          className="text-[11px] font-medium tracking-[0.34em] uppercase"
          style={{ color: 'rgba(212,175,135,0.85)', fontFamily: "'Manrope', sans-serif" }}
        >
          {initials}
        </span>
        <div className="mt-2 h-px w-8" style={{ backgroundColor: 'rgba(212,175,135,0.38)' }} />
      </div>

      {/* Center title & subtitle */}
      <div className="relative z-10 flex flex-col items-center text-center">
        <h2
          className={isMobile ? 'text-[26px] leading-tight' : 'text-[30px] leading-tight'}
          style={{
            color: '#f3d6c8',
            fontFamily: "'Cormorant Garamond', Georgia, serif",
            fontWeight: 500,
            textShadow: '0 2px 10px rgba(0,0,0,0.65)',
          }}
        >
          {title}
        </h2>
        <p
          className="mt-3 max-w-[230px] text-base italic"
          style={{
            color: 'rgba(244,152,176,0.86)',
            fontFamily: "'Caveat', cursive",
            fontSize: '1.15rem',
          }}
        >
          {subtitle}
        </p>
      </div>

      {/* Bottom open prompt */}
      <div className="relative z-10 flex flex-col items-center pb-1">
        {onOpen ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpen();
            }}
            className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-[11px] tracking-[0.2em] uppercase transition-colors hover:bg-white/10"
            style={{
              color: '#f498b0',
              border: '1px solid rgba(244,152,176,0.35)',
              fontFamily: "'Manrope', sans-serif",
            }}
          >
            <BookOpen className="h-3.5 w-3.5" />
            Open Album
          </button>
        ) : (
          <span
            className="text-[10px] tracking-[0.26em] uppercase"
            style={{ color: 'rgba(212,175,135,0.65)', fontFamily: "'Manrope', sans-serif" }}
          >
            Scroll or tap to open
          </span>
        )}
      </div>
    </div>
  );
}
