import React, { useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '../../supabase/supabaseClient';
import { AdminLogin } from './AdminLogin';
import { useAdminExperience } from './useAdminExperience';
import {
  PersonalInfoEditor,
  CinematicEditor,
  WorldEditor,
  MediaUploadEditor,
  PublishBackupEditor,
} from './AdminEditors';

// Actual production components rendered in the live visual canvas
import { OpeningDedication } from '../OpeningDedication';
import { RomanticDedication } from '../RomanticDedication';
import { VoiceConfession } from '../VoiceConfession';
import { FinalProposalSection } from '../FinalProposalSection';
import { OurLittleWorld } from '../OurLittleWorld';
import { SecretHearts } from '../world/SecretHearts';
import { SoundtrackOfUs } from '../world/SoundtrackOfUs';
import { FavouritePlaces } from '../world/FavouritePlaces';
import { MemoryAlbum } from '../world/MemoryAlbum';
import { RelationshipQuiz } from '../world/RelationshipQuiz';
import { WhoIsMoreLikelyTo } from '../world/WhoIsMoreLikelyTo';
import { OpenWhenLetters } from '../world/OpenWhenLetters';
import { ReasonsJar } from '../world/ReasonsJar';
import { OurFutureBucketList } from '../world/OurFutureBucketList';
import { OurSpecialDates } from '../world/OurSpecialDates';
import { FutureLetter } from '../world/FutureLetter';
import {
  StaticUniversePreview,
  StaticAlbumPreview,
  StaticQuizPreview,
  StaticCinematicPreview,
} from './AdminStaticPreviews';

const SIDEBAR_GROUPS = [
  {
    title: 'Cinematic Experience',
    items: [
      { id: 'cin-opening', label: 'Opening Dedication', lockedParticle: true },
      { id: 'cin-proposal', label: 'Original Proposal Animation', lockedParticle: true },
      { id: 'cin-emotional', label: 'Emotional Message' },
      { id: 'cin-letter', label: 'Handwritten Letter' },
      { id: 'cin-waiting', label: 'Waiting Message' },
      { id: 'cin-countdown', label: 'Countdown', lockedParticle: true },
      { id: 'cin-rose', label: 'Large Particle Rose', lockedParticle: true },
      { id: 'cin-universe', label: 'Universe of Memories' },
      { id: 'cin-twolives', label: 'Two Different Lives', lockedParticle: true },
      { id: 'cin-voice', label: 'Voice Message' },
      { id: 'cin-bouquet', label: '143 Languages Bouquet', lockedParticle: true },
      { id: 'cin-final', label: 'Final Proposal Question' },
      { id: 'cin-ending', label: 'Emotional Ending' },
    ],
  },
  {
    title: 'Our Little World',
    items: [
      { id: 'world-home', label: 'Homepage & Relationship Counter' },
      { id: 'world-hearts', label: 'Secret Hearts' },
      { id: 'world-soundtrack', label: 'Soundtrack of Us' },
      { id: 'world-places', label: 'Favourite Places' },
      { id: 'world-album', label: 'Memory Album' },
      { id: 'world-quiz', label: 'How Well Do You Know Me?' },
      { id: 'world-likely', label: 'Who Is More Likely To?' },
      { id: 'world-openwhen', label: 'Open When You Need Me' },
      { id: 'world-reasons', label: 'Reasons Why I Love You' },
      { id: 'world-bucket', label: 'Future Bucket List' },
      { id: 'world-dates', label: 'Special Dates' },
      { id: 'world-future', label: 'Letter to Our Future Selves' },
    ],
  },
  {
    title: 'General',
    items: [
      { id: 'gen-personal', label: 'Personal Information' },
      { id: 'gen-audio', label: 'Background Music' },
      { id: 'gen-settings', label: 'Settings' },
    ],
  },
];

const ALL_ITEMS = SIDEBAR_GROUPS.flatMap((g) => g.items);

export function AdminApp() {
  const [isAdmin, setIsAdmin] = useState(() => {
    try {
      return typeof window !== 'undefined' && sessionStorage.getItem('love_admin_unlocked') === 'true';
    } catch {
      return false;
    }
  });
  const [authChecked, setAuthChecked] = useState(!isSupabaseConfigured || !supabase);
  const [selectedId, setSelectedId] = useState('world-album');
  const [viewport, setViewport] = useState('desktop'); // 'desktop' | 'mobile'
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [replayKey, setReplayKey] = useState(0);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedAlbumKey, setSelectedAlbumKey] = useState('front-cover');
  const [selectedQuizId, setSelectedQuizId] = useState(null);

  const {
    draft,
    updateDraft,
    undo,
    redo,
    canUndo,
    canRedo,
    dirty,
    saving,
    statusMsg,
    saveDraft,
    publishDraft,
    uploadMedia,
  } = useAdminExperience('default');

  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    return () => {
      document.head.removeChild(meta);
    };
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return undefined;
    supabase.auth.getSession().then(({ data }) => {
      setIsAdmin(Boolean(data?.session));
      setAuthChecked(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsAdmin(Boolean(session));
      setAuthChecked(true);
    });
    return () => sub?.subscription?.unsubscribe();
  }, []);

  const handleLogout = async () => {
    try {
      sessionStorage.removeItem('love_admin_unlocked');
    } catch {
      // ignore
    }
    if (supabase) await supabase.auth.signOut().catch(() => {});
    setIsAdmin(false);
  };

  if (!authChecked) {
    return <div className="min-h-screen w-full bg-[#080808]" />;
  }

  if (!isAdmin) {
    return <AdminLogin onAuthenticated={() => setIsAdmin(true)} />;
  }

  const activeItem = ALL_ITEMS.find((i) => i.id === selectedId) || ALL_ITEMS[0];
  const world = draft.world || {};

  const renderLiveCanvas = () => {
    switch (selectedId) {
      case 'cin-opening':
        return (
          <StaticCinematicPreview
            title="Opening Dedication"
            lockedParticle
            lines={['For the one who makes every moment beautiful.']}
          />
        );
      case 'cin-proposal':
        return (
          <StaticCinematicPreview
            title="Original Proposal Animation"
            lockedParticle
            note="Kneeling man, standing woman, and red particle rose geometry are locked."
          />
        );
      case 'cin-emotional':
        return (
          <StaticCinematicPreview
            title="Emotional Message"
            lines={['All romantic dedication paragraphs appear here in static mode.']}
          />
        );
      case 'cin-letter':
        return (
          <StaticCinematicPreview
            title="Handwritten Letter"
            lines={['Aged parchment letter preview with dark-brown handwritten ink.']}
          />
        );
      case 'cin-waiting':
        return (
          <StaticCinematicPreview
            title="Waiting Message"
            lines={['Hold on... something special is forming for you.']}
          />
        );
      case 'cin-countdown':
        return (
          <StaticCinematicPreview
            title="Countdown"
            lockedParticle
            lines={['3 · 2 · 1 · 0']}
          />
        );
      case 'cin-rose':
        return (
          <StaticCinematicPreview
            title="Large Particle Rose"
            lockedParticle
          />
        );
      case 'cin-universe':
        return (
          <StaticUniversePreview
            key={replayKey}
            config={draft.cinematic?.memories}
            universeConfig={draft.cinematic?.universe}
          />
        );
      case 'cin-twolives':
        return (
          <StaticCinematicPreview
            title="Two Different Lives"
            lockedParticle
            lines={['Two different lives. One beautiful story.']}
          />
        );
      case 'cin-voice':
        return <VoiceConfession key={replayKey} config={draft.cinematic?.voiceConfession} />;
      case 'cin-bouquet':
        return (
          <StaticCinematicPreview
            title="143 Languages Bouquet"
            lockedParticle
            lines={['143 languages. One feeling. Only you.']}
          />
        );
      case 'cin-final':
        return <FinalProposalSection key={replayKey} config={draft.cinematic?.finalProposal} />;
      case 'cin-ending':
        return (
          <StaticCinematicPreview
            title="Emotional Ending"
            lines={["Our story doesn't end here."]}
          />
        );
      case 'world-home':
        return <OurLittleWorld key={replayKey} experienceId="admin-preview" />;
      case 'world-hearts':
        return <SecretHearts key={replayKey} experienceId="admin-preview" config={world.secretHearts} />;
      case 'world-soundtrack':
        return <SoundtrackOfUs key={replayKey} experienceId="admin-preview" config={world.soundtrack} />;
      case 'world-places':
        return <FavouritePlaces key={replayKey} experienceId="admin-preview" />;
      case 'world-album':
        return (
          <StaticAlbumPreview
            key={replayKey}
            config={world.memoryAlbum}
            selectedPageKey={selectedAlbumKey}
            onSelectPage={(k) => {
              setSelectedAlbumKey(k);
              setInspectorOpen(true);
            }}
          />
        );
      case 'world-quiz':
        return (
          <StaticQuizPreview
            key={replayKey}
            config={world.quiz}
            selectedQuestionId={selectedQuizId || world.quiz?.questions?.[0]?.id}
            onSelectQuestion={(id) => {
              setSelectedQuizId(id);
              setInspectorOpen(true);
            }}
          />
        );
      case 'world-likely':
        return <WhoIsMoreLikelyTo key={replayKey} config={world.whoIsMoreLikely} />;
      case 'world-openwhen':
        return <OpenWhenLetters key={replayKey} experienceId="admin-preview" config={world.openWhen} />;
      case 'world-reasons':
        return <ReasonsJar key={replayKey} experienceId="admin-preview" config={world.reasonsJar} />;
      case 'world-bucket':
        return (
          <OurFutureBucketList
            key={replayKey}
            experienceId="admin-preview"
            theme={{ burgundy: '#f498b0', gold: '#d4ac86', brown: '#e8d8d0' }}
            config={world.bucketList}
          />
        );
      case 'world-dates':
        return (
          <OurSpecialDates
            key={replayKey}
            theme={{ burgundy: '#f498b0', gold: '#d4ac86', brown: '#e8d8d0' }}
            config={world.specialDates}
          />
        );
      case 'world-future':
        return <FutureLetter key={replayKey} config={world.futureLetter} />;
      case 'gen-personal':
        return (
          <div className="p-8">
            <PersonalInfoEditor draft={draft} updateDraft={updateDraft} />
          </div>
        );
      case 'gen-audio':
        return (
          <div className="p-8">
            <MediaUploadEditor category="audio" uploadMedia={uploadMedia} />
          </div>
        );
      case 'gen-media':
        return (
          <div className="p-8">
            <MediaUploadEditor category="memories" uploadMedia={uploadMedia} />
          </div>
        );
      case 'gen-settings':
        return (
          <div className="p-8">
            <PublishBackupEditor
              draft={draft}
              saveDraft={saveDraft}
              publishDraft={publishDraft}
              saving={saving}
              statusMsg={statusMsg}
            />
          </div>
        );
      default:
        return (
          <div className="flex min-h-[420px] flex-col items-center justify-center p-8 text-center">
            <p className="m-0 text-lg text-[#E8E8E8]">{activeItem.label}</p>
            {activeItem.lockedParticle && (
              <p className="mt-2 text-xs text-[#999999]">Fixed particle artwork.</p>
            )}
          </div>
        );
    }
  };

  return (
    <div
      className="flex h-screen w-full overflow-hidden bg-[#080808] text-[#E8E8E8]"
      style={{ fontFamily: "'Manrope', sans-serif" }}
    >
      {/* Left Scrollable Sidebar — always visible */}
      <aside className="flex w-52 shrink-0 flex-col justify-between overflow-y-auto border-r border-[#272727] bg-[#101010] p-4 sm:w-64">
        <div className="space-y-6">
          <div className="flex items-center justify-between border-b border-[#272727] pb-3">
            <div className="flex items-center gap-2.5">
              <img src="/favicon.png" alt="Rose" className="h-5 w-5 object-contain" />
              <span className="text-xs tracking-[0.2em] uppercase text-[#f498b0]">Visual Editor</span>
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="border-0 bg-transparent text-xs text-[#999999] lg:hidden"
            >
              Close
            </button>
          </div>

          {SIDEBAR_GROUPS.map((group) => (
            <div key={group.title} className="space-y-1">
              <p className="m-0 px-2 pb-1 text-[10px] tracking-[0.18em] uppercase text-[#999999]">
                {group.title}
              </p>
              {group.items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`block w-full cursor-pointer border-0 bg-transparent px-2 py-1.5 text-left text-xs transition-colors ${
                    selectedId === item.id
                      ? 'text-[#f498b0]'
                      : 'text-[#E8E8E8]/75 hover:text-[#E8E8E8]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="mt-6 w-full cursor-pointer border border-[#272727] bg-transparent px-3 py-2 text-xs tracking-wider uppercase text-[#999999] hover:border-[#f498b0] hover:text-[#f498b0]"
        >
          Logout
        </button>
      </aside>

      {/* Main Editor Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Minimal Top Toolbar */}
        <header className="flex h-12 shrink-0 items-center justify-between border-b border-[#272727] bg-[#101010] px-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="border border-[#272727] bg-transparent px-2.5 py-1 text-xs text-[#E8E8E8] lg:hidden"
            >
              Sections
            </button>
            <span className="truncate text-xs font-medium text-[#E8E8E8]">{activeItem.label}</span>
            {dirty && <span className="text-[11px] text-[#f498b0]">Unsaved</span>}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setInspectorOpen((o) => !o)}
              className={`cursor-pointer border px-3 py-1 text-[11px] font-medium tracking-wider uppercase ${
                inspectorOpen
                  ? 'border-[#f498b0] text-[#f498b0]'
                  : 'border-[#272727] text-[#E8E8E8]'
              } bg-transparent`}
            >
              {inspectorOpen ? 'Done' : 'Edit'}
            </button>
            <button
              type="button"
              onClick={publishDraft}
              disabled={saving}
              className="cursor-pointer border border-[#f498b0] bg-[#f498b0]/15 px-3 py-1 text-[11px] font-medium tracking-wider uppercase text-[#f498b0] hover:bg-[#f498b0]/25 disabled:opacity-40"
            >
              {saving ? 'Publishing...' : 'Publish'}
            </button>
          </div>
        </header>

        {statusMsg && (
          <div className="border-b border-[#272727] bg-[#101010] px-4 py-1.5 text-xs text-[#f498b0]">
            {statusMsg}
          </div>
        )}

        {/* Central Live Canvas + Contextual Inspector */}
        <div className="flex min-h-0 flex-1 overflow-hidden">
          <main className="flex-1 overflow-y-auto bg-[#080808] p-4 sm:p-6">
            <div
              className={`mx-auto overflow-hidden border border-[#272727] bg-black ${
                viewport === 'mobile' ? 'w-[390px] max-w-full' : 'w-full'
              }`}
            >
              {renderLiveCanvas()}
            </div>
          </main>

          {inspectorOpen && (
            <aside key={selectedId} className="w-80 shrink-0 overflow-y-auto border-l border-[#272727] bg-[#101010] p-5">
              {selectedId.startsWith('cin-') && (
                <CinematicEditor
                  draft={draft}
                  updateDraft={updateDraft}
                  uploadMedia={uploadMedia}
                  selectedId={selectedId}
                  selectedLabel={activeItem.label}
                />
              )}
              {selectedId.startsWith('world-') && (
                <WorldEditor
                  draft={draft}
                  updateDraft={updateDraft}
                  selectedId={selectedId}
                  uploadMedia={uploadMedia}
                  selectedAlbumKey={selectedAlbumKey}
                  onSelectAlbumKey={setSelectedAlbumKey}
                  selectedQuizId={selectedQuizId}
                  onSelectQuizId={setSelectedQuizId}
                  onUnfillHearts={() => setReplayKey((k) => k + 1)}
                />
              )}
              {selectedId.startsWith('gen-') && (
                <PersonalInfoEditor draft={draft} updateDraft={updateDraft} />
              )}
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}
