import React from 'react';
import { MemoryAlbumCover } from '../memory-album/MemoryAlbumCover';
import { MemoryAlbumPage } from '../memory-album/MemoryAlbumPage';
import { buildAlbumPages } from '../memory-album/memoryAlbumHelpers';

export function StaticUniversePreview({ config }) {
  const memories = config?.memories || [];
  return (
    <div className="min-h-screen w-full bg-black px-6 py-12 text-white">
      <div className="mx-auto max-w-3xl space-y-12">
        <header className="text-center">
          <h2
            className="m-0 text-3xl italic sm:text-4xl"
            style={{ color: '#f498b0', fontFamily: "'Cormorant Garamond', Georgia, serif" }}
          >
            {config?.openingHeading || 'Universe of Memories'}
          </h2>
          {config?.openingSubtitle && (
            <p className="mt-2 text-sm text-white/65">{config.openingSubtitle}</p>
          )}
        </header>

        <div className="space-y-10">
          {memories.map((mem, idx) => (
            <article
              key={mem.id || idx}
              className="grid gap-6 border border-[#272727] bg-[#0a0a0a] p-5 sm:grid-cols-2 sm:items-center"
            >
              {mem.imageUrl && (
                <img
                  src={mem.imageUrl}
                  alt={mem.alt || mem.title || `Memory ${idx + 1}`}
                  className="h-56 w-full object-cover"
                />
              )}
              <div className="space-y-2">
                <p className="m-0 text-[11px] tracking-[0.18em] uppercase text-[#f498b0]/80">
                  {mem.date} {mem.location ? `· ${mem.location}` : ''}
                </p>
                <h3
                  className="m-0 text-2xl font-normal text-white"
                  style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
                >
                  {mem.title}
                </h3>
                <p className="m-0 text-sm leading-relaxed text-white/75">{mem.description}</p>
              </div>
            </article>
          ))}
        </div>

        <footer className="border-t border-[#272727] pt-8 text-center">
          <p
            className="m-0 text-xl italic text-[#f498b0]"
            style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
          >
            {config?.closingMessage || 'Every star in our sky is a memory with you.'}
          </p>
        </footer>
      </div>
    </div>
  );
}

export function StaticAlbumPreview({ config }) {
  const pages = buildAlbumPages(config || {});
  return (
    <div className="min-h-screen w-full bg-black px-6 py-10 text-white">
      <div className="mx-auto flex max-w-4xl flex-col items-center space-y-10">
        <header className="text-center">
          <h2
            className="m-0 text-3xl italic sm:text-4xl"
            style={{ color: '#f498b0', fontFamily: "'Cormorant Garamond', Georgia, serif" }}
          >
            {config?.heading || "Moments I'd live again."}
          </h2>
          <p className="mt-2 text-sm text-white/65">{config?.subtitle}</p>
        </header>

        <div className="grid gap-8 sm:grid-cols-2">
          <div className="h-[515px] w-[360px] max-w-full overflow-hidden shadow-2xl">
            <MemoryAlbumCover
              variant="front"
              title={config?.coverTitle}
              subtitle={config?.coverSubtitle}
              initials={config?.coverInitials}
            />
          </div>

          {pages.map((page) => (
            <div key={page.id} className="h-[515px] w-[360px] max-w-full overflow-hidden shadow-2xl">
              <MemoryAlbumPage page={page} />
            </div>
          ))}

          <div className="h-[515px] w-[360px] max-w-full overflow-hidden shadow-2xl">
            <MemoryAlbumCover variant="back" initials={config?.coverInitials} />
          </div>
        </div>
      </div>
    </div>
  );
}

export function StaticQuizPreview({ config }) {
  const questions = config?.questions || [];
  return (
    <div className="min-h-screen w-full bg-black px-6 py-10 text-white">
      <div className="mx-auto max-w-2xl space-y-8">
        <header className="text-center">
          <h2
            className="m-0 text-3xl italic sm:text-4xl"
            style={{ color: '#f498b0', fontFamily: "'Cormorant Garamond', Georgia, serif" }}
          >
            {config?.heading || 'How well do you know me?'}
          </h2>
          <p className="mt-2 text-sm text-white/65">{config?.subtitle}</p>
        </header>

        {questions.map((q, idx) => (
          <div
            key={q.id || idx}
            className="px-7 py-8 sm:px-12 sm:py-10"
            style={{
              backgroundImage: "url('/aged_parchment.jpg')",
              backgroundSize: '100% 100%',
              backgroundRepeat: 'no-repeat',
            }}
          >
            <p className="m-0 mb-3 text-xs tracking-[0.16em] uppercase" style={{ color: '#795A40' }}>
              Question {idx + 1} of {questions.length}
            </p>
            <h3
              className="m-0 mb-5 text-2xl"
              style={{ color: '#382318', fontFamily: "'Caveat', cursive" }}
            >
              {q.question}
            </h3>
            <div className="space-y-2">
              {(q.options || []).map((opt) => {
                const isCorrect = opt.id === q.correctId;
                return (
                  <div
                    key={opt.id}
                    className="px-4 py-2 text-base"
                    style={{
                      border: `1px solid ${isCorrect ? '#3b6e4c' : '#B89B78'}`,
                      color: isCorrect ? '#254d32' : '#493020',
                      fontFamily: "'Cormorant Garamond', Georgia, serif",
                      fontWeight: isCorrect ? 600 : 500,
                    }}
                  >
                    {opt.label} {isCorrect ? '✓' : ''}
                  </div>
                );
              })}
            </div>
            <p className="mt-4 mb-0 text-sm" style={{ color: '#654735' }}>
              Correct reaction: {q.correctReaction}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function StaticCinematicPreview({ title, lockedParticle, lines = [], note }) {
  return (
    <div className="flex min-h-[460px] w-full flex-col items-center justify-center bg-black px-8 py-14 text-center text-white">
      <h2
        className="m-0 text-3xl italic sm:text-4xl"
        style={{ color: '#f498b0', fontFamily: "'Cormorant Garamond', Georgia, serif" }}
      >
        {title}
      </h2>
      {lines.length > 0 && (
        <div className="mt-6 max-w-xl space-y-3">
          {lines.map((line, i) => (
            <p
              key={i}
              className="m-0 text-lg leading-relaxed text-white/85"
              style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
            >
              {line}
            </p>
          ))}
        </div>
      )}
      {lockedParticle && (
        <p className="mt-6 border border-[#272727] px-4 py-2 text-xs text-[#999999]">
          Fixed particle artwork — cannot be edited.
        </p>
      )}
      {note && <p className="mt-3 text-xs text-white/50">{note}</p>}
    </div>
  );
}
