import React, { useEffect, useState } from 'react';
import { BUCKET_LIST_CONFIG } from '../../config/memoriesConfig';
import { loadFeatureData, saveFeatureData } from '../../utils/worldProgressStorage';

function todayIsoDate() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatReadableDate(iso) {
  if (!iso) return '';
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00` : iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

export function OurFutureBucketList({ experienceId, theme, onBack }) {
  const storageKey = 'bucket-list';

  const [state, setState] = useState(() => {
    const saved = loadFeatureData(experienceId, storageKey, null);
    if (saved && typeof saved === 'object') {
      return {
        customItems: Array.isArray(saved.customItems) ? saved.customItems : [],
        completed: saved.completed && typeof saved.completed === 'object' ? saved.completed : {},
        memories: saved.memories && typeof saved.memories === 'object' ? saved.memories : {},
      };
    }
    return { customItems: [], completed: {}, memories: {} };
  });

  const [showAdd, setShowAdd] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [openMemoryId, setOpenMemoryId] = useState(null);
  const [memoryDraft, setMemoryDraft] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  useEffect(() => {
    saveFeatureData(experienceId, storageKey, state);
  }, [experienceId, state]);

  const allItems = [
    ...BUCKET_LIST_CONFIG.items.map((item) => ({ ...item, isCustom: false })),
    ...state.customItems.map((item) => ({ ...item, isCustom: true })),
  ];

  const completedCount = allItems.filter((item) => Boolean(state.completed[item.id])).length;
  const remainingCount = allItems.length - completedCount;
  const progressPct = allItems.length > 0 ? (completedCount / allItems.length) * 100 : 0;

  const toggleComplete = (id) => {
    setState((prev) => {
      const nextCompleted = { ...prev.completed };
      if (nextCompleted[id]) {
        delete nextCompleted[id];
      } else {
        nextCompleted[id] = todayIsoDate();
      }
      // Preserves any saved memory note even when marked incomplete again
      return { ...prev, completed: nextCompleted };
    });
  };

  const handleAdd = (e) => {
    e.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed) return;
    const entry = {
      id: `custom-${Date.now()}`,
      title: trimmed,
      category: 'Added by us',
      createdAt: todayIsoDate(),
    };
    setState((prev) => ({
      ...prev,
      customItems: [...prev.customItems, entry],
    }));
    setNewTitle('');
    setShowAdd(false);
  };

  const startEdit = (item) => {
    setEditingId(item.id);
    setEditTitle(item.title);
  };

  const saveEdit = (id) => {
    const trimmed = editTitle.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      customItems: prev.customItems.map((it) => (it.id === id ? { ...it, title: trimmed } : it)),
    }));
    setEditingId(null);
    setEditTitle('');
  };

  const confirmDelete = (id) => {
    setState((prev) => {
      const nextCompleted = { ...prev.completed };
      const nextMemories = { ...prev.memories };
      delete nextCompleted[id];
      delete nextMemories[id];
      return {
        customItems: prev.customItems.filter((it) => it.id !== id),
        completed: nextCompleted,
        memories: nextMemories,
      };
    });
    setConfirmDeleteId(null);
  };

  const openMemoryEditor = (id) => {
    setOpenMemoryId(id);
    setMemoryDraft(state.memories[id] || '');
  };

  const saveMemory = (id) => {
    const trimmed = memoryDraft.trim();
    setState((prev) => {
      const nextMemories = { ...prev.memories };
      if (trimmed) nextMemories[id] = trimmed;
      else delete nextMemories[id];
      return { ...prev, memories: nextMemories };
    });
    setOpenMemoryId(null);
    setMemoryDraft('');
  };

  return (
    <main className="max-w-3xl mx-auto px-5 sm:px-8 py-12 sm:py-16">
      <button
        type="button"
        onClick={onBack}
        className="bg-transparent border-0 p-0 mb-8 text-sm cursor-pointer opacity-60 hover:opacity-100 transition-opacity"
        style={{ color: theme.brown }}
      >
        ← Back to Our Little World
      </button>

      <header className="text-center mb-12">
        <h1
          className="text-4xl sm:text-5xl font-normal m-0 mb-3"
          style={{ fontFamily: "'Instrument Serif', Georgia, serif", color: theme.burgundy }}
        >
          {BUCKET_LIST_CONFIG.heading}
        </h1>
        <p className="text-base m-0 opacity-75">{BUCKET_LIST_CONFIG.subtitle}</p>
        <p className="text-[11px] uppercase tracking-[0.16em] mt-4 opacity-45">
          Saved locally on this device — sync requires the future backend
        </p>
      </header>

      {/* Progress Line */}
      <div className="mb-10">
        <div className="flex items-baseline justify-between text-sm mb-2.5">
          <span style={{ color: theme.burgundy }}>
            {completedCount} {completedCount === 1 ? 'memory' : 'memories'} made.
          </span>
          <span className="opacity-60">
            {remainingCount} {remainingCount === 1 ? 'dream' : 'dreams'} waiting.
          </span>
        </div>
        <div
          className="w-full h-[2px] overflow-hidden"
          style={{ backgroundColor: 'rgba(194, 155, 117, 0.28)' }}
        >
          <div
            className="h-full transition-all duration-500"
            style={{ width: `${progressPct}%`, backgroundColor: theme.burgundy }}
          />
        </div>
      </div>

      {/* Handwritten Notebook */}
      <section
        className="border px-6 sm:px-10 py-6 sm:py-8"
        style={{
          backgroundColor: theme.ivory,
          borderColor: 'rgba(194, 155, 117, 0.42)',
          backgroundImage:
            'repeating-linear-gradient(to bottom, transparent, transparent 43px, rgba(194, 155, 117, 0.14) 44px)',
        }}
      >
        <ul className="list-none m-0 p-0 divide-y" style={{ borderColor: 'rgba(194, 155, 117, 0.20)' }}>
          {allItems.map((item) => {
            const doneDate = state.completed[item.id];
            const isDone = Boolean(doneDate);
            const savedMemory = state.memories[item.id];
            const isEditing = editingId === item.id;
            const isConfirmingDelete = confirmDeleteId === item.id;

            return (
              <li
                key={item.id}
                className="py-4 first:pt-1 last:pb-1"
                style={{ borderColor: 'rgba(194, 155, 117, 0.22)' }}
              >
                <div className="flex items-start gap-4">
                  {/* Custom Outlined Checkbox with Animated Burgundy Checkmark */}
                  <button
                    type="button"
                    onClick={() => toggleComplete(item.id)}
                    aria-label={isDone ? `Mark "${item.title}" incomplete` : `Mark "${item.title}" complete`}
                    className="mt-1.5 w-6 h-6 shrink-0 bg-transparent border p-0 flex items-center justify-center cursor-pointer transition-colors"
                    style={{
                      borderColor: isDone ? theme.burgundy : theme.gold,
                    }}
                  >
                    <svg width="16" height="16" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                      <path
                        d="M3.5 9.5 L7.2 13 L14.5 5"
                        stroke={theme.burgundy}
                        strokeWidth="1.9"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        style={{
                          strokeDasharray: 22,
                          strokeDashoffset: isDone ? 0 : 22,
                          transition: 'stroke-dashoffset 0.4s ease',
                        }}
                      />
                    </svg>
                  </button>

                  <div className="flex-1 min-w-0">
                    {isEditing ? (
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          className="flex-1 px-3 py-1.5 border bg-transparent text-base"
                          style={{
                            borderColor: theme.gold,
                            color: theme.brown,
                            fontFamily: "'Manrope', sans-serif",
                          }}
                          autoFocus
                        />
                        <div className="flex gap-3 text-xs">
                          <button
                            type="button"
                            onClick={() => saveEdit(item.id)}
                            className="bg-transparent border-0 p-0 cursor-pointer underline underline-offset-4"
                            style={{ color: theme.burgundy }}
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="bg-transparent border-0 p-0 cursor-pointer opacity-60"
                            style={{ color: theme.brown }}
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <span
                        className="relative inline-block text-2xl sm:text-[1.7rem] leading-snug transition-opacity"
                        style={{
                          fontFamily: "'Caveat', cursive",
                          color: theme.burgundy,
                          opacity: isDone ? 0.65 : 1,
                        }}
                      >
                        {item.title}
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-1/2 h-[1.5px] pointer-events-none transition-all duration-500"
                          style={{
                            width: isDone ? '100%' : '0%',
                            backgroundColor: theme.burgundy,
                            opacity: 0.7,
                          }}
                        />
                      </span>
                    )}

                    {/* Completion Date & Optional Memory Controls */}
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                      {isDone && (
                        <span className="opacity-65">
                          Completed {formatReadableDate(doneDate)}
                        </span>
                      )}

                      {(isDone || savedMemory) && openMemoryId !== item.id && (
                        <button
                          type="button"
                          onClick={() => openMemoryEditor(item.id)}
                          className="bg-transparent border-0 p-0 cursor-pointer underline underline-offset-4 opacity-75 hover:opacity-100"
                          style={{ color: theme.burgundy }}
                        >
                          {savedMemory ? 'Edit memory' : 'Add a memory'}
                        </button>
                      )}

                      {item.isCustom && !isEditing && !isConfirmingDelete && (
                        <>
                          <button
                            type="button"
                            onClick={() => startEdit(item)}
                            className="bg-transparent border-0 p-0 cursor-pointer opacity-55 hover:opacity-100"
                            style={{ color: theme.brown }}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            className="bg-transparent border-0 p-0 cursor-pointer opacity-55 hover:opacity-100"
                            style={{ color: theme.burgundy }}
                          >
                            Delete
                          </button>
                        </>
                      )}

                      {isConfirmingDelete && (
                        <span className="inline-flex items-center gap-3">
                          <span className="opacity-75">Delete this dream?</span>
                          <button
                            type="button"
                            onClick={() => confirmDelete(item.id)}
                            className="bg-transparent border-0 p-0 cursor-pointer underline underline-offset-4"
                            style={{ color: theme.burgundy }}
                          >
                            Yes, delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="bg-transparent border-0 p-0 cursor-pointer opacity-60"
                            style={{ color: theme.brown }}
                          >
                            Keep
                          </button>
                        </span>
                      )}
                    </div>

                    {/* Saved Memory Note */}
                    {savedMemory && openMemoryId !== item.id && (
                      <p
                        className="mt-2 mb-0 text-sm opacity-80 italic border-l-2 pl-3"
                        style={{ borderColor: theme.blush, color: theme.brown }}
                      >
                        {savedMemory}
                      </p>
                    )}

                    {/* Inline Memory Editor */}
                    {openMemoryId === item.id && (
                      <div className="mt-3 flex flex-col gap-2 max-w-lg">
                        <textarea
                          rows={2}
                          value={memoryDraft}
                          onChange={(e) => setMemoryDraft(e.target.value)}
                          placeholder="Write a short note about how it felt..."
                          className="w-full p-2.5 border bg-transparent text-sm resize-y"
                          style={{ borderColor: theme.gold, color: theme.brown }}
                        />
                        <div className="flex items-center gap-4 text-xs">
                          <button
                            type="button"
                            onClick={() => saveMemory(item.id)}
                            className="bg-transparent border-0 p-0 cursor-pointer underline underline-offset-4"
                            style={{ color: theme.burgundy }}
                          >
                            Save note
                          </button>
                          <button
                            type="button"
                            onClick={() => setOpenMemoryId(null)}
                            className="bg-transparent border-0 p-0 cursor-pointer opacity-60"
                            style={{ color: theme.brown }}
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        {/* Add Another Little Dream */}
        <div
          className="mt-6 pt-5 border-t"
          style={{ borderColor: 'rgba(194, 155, 117, 0.28)' }}
        >
          {!showAdd ? (
            <button
              type="button"
              onClick={() => setShowAdd(true)}
              className="bg-transparent border-0 p-0 text-sm cursor-pointer underline underline-offset-4 hover:opacity-75 transition-opacity"
              style={{ color: theme.burgundy }}
            >
              {BUCKET_LIST_CONFIG.addLabel}
            </button>
          ) : (
            <form onSubmit={handleAdd} className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Write a dream we should chase together..."
                className="flex-1 px-3 py-2 border bg-transparent text-sm"
                style={{ borderColor: theme.gold, color: theme.brown }}
                autoFocus
              />
              <div className="flex items-center gap-4">
                <button
                  type="submit"
                  className="bg-transparent border px-4 py-2 text-xs uppercase tracking-[0.16em] cursor-pointer hover:opacity-80 transition-opacity"
                  style={{ borderColor: theme.burgundy, color: theme.burgundy }}
                >
                  Add
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowAdd(false);
                    setNewTitle('');
                  }}
                  className="bg-transparent border-0 p-0 text-xs cursor-pointer opacity-60"
                  style={{ color: theme.brown }}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      </section>

      <p
        className="text-center text-2xl sm:text-3xl mt-12 mb-0"
        style={{ fontFamily: "'Caveat', cursive", color: theme.burgundy }}
      >
        {BUCKET_LIST_CONFIG.closingMessage}
      </p>
    </main>
  );
}
