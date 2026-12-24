import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { MEMORY_ALBUM_CONFIG } from '../../config/memoriesConfig';
import { MemoryAlbumBook } from '../memory-album/MemoryAlbumBook';

export function MemoryAlbum({
  experienceId = 'default',
  config = MEMORY_ALBUM_CONFIG,
  onBack,
}) {
  return (
    <div className="min-h-screen w-full bg-black text-white">
      {/* Editorial header */}
      <header className="relative z-30 mx-auto flex max-w-4xl flex-col items-center px-6 pt-10 pb-4 text-center">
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
          {config.heading}
        </h1>
        <p
          className="mt-2.5 max-w-lg text-sm text-white/65 sm:text-base"
          style={{ fontFamily: "'Manrope', sans-serif" }}
        >
          {config.subtitle}
        </p>
      </header>

      {/* Interactive Desktop / Mobile Memory Album Book */}
      <MemoryAlbumBook experienceId={experienceId} config={config} />
    </div>
  );
}

export default MemoryAlbum;
