import React, { useState } from 'react';
import { FIXED_PARTICLE_ELEMENTS } from '../../config/experienceSchema';
import { MediaPicker } from './MediaPicker';

function normalizeSmartDate(raw) {
  const s = String(raw || '').trim();
  const digits = s.replace(/\D/g, '');
  if (digits.length === 8) {
    // Detect DDMMYYYY vs YYYYMMDD
    if (Number(digits.slice(0, 4)) >= 1900 && Number(digits.slice(0, 4)) <= 2100) {
      return `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6, 8)}`;
    }
    return `${digits.slice(4, 8)}-${digits.slice(2, 4)}-${digits.slice(0, 2)}`;
  }
  return raw;
}

function Field({ label, value, onChange, multiline = false, type = 'text', hint }) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-xs tracking-wider uppercase text-white/65">{label}</span>
      {multiline ? (
        <textarea
          rows={3}
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          className="w-full border border-white/15 bg-black px-3 py-2 text-sm text-white focus:border-[#f498b0] focus:outline-none"
        />
      ) : (
        <input
          type={type}
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          className="w-full border border-white/15 bg-black px-3 py-2 text-sm text-white focus:border-[#f498b0] focus:outline-none"
        />
      )}
      {hint && <span className="block text-[11px] text-white/45">{hint}</span>}
    </label>
  );
}

export function OverviewEditor({ draft, publishedMeta, onNavigate, onPublish, saving }) {
  const world = draft.world || {};
  const memories = draft.cinematic?.memories?.memories || [];
  const albumPages = world.memoryAlbum?.pages || [];
  const hearts = world.secretHearts?.hearts || [];
  const reasons = world.reasonsJar?.reasons || [];
  const songs = world.soundtrack?.songs || [];
  const envelopes = world.openWhen?.envelopes || [];

  const stats = [
    { label: 'Memories (Universe)', value: memories.length },
    { label: 'Album Pages', value: albumPages.length },
    { label: 'Secret Hearts', value: hearts.length },
    { label: 'Love Notes (Jar)', value: reasons.length },
    { label: 'Songs', value: songs.length },
    { label: 'Open When Letters', value: envelopes.length },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h2 className="m-0 text-2xl font-normal text-[#f498b0]" style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}>
          Experience Overview
        </h2>
        <p className="mt-1 text-xs text-white/55">
          {draft.identity?.partnerName || 'Sender'} & {draft.identity?.recipientName || 'Recipient'} · Revision #{publishedMeta.revision || 0}
          {publishedMeta.publishedAt ? ` · Last published ${new Date(publishedMeta.publishedAt).toLocaleString()}` : ' · Not published yet'}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {stats.map((s) => (
          <div key={s.label} className="border border-white/10 bg-black p-4">
            <div className="text-2xl text-[#f498b0] tabular-nums">{s.value}</div>
            <div className="mt-1 text-xs text-white/55">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => onNavigate('personal')}
          className="cursor-pointer border border-white/20 bg-transparent px-4 py-2 text-xs tracking-wider uppercase text-white hover:border-[#f498b0] hover:text-[#f498b0]"
        >
          Edit Personalization
        </button>
        <button
          type="button"
          onClick={() => onNavigate('media')}
          className="cursor-pointer border border-white/20 bg-transparent px-4 py-2 text-xs tracking-wider uppercase text-white hover:border-[#f498b0] hover:text-[#f498b0]"
        >
          Manage Media
        </button>
        <button
          type="button"
          onClick={onPublish}
          disabled={saving}
          className="cursor-pointer border border-[#f498b0]/60 bg-transparent px-4 py-2 text-xs tracking-wider uppercase text-[#f498b0] hover:bg-[#f498b0]/10 disabled:opacity-40"
        >
          {saving ? 'Publishing...' : 'Publish Changes'}
        </button>
      </div>
    </div>
  );
}

export function PersonalInfoEditor({ draft, updateDraft }) {
  const id = draft.identity || {};
  const setIdentity = (key, val) =>
    updateDraft((prev) => ({
      ...prev,
      identity: { ...(prev.identity || {}), [key]: val },
    }));

  return (
    <div className="space-y-6">
      <h2 className="m-0 text-2xl font-normal text-[#f498b0]" style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}>
        Personal Information
      </h2>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Sender Name" value={id.partnerName} onChange={(v) => setIdentity('partnerName', v)} />
        <Field label="Recipient Name" value={id.recipientName} onChange={(v) => setIdentity('recipientName', v)} />
        <Field label="Couple Initials (Regular Text)" value={id.coupleInitials} onChange={(v) => setIdentity('coupleInitials', v)} />
      </div>

      <div className="border border-white/10 p-4">
        <p className="m-0 mb-2 text-xs tracking-wider uppercase text-[#f498b0]">
          Locked Particle-Generated Elements (Read-Only)
        </p>
        <ul className="m-0 list-disc space-y-1 pl-4 text-xs text-white/55">
          {FIXED_PARTICLE_ELEMENTS.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function CinematicEditor({ draft, updateDraft, uploadMedia, selectedId, selectedLabel }) {
  const cinematic = draft.cinematic || {};
  const voice = cinematic.voiceConfession || {};
  const proposal = cinematic.finalProposal || {};
  const memoriesCfg = cinematic.memories;
  const memories = Array.isArray(memoriesCfg) ? memoriesCfg : memoriesCfg?.memories || [];

  const updateVoice = (k, v) =>
    updateDraft((p) => ({
      ...p,
      cinematic: { ...p.cinematic, voiceConfession: { ...(p.cinematic?.voiceConfession || {}), [k]: v } },
    }));

  const updateProposal = (k, v) =>
    updateDraft((p) => ({
      ...p,
      cinematic: { ...p.cinematic, finalProposal: { ...(p.cinematic?.finalProposal || {}), [k]: v } },
    }));

  const updateMemory = (idx, key, val) =>
    updateDraft((p) => {
      const prevMems = p.cinematic?.memories;
      const list = [...(Array.isArray(prevMems) ? prevMems : prevMems?.memories || [])];
      list[idx] = { ...list[idx], [key]: val };
      return {
        ...p,
        cinematic: {
          ...p.cinematic,
          memories: Array.isArray(prevMems) ? list : { ...(prevMems || {}), memories: list },
        },
      };
    });

  const handleMemoryPhoto = async (idx, file) => {
    if (!file || !uploadMedia) return;
    try {
      const res = await uploadMedia('memories', file);
      updateMemory(idx, 'imageUrl', res.url);
    } catch {
      // ignore upload error
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="m-0 text-xl font-normal text-[#f498b0]" style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}>
        {selectedLabel || 'Section Editor'}
      </h2>

      {selectedId === 'cin-universe' && (
        <div className="space-y-4">
          {memories.map((mem, idx) => (
            <div key={mem.id || idx} className="space-y-2 border-t border-white/10 pt-3">
              <span className="block text-xs text-[#f498b0]">Memory #{idx + 1}</span>
              {mem.imageUrl && (
                <img src={mem.imageUrl} alt={mem.title || ''} className="h-24 w-full object-cover border border-[#272727]" />
              )}
              <MediaPicker
                type="image"
                category="memories"
                activeUrl={mem.imageUrl}
                mediaLibrary={draft.mediaLibrary || []}
                uploadMedia={uploadMedia}
                onSelect={(url) => updateMemory(idx, 'imageUrl', url)}
              />
              <Field label="Title" value={mem.title} onChange={(v) => updateMemory(idx, 'title', v)} />
              <Field label="Date" value={mem.date} onChange={(v) => updateMemory(idx, 'date', v)} />
              <Field label="Location" value={mem.location} onChange={(v) => updateMemory(idx, 'location', v)} />
              <Field label="Description" value={mem.description} onChange={(v) => updateMemory(idx, 'description', v)} multiline />
            </div>
          ))}
        </div>
      )}

      {selectedId === 'cin-voice' && (
        <div className="space-y-4">
          <Field
            label="Opening Lines"
            value={(voice.openingLines || []).join('\n')}
            onChange={(v) => updateVoice('openingLines', v.split('\n'))}
            multiline
          />
          <Field
            label="Closing Lines"
            value={(voice.closingLines || []).join('\n')}
            onChange={(v) => updateVoice('closingLines', v.split('\n'))}
            multiline
          />
          <MediaPicker
            type="audio"
            category="voice-messages"
            activeUrl={voice.audioUrl}
            mediaLibrary={draft.mediaLibrary || []}
            uploadMedia={uploadMedia}
            onSelect={(url) => updateVoice('audioUrl', url)}
          />
        </div>
      )}

      {selectedId === 'cin-final' && (
        <div className="space-y-4">
          <Field label="Introductory Message" value={proposal.introMessage} onChange={(v) => updateProposal('introMessage', v)} multiline />
          <Field label="Proposal Question" value={proposal.question} onChange={(v) => updateProposal('question', v)} />
        </div>
      )}

      {!['cin-universe', 'cin-voice', 'cin-final'].includes(selectedId) && (
        <p className="border border-[#272727] p-3 text-xs text-[#999999]">
          This section contains fixed particle artwork.
        </p>
      )}
    </div>
  );
}

export function WorldEditor({ draft, updateDraft, selectedId, onUnfillHearts, uploadMedia, selectedAlbumKey, onSelectAlbumKey, selectedQuizId, onSelectQuizId }) {
  const world = draft.world || {};
  const tab =
    selectedId === 'world-home'
      ? 'home'
      : selectedId === 'world-hearts'
        ? 'hearts'
        : selectedId === 'world-soundtrack'
          ? 'soundtrack'
          : selectedId === 'world-places'
            ? 'places'
            : selectedId === 'world-album'
              ? 'album'
              : selectedId === 'world-quiz'
                ? 'quiz'
                : selectedId === 'world-likely'
                  ? 'likely'
                  : selectedId === 'world-openwhen'
                    ? 'openwhen'
                    : selectedId === 'world-reasons'
                      ? 'reasons'
                      : selectedId === 'world-bucket'
                        ? 'bucket'
                        : selectedId === 'world-dates'
                          ? 'dates'
                          : selectedId === 'world-future'
                            ? 'future'
                            : 'hearts';

  const [bulkReasons, setBulkReasons] = useState('');
  const reasons = world.reasonsJar?.reasons || [];
  const hearts = world.secretHearts?.secrets || [];

  const updateHeart = (idx, key, val) =>
    updateDraft((p) => {
      const list = [...(p.world?.secretHearts?.secrets || [])];
      list[idx] = { ...list[idx], [key]: val };
      return {
        ...p,
        world: { ...p.world, secretHearts: { ...(p.world?.secretHearts || {}), secrets: list } },
      };
    });

  const addHeart = () =>
    updateDraft((p) => {
      const list = [...(p.world?.secretHearts?.secrets || [])];
      list.push({ id: `heart-${Date.now()}`, message: 'A new little secret.' });
      return {
        ...p,
        world: { ...p.world, secretHearts: { ...(p.world?.secretHearts || {}), secrets: list } },
      };
    });

  const removeHeart = (idx) =>
    updateDraft((p) => {
      const list = (p.world?.secretHearts?.secrets || []).filter((_, i) => i !== idx);
      return {
        ...p,
        world: { ...p.world, secretHearts: { ...(p.world?.secretHearts || {}), secrets: list } },
      };
    });

  const handleAddBulkReasons = () => {
    const lines = bulkReasons
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;
    const newItems = lines.map((text, i) => ({
      id: `r-${Date.now()}-${i}`,
      text,
    }));
    updateDraft((prev) => ({
      ...prev,
      world: {
        ...prev.world,
        reasonsJar: {
          ...(prev.world?.reasonsJar || {}),
          reasons: [...(prev.world?.reasonsJar?.reasons || []), ...newItems],
        },
      },
    }));
    setBulkReasons('');
  };

  return (
    <div className="space-y-6">
      <h2 className="m-0 text-xl font-normal text-[#f498b0]" style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}>
        {tab === 'hearts'
          ? 'Secret Hearts'
          : tab === 'album'
            ? 'Memory Album'
            : tab === 'reasons'
              ? 'Reasons Why I Love You'
              : tab === 'quiz'
                ? 'How Well Do You Know Me?'
                : 'Letter to Our Future Selves'}
      </h2>

      {tab === 'home' && (
        <div className="space-y-4">
          <Field
            label="Main Heading"
            value={world.home?.heading}
            onChange={(v) =>
              updateDraft((p) => ({
                ...p,
                world: { ...p.world, home: { ...(p.world?.home || {}), heading: v } },
              }))
            }
          />
          <Field
            label="Relationship Start Date (ISO)"
            value={world.home?.relationshipStartDate}
            onChange={(v) =>
              updateDraft((p) => ({
                ...p,
                world: { ...p.world, home: { ...(p.world?.home || {}), relationshipStartDate: v } },
              }))
            }
          />
        </div>
      )}

      {tab === 'soundtrack' && (
        <div className="space-y-4">
          <button
            type="button"
            onClick={() =>
              updateDraft((p) => ({
                ...p,
                world: {
                  ...p.world,
                  soundtrack: {
                    ...(p.world?.soundtrack || {}),
                    songs: [
                      ...(p.world?.soundtrack?.songs || []),
                      { id: `song-${Date.now()}`, title: 'New Song', artist: '', memory: '', audioUrl: '', artworkUrl: '' },
                    ],
                  },
                },
              }))
            }
            className="cursor-pointer border border-[#f498b0]/60 bg-transparent px-3 py-1 text-[11px] uppercase text-[#f498b0]"
          >
            + Add Song
          </button>
          {(world.soundtrack?.songs || []).map((song, idx) => (
            <div key={song.id || idx} className="space-y-2 border-t border-white/10 pt-3">
              <div className="flex items-center justify-between text-[11px] text-white/55">
                <span>Song #{idx + 1}</span>
                <button
                  type="button"
                  onClick={() =>
                    updateDraft((p) => ({
                      ...p,
                      world: {
                        ...p.world,
                        soundtrack: {
                          ...p.world?.soundtrack,
                          songs: (p.world?.soundtrack?.songs || []).filter((_, i) => i !== idx),
                        },
                      },
                    }))
                  }
                  className="cursor-pointer border-0 bg-transparent text-[#f498b0]/80"
                >
                  Remove
                </button>
              </div>
              <Field
                label="Title"
                value={song.title}
                onChange={(v) =>
                  updateDraft((p) => {
                    const list = [...(p.world?.soundtrack?.songs || [])];
                    list[idx] = { ...list[idx], title: v };
                    return { ...p, world: { ...p.world, soundtrack: { ...p.world?.soundtrack, songs: list } } };
                  })
                }
              />
              <Field
                label="Artist"
                value={song.artist}
                onChange={(v) =>
                  updateDraft((p) => {
                    const list = [...(p.world?.soundtrack?.songs || [])];
                    list[idx] = { ...list[idx], artist: v };
                    return { ...p, world: { ...p.world, soundtrack: { ...p.world?.soundtrack, songs: list } } };
                  })
                }
              />
              <MediaPicker
                type="audio"
                category="soundtrack"
                activeUrl={song.audioUrl}
                mediaLibrary={draft.mediaLibrary || []}
                uploadMedia={uploadMedia}
                onSelect={(url) =>
                  updateDraft((p) => {
                    const list = [...(p.world?.soundtrack?.songs || [])];
                    list[idx] = { ...list[idx], audioUrl: url };
                    return { ...p, world: { ...p.world, soundtrack: { ...p.world?.soundtrack, songs: list } } };
                  })
                }
              />
            </div>
          ))}
        </div>
      )}

      {tab === 'places' && (
        <div className="space-y-4">
          <button
            type="button"
            onClick={() =>
              updateDraft((p) => ({
                ...p,
                world: {
                  ...p.world,
                  places: {
                    ...(p.world?.places || {}),
                    places: [
                      ...(p.world?.places?.places || []),
                      { id: `place-${Date.now()}`, name: 'New Place', location: '', date: '', description: '' },
                    ],
                  },
                },
              }))
            }
            className="cursor-pointer border border-[#f498b0]/60 bg-transparent px-3 py-1 text-[11px] uppercase text-[#f498b0]"
          >
            + Add Place
          </button>
          {(world.places?.places || []).map((pl, idx) => (
            <div key={pl.id || idx} className="space-y-2 border-t border-white/10 pt-3">
              <div className="flex items-center justify-between text-[11px] text-white/55">
                <span>Place #{idx + 1}</span>
                <button
                  type="button"
                  onClick={() =>
                    updateDraft((p) => ({
                      ...p,
                      world: {
                        ...p.world,
                        places: {
                          ...p.world?.places,
                          places: (p.world?.places?.places || []).filter((_, i) => i !== idx),
                        },
                      },
                    }))
                  }
                  className="cursor-pointer border-0 bg-transparent text-[#f498b0]/80"
                >
                  Remove
                </button>
              </div>
              <Field
                label="Place Name"
                value={pl.name}
                onChange={(v) =>
                  updateDraft((p) => {
                    const list = [...(p.world?.places?.places || [])];
                    list[idx] = { ...list[idx], name: v };
                    return { ...p, world: { ...p.world, places: { ...p.world?.places, places: list } } };
                  })
                }
              />
              <Field
                label="Description"
                value={pl.description}
                multiline
                onChange={(v) =>
                  updateDraft((p) => {
                    const list = [...(p.world?.places?.places || [])];
                    list[idx] = { ...list[idx], description: v };
                    return { ...p, world: { ...p.world, places: { ...p.world?.places, places: list } } };
                  })
                }
              />
            </div>
          ))}
        </div>
      )}

      {tab === 'hearts' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-white/65">Configured Hearts: {hearts.length}</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={addHeart}
                className="cursor-pointer border border-[#f498b0]/60 bg-transparent px-3 py-1 text-[11px] uppercase text-[#f498b0]"
              >
                + Add Heart
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!window.confirm('Reset all filled hearts for the recipient?')) return;
                  try {
                    localStorage.removeItem('world_progress_admin-preview_secret-hearts');
                    localStorage.removeItem('world_progress_default_secret-hearts');
                  } catch {
                    // ignore
                  }
                  updateDraft((p) => ({
                    ...p,
                    world: {
                      ...p.world,
                      secretHearts: {
                        ...(p.world?.secretHearts || {}),
                        resetVersion: ((p.world?.secretHearts?.resetVersion) || 0) + 1,
                      },
                    },
                  }));
                  onUnfillHearts?.();
                }}
                className="cursor-pointer border border-white/20 bg-transparent px-3 py-1 text-[11px] uppercase text-white/75 hover:border-[#f498b0] hover:text-[#f498b0]"
              >
                Unfill All
              </button>
            </div>
          </div>
          {hearts.map((h, idx) => (
            <div key={h.id || idx} className="space-y-2 border-t border-white/10 pt-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase text-white/55">Heart #{idx + 1}</span>
                <button
                  type="button"
                  onClick={() => removeHeart(idx)}
                  className="cursor-pointer border-0 bg-transparent text-[11px] text-[#f498b0]/75 hover:text-[#f498b0]"
                >
                  Remove
                </button>
              </div>
              <Field
                label="Secret Message"
                value={h.message}
                onChange={(v) => updateHeart(idx, 'message', v)}
                multiline
              />
            </div>
          ))}
        </div>
      )}

      {tab === 'album' && (() => {
        const album = world.memoryAlbum || {};
        const pages = album.pages || [];
        const activeKey = selectedAlbumKey || 'front-cover';
        const pageIdx = pages.findIndex((p) => p.id === activeKey);
        const activePage = pageIdx >= 0 ? pages[pageIdx] : null;

        const updateAlbum = (patch) =>
          updateDraft((p) => ({
            ...p,
            world: { ...p.world, memoryAlbum: { ...p.world?.memoryAlbum, ...patch } },
          }));

        const updatePage = (idx, patch) => {
          const next = [...pages];
          next[idx] = { ...next[idx], ...patch };
          updateAlbum({ pages: next });
        };

        return (
          <div className="space-y-4">
            <Field label="Album Heading" value={album.heading} onChange={(v) => updateAlbum({ heading: v })} />
            <Field label="Album Subtitle" value={album.subtitle} onChange={(v) => updateAlbum({ subtitle: v })} />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] uppercase text-white/55">Pages ({pages.length})</span>
              <button
                type="button"
                onClick={() => {
                  const newPage = {
                    id: `page-${Date.now()}`,
                    layout: 'A',
                    title: 'New Memory Page',
                    date: '',
                    location: '',
                    caption: '',
                    photos: [{ src: '/universe/5910735.jpg', alt: '', caption: '' }],
                  };
                  updateAlbum({ pages: [...pages, newPage] });
                  onSelectAlbumKey?.(newPage.id);
                }}
                className="cursor-pointer border border-[#f498b0]/60 bg-transparent px-3 py-1 text-[11px] uppercase text-[#f498b0]"
              >
                + Add Page
              </button>
            </div>

            {/* Scrollable Album Structure List */}
            <div className="max-h-44 space-y-1 overflow-y-auto border border-[#272727] p-2">
              <button
                type="button"
                onClick={() => onSelectAlbumKey?.('front-cover')}
                className={`block w-full cursor-pointer border-0 bg-transparent px-2 py-1 text-left text-xs ${
                  activeKey === 'front-cover' ? 'text-[#f498b0]' : 'text-white/70 hover:text-white'
                }`}
              >
                Front Cover — {album.coverTitle || 'Our Favourite Little Moments'}
              </button>
              {pages.map((pg, idx) => (
                <button
                  key={pg.id}
                  type="button"
                  onClick={() => onSelectAlbumKey?.(pg.id)}
                  className={`flex w-full cursor-pointer items-center gap-2 border-0 bg-transparent px-2 py-1 text-left text-xs ${
                    activeKey === pg.id ? 'text-[#f498b0]' : 'text-white/70 hover:text-white'
                  }`}
                >
                  {pg.photos?.[0]?.src && (
                    <img src={pg.photos[0].src} alt="" className="h-5 w-5 shrink-0 object-cover" />
                  )}
                  <span className="truncate">
                    {String(idx + 1).padStart(2, '0')} · {pg.title || 'Untitled'}
                  </span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => onSelectAlbumKey?.('back-cover')}
                className={`block w-full cursor-pointer border-0 bg-transparent px-2 py-1 text-left text-xs ${
                  activeKey === 'back-cover' ? 'text-[#f498b0]' : 'text-white/70 hover:text-white'
                }`}
              >
                Back Cover — {album.signature || 'Forever yours'}
              </button>
            </div>

            {activeKey === 'front-cover' && (
              <div className="space-y-3 border-t border-white/10 pt-3">
                <p className="m-0 text-xs uppercase text-[#f498b0]">Front Cover</p>
                <Field label="Cover Title" value={album.coverTitle} onChange={(v) => updateAlbum({ coverTitle: v })} />
                <Field label="Cover Subtitle" value={album.coverSubtitle} onChange={(v) => updateAlbum({ coverSubtitle: v })} />
                <Field label="Cover Initials" value={album.coverInitials} onChange={(v) => updateAlbum({ coverInitials: v })} />
              </div>
            )}

            {activeKey === 'back-cover' && (
              <div className="space-y-3 border-t border-white/10 pt-3">
                <p className="m-0 text-xs uppercase text-[#f498b0]">Back Cover & Closing</p>
                <Field
                  label="Closing Lines"
                  value={(album.closingLines || []).join('\n')}
                  onChange={(v) => updateAlbum({ closingLines: v.split('\n') })}
                  multiline
                />
                <Field label="Signature" value={album.signature} onChange={(v) => updateAlbum({ signature: v })} />
              </div>
            )}

            {activePage && (
              <div className="space-y-3 border-t border-white/10 pt-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs uppercase text-[#f498b0]">Page {pageIdx + 1}</span>
                  <div className="flex gap-2 text-[11px]">
                    {pageIdx > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          const next = [...pages];
                          [next[pageIdx - 1], next[pageIdx]] = [next[pageIdx], next[pageIdx - 1]];
                          updateAlbum({ pages: next });
                        }}
                        className="cursor-pointer border-0 bg-transparent text-white/70 hover:text-white"
                      >
                        Up
                      </button>
                    )}
                    {pageIdx < pages.length - 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          const next = [...pages];
                          [next[pageIdx + 1], next[pageIdx]] = [next[pageIdx], next[pageIdx + 1]];
                          updateAlbum({ pages: next });
                        }}
                        className="cursor-pointer border-0 bg-transparent text-white/70 hover:text-white"
                      >
                        Down
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        const copy = { ...activePage, id: `page-${Date.now()}` };
                        const next = [...pages];
                        next.splice(pageIdx + 1, 0, copy);
                        updateAlbum({ pages: next });
                        onSelectAlbumKey?.(copy.id);
                      }}
                      className="cursor-pointer border-0 bg-transparent text-white/70 hover:text-white"
                    >
                      Duplicate
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!window.confirm('Remove this album page?')) return;
                        updateAlbum({ pages: pages.filter((_, i) => i !== pageIdx) });
                        onSelectAlbumKey?.('front-cover');
                      }}
                      className="cursor-pointer border-0 bg-transparent text-[#f498b0]/80 hover:text-[#f498b0]"
                    >
                      Remove
                    </button>
                  </div>
                </div>

                <Field label="Title" value={activePage.title} onChange={(v) => updatePage(pageIdx, { title: v })} />
                <Field label="Date" value={activePage.date} onChange={(v) => updatePage(pageIdx, { date: v })} />
                <Field label="Location" value={activePage.location} onChange={(v) => updatePage(pageIdx, { location: v })} />
                <Field label="Handwritten Message" value={activePage.caption} onChange={(v) => updatePage(pageIdx, { caption: v })} multiline />
                <Field label="Hidden Note" value={activePage.hiddenNote} onChange={(v) => updatePage(pageIdx, { hiddenNote: v })} multiline />

                {(activePage.photos || []).map((ph, pIdx) => (
                  <div key={pIdx} className="space-y-2 border-t border-white/10 pt-2">
                    <span className="block text-[11px] text-white/60">Photo #{pIdx + 1}</span>
                    {ph.src && <img src={ph.src} alt={ph.alt || ''} className="h-20 w-full object-cover border border-[#272727]" />}
                    <MediaPicker
                      type="image"
                      category="album"
                      activeUrl={ph.src}
                      mediaLibrary={draft.mediaLibrary || []}
                      uploadMedia={uploadMedia}
                      onSelect={(url) => {
                        const nextPhotos = [...(activePage.photos || [])];
                        nextPhotos[pIdx] = { ...nextPhotos[pIdx], src: url };
                        updatePage(pageIdx, { photos: nextPhotos });
                      }}
                    />
                    <Field
                      label="Photo Caption"
                      value={ph.caption}
                      onChange={(v) => {
                        const nextPhotos = [...(activePage.photos || [])];
                        nextPhotos[pIdx] = { ...nextPhotos[pIdx], caption: v };
                        updatePage(pageIdx, { photos: nextPhotos });
                      }}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })()}

      {tab === 'reasons' && (
        <div className="space-y-4">
          <p className="text-xs text-white/65">Total configured love notes: {reasons.length}</p>
          <Field
            label="Add Multiple Notes (one per line)"
            value={bulkReasons}
            onChange={setBulkReasons}
            multiline
          />
          <button
            type="button"
            onClick={handleAddBulkReasons}
            className="cursor-pointer border border-[#f498b0]/60 bg-transparent px-4 py-2 text-xs tracking-wider uppercase text-[#f498b0]"
          >
            Add Notes to Unseen Jar
          </button>
        </div>
      )}

      {tab === 'quiz' && (() => {
        const quiz = world.quiz || {};
        const questions = quiz.questions || [];
        const qIdx = Math.max(0, questions.findIndex((q) => q.id === (selectedQuizId || questions[0]?.id)));
        const activeQ = questions[qIdx];

        const updateQuiz = (patch) =>
          updateDraft((p) => ({
            ...p,
            world: { ...p.world, quiz: { ...p.world?.quiz, ...patch } },
          }));

        const updateQuestion = (idx, patch) => {
          const next = [...questions];
          next[idx] = { ...next[idx], ...patch };
          updateQuiz({ questions: next });
        };

        return (
          <div className="space-y-4">
            <Field label="Quiz Heading" value={quiz.heading} onChange={(v) => updateQuiz({ heading: v })} />
            <Field label="Subtitle" value={quiz.subtitle} onChange={(v) => updateQuiz({ subtitle: v })} />
            <Field label="Reassurance" value={quiz.reassurance} onChange={(v) => updateQuiz({ reassurance: v })} />

            <button
              type="button"
              onClick={() => {
                const newQ = {
                  id: `q-${Date.now()}`,
                  question: 'New question?',
                  options: [
                    { id: 'a', label: 'Option A' },
                    { id: 'b', label: 'Option B' },
                  ],
                  correctId: 'a',
                  correctReaction: 'You know me so well.',
                  wrongReaction: 'Close enough!',
                };
                updateQuiz({ questions: [...questions, newQ] });
                onSelectQuizId?.(newQ.id);
              }}
              className="cursor-pointer border border-[#f498b0]/60 bg-transparent px-3 py-1 text-[11px] uppercase text-[#f498b0]"
            >
              + Add Question
            </button>

            {activeQ && (
              <div className="space-y-3 border-t border-white/10 pt-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs uppercase text-[#f498b0]">Question {qIdx + 1} of {questions.length}</span>
                  <div className="flex gap-2 text-[11px]">
                    {qIdx > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          const next = [...questions];
                          [next[qIdx - 1], next[qIdx]] = [next[qIdx], next[qIdx - 1]];
                          updateQuiz({ questions: next });
                        }}
                        className="cursor-pointer border-0 bg-transparent text-white/70 hover:text-white"
                      >
                        Up
                      </button>
                    )}
                    {qIdx < questions.length - 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          const next = [...questions];
                          [next[qIdx + 1], next[qIdx]] = [next[qIdx], next[qIdx + 1]];
                          updateQuiz({ questions: next });
                        }}
                        className="cursor-pointer border-0 bg-transparent text-white/70 hover:text-white"
                      >
                        Down
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        const copy = { ...activeQ, id: `q-${Date.now()}` };
                        const next = [...questions];
                        next.splice(qIdx + 1, 0, copy);
                        updateQuiz({ questions: next });
                        onSelectQuizId?.(copy.id);
                      }}
                      className="cursor-pointer border-0 bg-transparent text-white/70 hover:text-white"
                    >
                      Duplicate
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!window.confirm('Remove this question?')) return;
                        const next = questions.filter((_, i) => i !== qIdx);
                        updateQuiz({ questions: next });
                        onSelectQuizId?.(next[0]?.id || null);
                      }}
                      className="cursor-pointer border-0 bg-transparent text-[#f498b0]/80 hover:text-[#f498b0]"
                    >
                      Remove
                    </button>
                  </div>
                </div>

                <Field label="Question" value={activeQ.question} onChange={(v) => updateQuestion(qIdx, { question: v })} multiline />

                <div className="space-y-2">
                  <span className="block text-xs uppercase text-white/65">Answers (select correct)</span>
                  {(activeQ.options || []).map((opt, oIdx) => (
                    <div key={opt.id} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name={`correct-${activeQ.id}`}
                        checked={activeQ.correctId === opt.id}
                        onChange={() => updateQuestion(qIdx, { correctId: opt.id })}
                        className="accent-[#f498b0]"
                      />
                      <input
                        type="text"
                        value={opt.label}
                        onChange={(e) => {
                          const nextOpts = [...(activeQ.options || [])];
                          nextOpts[oIdx] = { ...nextOpts[oIdx], label: e.target.value };
                          updateQuestion(qIdx, { options: nextOpts });
                        }}
                        className="flex-1 border border-white/15 bg-black px-2.5 py-1.5 text-xs text-white focus:border-[#f498b0] focus:outline-none"
                      />
                    </div>
                  ))}
                </div>

                <Field label="Correct Reaction" value={activeQ.correctReaction} onChange={(v) => updateQuestion(qIdx, { correctReaction: v })} multiline />
                <Field label="Wrong Reaction" value={activeQ.wrongReaction} onChange={(v) => updateQuestion(qIdx, { wrongReaction: v })} multiline />
              </div>
            )}
          </div>
        );
      })()}

      {tab === 'bucket' && (
        <div className="space-y-4">
          <button
            type="button"
            onClick={() =>
              updateDraft((p) => ({
                ...p,
                world: {
                  ...p.world,
                  bucketList: {
                    ...(p.world?.bucketList || {}),
                    items: [
                      ...(p.world?.bucketList?.items || []),
                      { id: `bucket-${Date.now()}`, title: 'New Dream', description: '' },
                    ],
                  },
                },
              }))
            }
            className="cursor-pointer border border-[#f498b0]/60 bg-transparent px-3 py-1 text-[11px] uppercase text-[#f498b0]"
          >
            + Add Item
          </button>
          {(world.bucketList?.items || []).map((item, idx) => (
            <div key={item.id || idx} className="space-y-2 border-t border-white/10 pt-3">
              <div className="flex items-center justify-between text-[11px] text-white/55">
                <span>Item #{idx + 1}</span>
                <button
                  type="button"
                  onClick={() =>
                    updateDraft((p) => ({
                      ...p,
                      world: {
                        ...p.world,
                        bucketList: {
                          ...p.world?.bucketList,
                          items: (p.world?.bucketList?.items || []).filter((_, i) => i !== idx),
                        },
                      },
                    }))
                  }
                  className="cursor-pointer border-0 bg-transparent text-[#f498b0]/80"
                >
                  Remove
                </button>
              </div>
              <Field
                label="Title"
                value={item.title}
                onChange={(v) =>
                  updateDraft((p) => {
                    const list = [...(p.world?.bucketList?.items || [])];
                    list[idx] = { ...list[idx], title: v };
                    return { ...p, world: { ...p.world, bucketList: { ...p.world?.bucketList, items: list } } };
                  })
                }
              />
            </div>
          ))}
        </div>
      )}

      {tab === 'dates' && (
        <div className="space-y-4">
          <button
            type="button"
            onClick={() =>
              updateDraft((p) => ({
                ...p,
                world: {
                  ...p.world,
                  specialDates: {
                    ...(p.world?.specialDates || {}),
                    dates: [
                      ...(p.world?.specialDates?.dates || []),
                      { id: `date-${Date.now()}`, title: 'New Special Date', date: '2026-12-25', message: '' },
                    ],
                  },
                },
              }))
            }
            className="cursor-pointer border border-[#f498b0]/60 bg-transparent px-3 py-1 text-[11px] uppercase text-[#f498b0]"
          >
            + Add Date
          </button>
          {(world.specialDates?.dates || []).map((d, idx) => (
            <div key={d.id || idx} className="space-y-2 border-t border-white/10 pt-3">
              <div className="flex items-center justify-between text-[11px] text-white/55">
                <span>Date #{idx + 1}</span>
                <button
                  type="button"
                  onClick={() =>
                    updateDraft((p) => ({
                      ...p,
                      world: {
                        ...p.world,
                        specialDates: {
                          ...p.world?.specialDates,
                          dates: (p.world?.specialDates?.dates || []).filter((_, i) => i !== idx),
                        },
                      },
                    }))
                  }
                  className="cursor-pointer border-0 bg-transparent text-[#f498b0]/80"
                >
                  Remove
                </button>
              </div>
              <Field
                label="Occasion"
                value={d.title}
                onChange={(v) =>
                  updateDraft((p) => {
                    const list = [...(p.world?.specialDates?.dates || [])];
                    list[idx] = { ...list[idx], title: v };
                    return { ...p, world: { ...p.world, specialDates: { ...p.world?.specialDates, dates: list } } };
                  })
                }
              />
              <Field
                label="Date (YYYY-MM-DD)"
                value={String(d.date || '').slice(0, 10)}
                onChange={(v) =>
                  updateDraft((p) => {
                    const list = [...(p.world?.specialDates?.dates || [])];
                    list[idx] = { ...list[idx], date: normalizeSmartDate(v) };
                    return { ...p, world: { ...p.world, specialDates: { ...p.world?.specialDates, dates: list } } };
                  })
                }
              />
            </div>
          ))}
        </div>
      )}

      {tab === 'future' && (
        <div className="space-y-4">
          <Field
            label="Unlock Date (ISO)"
            value={world.futureLetter?.openDate}
            onChange={(v) =>
              updateDraft((p) => ({
                ...p,
                world: { ...p.world, futureLetter: { ...p.world?.futureLetter, openDate: v } },
              }))
            }
          />
          <Field
            label="Salutation"
            value={world.futureLetter?.salutation}
            onChange={(v) =>
              updateDraft((p) => ({
                ...p,
                world: { ...p.world, futureLetter: { ...p.world?.futureLetter, salutation: v } },
              }))
            }
          />
        </div>
      )}
    </div>
  );
}

export function MediaUploadEditor({ category = 'memories', uploadMedia }) {
  const [progress, setProgress] = useState(0);
  const [uploadedUrl, setUploadedUrl] = useState('');
  const [error, setError] = useState('');

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setProgress(0);
    try {
      const res = await uploadMedia(category, file, setProgress);
      setUploadedUrl(res.url);
    } catch (err) {
      setError(err?.message || 'Upload failed.');
    }
  };

  return (
    <div className="space-y-5">
      <h2 className="m-0 text-2xl font-normal text-[#f498b0]" style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}>
        {category === 'audio' ? 'Audio Management' : 'Media Library'}
      </h2>
      <input
        type="file"
        accept={category === 'audio' ? 'audio/*' : 'image/*'}
        onChange={handleFile}
        className="block text-xs text-white/75"
      />
      {progress > 0 && progress < 100 && (
        <p className="text-xs text-[#f498b0]">Uploading: {progress}%</p>
      )}
      {uploadedUrl && (
        <div className="border border-white/10 p-3 text-xs text-white/80 break-all">
          Uploaded URL: {uploadedUrl}
        </div>
      )}
      {error && <p className="text-xs text-[#f498b0]">{error}</p>}
    </div>
  );
}

export function PublishBackupEditor({ draft, saveDraft, publishDraft, saving, statusMsg }) {
  const handleExport = () => {
    const blob = new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `experience-${draft.experienceId || 'default'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <h2 className="m-0 text-2xl font-normal text-[#f498b0]" style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}>
        Preview, Publish & Backup
      </h2>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={saveDraft}
          disabled={saving}
          className="cursor-pointer border border-white/25 bg-transparent px-4 py-2 text-xs tracking-wider uppercase text-white hover:border-[#f498b0]"
        >
          Save Draft
        </button>
        <button
          type="button"
          onClick={publishDraft}
          disabled={saving}
          className="cursor-pointer border border-[#f498b0] bg-transparent px-4 py-2 text-xs tracking-wider uppercase text-[#f498b0] hover:bg-[#f498b0]/10"
        >
          Publish Experience
        </button>
        <button
          type="button"
          onClick={handleExport}
          className="cursor-pointer border border-white/20 bg-transparent px-4 py-2 text-xs tracking-wider uppercase text-white/80 hover:text-white"
        >
          Export JSON Backup
        </button>
      </div>
      {statusMsg && <p className="text-xs text-[#f498b0]">{statusMsg}</p>}
    </div>
  );
}
