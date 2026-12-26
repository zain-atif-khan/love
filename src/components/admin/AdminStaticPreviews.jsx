import React from 'react';
import { MemoryAlbumCover } from '../memory-album/MemoryAlbumCover';
import { MemoryAlbumPage } from '../memory-album/MemoryAlbumPage';
import { buildAlbumPages } from '../memory-album/memoryAlbumHelpers';
import { EditableText, EditableImage, CollectionItemBar } from './InlineEditControls';

export function StaticUniversePreview({
  config,
  universeConfig,
  editMode = false,
  mediaLibrary = [],
  uploadMedia,
  onUpdateMemories,
  onUpdateUniverse,
}) {
  const memories = Array.isArray(config) ? config : config?.memories || [];
  const openingLines = universeConfig?.openingLines || [
    'Of all the moments in my life,',
    "these are the ones I'd live again.",
  ];
  const closingLine = universeConfig?.closingLine || 'Every little moment led me to you.';

  const updateMem = (idx, patch) => {
    const next = [...memories];
    next[idx] = { ...next[idx], ...patch };
    onUpdateMemories?.(next);
  };

  return (
    <div className="min-h-screen w-full bg-black px-6 py-12 text-white">
      <div className="mx-auto max-w-3xl space-y-12">
        <header className="space-y-1 text-center">
          {openingLines.map((line, i) => (
            <EditableText
              key={i}
              as="h2"
              editMode={editMode}
              value={line}
              onChange={(val) => {
                const next = [...openingLines];
                next[i] = val;
                onUpdateUniverse?.({ openingLines: next });
              }}
              className="m-0 block text-3xl italic sm:text-4xl"
              style={{ color: '#f498b0', fontFamily: "'Cormorant Garamond', Georgia, serif" }}
            />
          ))}
        </header>

        <div className="space-y-10">
          {memories.map((mem, idx) => (
            <article
              key={mem.id || idx}
              className="grid gap-6 border border-[#272727] bg-[#0a0a0a] p-5 sm:grid-cols-2 sm:items-center"
            >
              <EditableImage
                src={mem.imageUrl}
                alt={mem.alt || mem.title || `Memory ${idx + 1}`}
                editMode={editMode}
                category="memories"
                mediaLibrary={mediaLibrary}
                uploadMedia={uploadMedia}
                onSelect={(url) => updateMem(idx, { imageUrl: url })}
                className="h-56 w-full object-cover"
              />
              <div className="space-y-2">
                {editMode && (
                  <CollectionItemBar
                    onUp={
                      idx > 0
                        ? () => {
                            const next = [...memories];
                            [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                            onUpdateMemories?.(next);
                          }
                        : undefined
                    }
                    onDown={
                      idx < memories.length - 1
                        ? () => {
                            const next = [...memories];
                            [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                            onUpdateMemories?.(next);
                          }
                        : undefined
                    }
                    onRemove={() => onUpdateMemories?.(memories.filter((_, i) => i !== idx))}
                  />
                )}
                <div className="flex flex-wrap gap-2 text-[11px] tracking-[0.18em] uppercase text-[#f498b0]/80">
                  <EditableText
                    editMode={editMode}
                    value={mem.date}
                    onChange={(v) => updateMem(idx, { date: v })}
                    placeholder="Date"
                  />
                  <span>·</span>
                  <EditableText
                    editMode={editMode}
                    value={mem.location}
                    onChange={(v) => updateMem(idx, { location: v })}
                    placeholder="Location"
                  />
                </div>
                <EditableText
                  as="h3"
                  editMode={editMode}
                  value={mem.title}
                  onChange={(v) => updateMem(idx, { title: v })}
                  className="m-0 block text-2xl font-normal text-white"
                  style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
                />
                <EditableText
                  as="p"
                  multiline
                  editMode={editMode}
                  value={mem.description}
                  onChange={(v) => updateMem(idx, { description: v })}
                  className="m-0 block text-sm leading-relaxed text-white/75"
                />
              </div>
            </article>
          ))}

          {editMode && (
            <div className="text-center">
              <button
                type="button"
                onClick={() =>
                  onUpdateMemories?.([
                    ...memories,
                    {
                      id: `mem-${Date.now()}`,
                      title: 'New Memory',
                      date: '2026',
                      location: '',
                      description: 'Write about this moment...',
                      imageUrl: '/universe/5910735.jpg',
                    },
                  ])
                }
                className="cursor-pointer border border-[#f498b0]/60 bg-transparent px-4 py-2 text-xs uppercase tracking-wider text-[#f498b0]"
              >
                + Add Memory
              </button>
            </div>
          )}
        </div>

        <footer className="border-t border-[#272727] pt-8 text-center">
          <EditableText
            as="p"
            editMode={editMode}
            value={closingLine}
            onChange={(v) => onUpdateUniverse?.({ closingLine: v })}
            className="m-0 inline-block text-xl italic text-[#f498b0]"
            style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
          />
        </footer>
      </div>
    </div>
  );
}

export function StaticAlbumPreview({
  config,
  editMode = false,
  onUpdateAlbum,
}) {
  const pages = buildAlbumPages(config || {});
  const rawPages = config?.pages || [];

  return (
    <div className="min-h-screen w-full bg-black px-6 py-10 text-white">
      <div className="mx-auto flex max-w-4xl flex-col items-center space-y-10">
        <header className="space-y-2 text-center">
          <EditableText
            as="h2"
            editMode={editMode}
            value={config?.heading || "Moments I'd live again."}
            onChange={(v) => onUpdateAlbum?.({ heading: v })}
            className="m-0 block text-3xl italic sm:text-4xl"
            style={{ color: '#f498b0', fontFamily: "'Cormorant Garamond', Georgia, serif" }}
          />
          <EditableText
            as="p"
            editMode={editMode}
            value={config?.subtitle}
            onChange={(v) => onUpdateAlbum?.({ subtitle: v })}
            className="m-0 block text-sm text-white/65"
          />
          {editMode && (
            <button
              type="button"
              onClick={() =>
                onUpdateAlbum?.({
                  pages: [
                    ...rawPages,
                    {
                      id: `page-${Date.now()}`,
                      layout: 'A',
                      title: 'New Memory Page',
                      date: '',
                      location: '',
                      caption: '',
                      photos: [{ src: '/universe/5910735.jpg', alt: '', caption: '' }],
                    },
                  ],
                })
              }
              className="mt-2 cursor-pointer border border-[#f498b0]/60 bg-transparent px-4 py-1.5 text-xs uppercase tracking-wider text-[#f498b0]"
            >
              + Add Page
            </button>
          )}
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

export function StaticQuizPreview({ config, editMode = false, onUpdateQuiz }) {
  const questions = config?.questions || [];

  const updateQuestion = (idx, patch) => {
    const next = [...questions];
    next[idx] = { ...next[idx], ...patch };
    onUpdateQuiz?.({ questions: next });
  };

  return (
    <div className="min-h-screen w-full bg-black px-6 py-10 text-white">
      <div className="mx-auto max-w-2xl space-y-8">
        <header className="space-y-2 text-center">
          <EditableText
            as="h2"
            editMode={editMode}
            value={config?.heading || 'How well do you know me?'}
            onChange={(v) => onUpdateQuiz?.({ heading: v })}
            className="m-0 block text-3xl italic sm:text-4xl"
            style={{ color: '#f498b0', fontFamily: "'Cormorant Garamond', Georgia, serif" }}
          />
          <EditableText
            as="p"
            editMode={editMode}
            value={config?.subtitle}
            onChange={(v) => onUpdateQuiz?.({ subtitle: v })}
            className="m-0 block text-sm text-white/65"
          />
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
            <div className="mb-3 flex items-center justify-between">
              <p className="m-0 text-xs tracking-[0.16em] uppercase" style={{ color: '#795A40' }}>
                Question {idx + 1} of {questions.length}
              </p>
              {editMode && (
                <CollectionItemBar
                  onUp={
                    idx > 0
                      ? () => {
                          const next = [...questions];
                          [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                          onUpdateQuiz?.({ questions: next });
                        }
                      : undefined
                  }
                  onDown={
                    idx < questions.length - 1
                      ? () => {
                          const next = [...questions];
                          [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                          onUpdateQuiz?.({ questions: next });
                        }
                      : undefined
                  }
                  onRemove={() => onUpdateQuiz?.({ questions: questions.filter((_, i) => i !== idx) })}
                />
              )}
            </div>

            <EditableText
              as="h3"
              multiline
              editMode={editMode}
              value={q.question}
              onChange={(v) => updateQuestion(idx, { question: v })}
              className="m-0 mb-5 block text-2xl"
              style={{ color: '#382318', fontFamily: "'Caveat', cursive" }}
            />

            <div className="space-y-2">
              {(q.options || []).map((opt, oIdx) => {
                const isCorrect = opt.id === q.correctId;
                return (
                  <div
                    key={opt.id}
                    className="flex items-center gap-2 px-4 py-2 text-base"
                    style={{
                      border: `1px solid ${isCorrect ? '#3b6e4c' : '#B89B78'}`,
                      color: isCorrect ? '#254d32' : '#493020',
                      fontFamily: "'Cormorant Garamond', Georgia, serif",
                      fontWeight: isCorrect ? 600 : 500,
                    }}
                  >
                    {editMode && (
                      <input
                        type="radio"
                        name={`quiz-correct-${q.id}`}
                        checked={isCorrect}
                        onChange={() => updateQuestion(idx, { correctId: opt.id })}
                        className="accent-[#79263C]"
                      />
                    )}
                    <EditableText
                      editMode={editMode}
                      value={opt.label}
                      onChange={(v) => {
                        const nextOpts = [...(q.options || [])];
                        nextOpts[oIdx] = { ...nextOpts[oIdx], label: v };
                        updateQuestion(idx, { options: nextOpts });
                      }}
                      className="flex-1"
                    />
                    {isCorrect && !editMode ? '✓' : null}
                  </div>
                );
              })}
            </div>

            <div className="mt-4 space-y-1 text-sm" style={{ color: '#654735' }}>
              <EditableText
                as="p"
                editMode={editMode}
                value={q.correctReaction}
                onChange={(v) => updateQuestion(idx, { correctReaction: v })}
                className="m-0 block"
              />
            </div>
          </div>
        ))}

        {editMode && (
          <div className="text-center">
            <button
              type="button"
              onClick={() =>
                onUpdateQuiz?.({
                  questions: [
                    ...questions,
                    {
                      id: `q-${Date.now()}`,
                      question: 'New question?',
                      options: [
                        { id: 'a', label: 'Option A' },
                        { id: 'b', label: 'Option B' },
                      ],
                      correctId: 'a',
                      correctReaction: 'You know me so well.',
                      wrongReaction: 'Close enough!',
                    },
                  ],
                })
              }
              className="cursor-pointer border border-[#f498b0]/60 bg-transparent px-4 py-2 text-xs uppercase tracking-wider text-[#f498b0]"
            >
              + Add Question
            </button>
          </div>
        )}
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
