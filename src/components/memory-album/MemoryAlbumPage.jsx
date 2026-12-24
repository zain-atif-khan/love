import React, { useState } from 'react';
import { MapPin, Sparkles } from 'lucide-react';

const INK = '#2b1913';
const INK_MUTED = 'rgba(43, 25, 19, 0.72)';

function PhotoFrame({ photo, onSelectPhoto, className = '', imgClassName = '', rotateDeg = 0 }) {
  if (!photo?.src) return null;
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onSelectPhoto?.(photo, e.currentTarget);
      }}
      className={`group relative block overflow-hidden rounded-[3px] bg-[#f7efe2] p-1.5 pb-4 text-left shadow-md transition-transform duration-200 hover:scale-[1.02] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#79263c] ${className}`}
      style={{
        transform: rotateDeg ? `rotate(${rotateDeg}deg)` : undefined,
        border: '1px solid rgba(43, 25, 19, 0.16)',
      }}
      aria-label={`View photograph: ${photo.alt || photo.caption || 'Memory'}`}
    >
      <div className="relative h-full w-full overflow-hidden rounded-[2px] bg-[#1a110d]">
        <img
          src={photo.src}
          alt={photo.alt || 'Memory photograph'}
          className={`h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03] ${imgClassName}`}
          loading="lazy"
        />
      </div>
      {photo.caption && (
        <span
          className="mt-1 block truncate px-1 text-center text-[11px]"
          style={{ color: INK_MUTED, fontFamily: "'Caveat', cursive" }}
        >
          {photo.caption}
        </span>
      )}
    </button>
  );
}

function FoldedNote({ note }) {
  const [open, setOpen] = useState(false);
  if (!note) return null;

  return (
    <div className="mt-2">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium transition-colors"
        style={{
          backgroundColor: open ? 'rgba(121, 38, 60, 0.14)' : 'rgba(43, 25, 19, 0.08)',
          color: '#5a1e2e',
          border: '1px dashed rgba(121, 38, 60, 0.35)',
          fontFamily: "'Manrope', sans-serif",
        }}
      >
        <Sparkles className="h-3 w-3" />
        {open ? 'Hide tucked note' : 'Read tucked note'}
      </button>
      {open && (
        <div
          className="mt-1.5 rounded-[3px] px-3 py-2 text-[13px] leading-snug shadow-sm"
          style={{
            backgroundColor: 'rgba(255, 248, 235, 0.82)',
            border: '1px solid rgba(43, 25, 19, 0.18)',
            color: INK,
            fontFamily: "'Caveat', cursive",
          }}
        >
          {note}
        </div>
      )}
    </div>
  );
}

export function MemoryAlbumPage({ page, onSelectPhoto, isMobile = false }) {
  if (!page || page.isBlank) {
    return (
      <div
        className="relative h-full w-full"
        style={{
          backgroundImage: "url('/aged_parchment.jpg')",
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />
    );
  }

  if (page.isClosing) {
    return (
      <div
        className="relative flex h-full w-full flex-col items-center justify-center px-7 py-8 text-center"
        style={{
          backgroundImage: "url('/aged_parchment.jpg')",
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          color: INK,
        }}
      >
        <div className="max-w-[270px] space-y-4">
          {(page.closingLines || []).map((line, idx) => (
            <p
              key={idx}
              className={idx === 0 ? 'text-xl leading-relaxed' : 'text-lg leading-relaxed italic'}
              style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", color: INK }}
            >
              {line}
            </p>
          ))}
          {page.signature && (
            <p
              className="pt-4 text-2xl"
              style={{ fontFamily: "'Caveat', cursive", color: '#5a1e2e' }}
            >
              {page.signature}
            </p>
          )}
        </div>
      </div>
    );
  }

  const photos = page.photos || [];
  const layout = page.layout || 'A';

  return (
    <div
      className="relative flex h-full w-full flex-col justify-between overflow-hidden px-5 py-5 select-none"
      style={{
        backgroundImage: "url('/aged_parchment.jpg')",
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        color: INK,
      }}
    >
      {/* Header: date & location */}
      <div className="flex items-center justify-between border-b border-[#2b1913]/15 pb-1.5 text-[10px] tracking-[0.14em] uppercase">
        <span style={{ color: INK_MUTED, fontFamily: "'Manrope', sans-serif" }}>
          {page.date || ''}
        </span>
        {page.location && (
          <span
            className="inline-flex items-center gap-1"
            style={{ color: INK_MUTED, fontFamily: "'Manrope', sans-serif" }}
          >
            <MapPin className="h-2.5 w-2.5" />
            {page.location}
          </span>
        )}
      </div>

      {/* Body by layout A-F */}
      <div className="my-2 flex flex-1 flex-col justify-center gap-2.5 overflow-hidden">
        <h3
          className={isMobile ? 'text-[20px] leading-tight' : 'text-[21px] leading-tight'}
          style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", fontWeight: 600, color: INK }}
        >
          {page.title}
        </h3>

        {layout === 'A' && (
          <>
            <PhotoFrame
              photo={photos[0]}
              onSelectPhoto={onSelectPhoto}
              className={isMobile ? 'h-[195px] w-full' : 'h-[210px] w-full'}
              rotateDeg={-0.6}
            />
            <p
              className="text-[13px] leading-relaxed"
              style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", color: INK }}
            >
              {page.caption}
            </p>
          </>
        )}

        {layout === 'B' && (
          <>
            <div className="grid grid-cols-2 gap-2.5">
              <PhotoFrame
                photo={photos[0]}
                onSelectPhoto={onSelectPhoto}
                className="h-[155px] w-full"
                rotateDeg={-1.5}
              />
              <PhotoFrame
                photo={photos[1]}
                onSelectPhoto={onSelectPhoto}
                className="mt-2 h-[155px] w-full"
                rotateDeg={1.4}
              />
            </div>
            <p
              className="text-[13px] leading-relaxed"
              style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", color: INK }}
            >
              {page.caption}
            </p>
          </>
        )}

        {layout === 'C' && (
          <>
            <p
              className="text-[13px] leading-relaxed"
              style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", color: INK }}
            >
              {page.caption}
            </p>
            <PhotoFrame
              photo={photos[0]}
              onSelectPhoto={onSelectPhoto}
              className={isMobile ? 'h-[195px] w-full' : 'h-[210px] w-full'}
              rotateDeg={0.8}
            />
          </>
        )}

        {layout === 'D' && (
          <>
            {page.quote && (
              <blockquote
                className="border-l-2 border-[#79263c]/40 pl-3 text-[15px] italic leading-snug"
                style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", color: '#4a1b26' }}
              >
                {page.quote}
              </blockquote>
            )}
            <PhotoFrame
              photo={photos[0]}
              onSelectPhoto={onSelectPhoto}
              className="h-[155px] w-full"
              rotateDeg={-0.5}
            />
            <p
              className="text-[12.5px] leading-relaxed"
              style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", color: INK }}
            >
              {page.caption}
            </p>
          </>
        )}

        {layout === 'E' && (
          <>
            <div className="grid grid-cols-3 gap-2">
              {photos.slice(0, 3).map((p, i) => (
                <PhotoFrame
                  key={i}
                  photo={p}
                  onSelectPhoto={onSelectPhoto}
                  className="h-[135px] w-full"
                  rotateDeg={i === 0 ? -2 : i === 1 ? 0.5 : 2}
                />
              ))}
            </div>
            <p
              className="text-[13px] leading-relaxed"
              style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", color: INK }}
            >
              {page.caption}
            </p>
          </>
        )}

        {layout === 'F' && (
          <>
            <div className="flex items-start gap-3">
              <PhotoFrame
                photo={photos[0]}
                onSelectPhoto={onSelectPhoto}
                className="h-[165px] w-[48%] shrink-0"
                rotateDeg={-1.2}
              />
              <p
                className="text-[13px] leading-relaxed"
                style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", color: INK }}
              >
                {page.caption}
              </p>
            </div>
          </>
        )}

        <FoldedNote note={page.hiddenNote} />
      </div>

      {/* Footer page number */}
      <div className="flex items-center justify-end border-t border-[#2b1913]/12 pt-1">
        <span
          className="text-[10px] tracking-[0.18em]"
          style={{ color: INK_MUTED, fontFamily: "'Manrope', sans-serif" }}
        >
          {String(page.pageNumber || '').padStart(2, '0')}
        </span>
      </div>
    </div>
  );
}
