import React, { useCallback, useMemo, useState, useSyncExternalStore } from 'react';
import { DesktopMemoryAlbum } from './DesktopMemoryAlbum';
import { MobileMemoryAlbum } from './MobileMemoryAlbum';
import { MemoryPhotoViewer } from './MemoryPhotoViewer';
import { buildAlbumPages } from './memoryAlbumHelpers';
import { loadFeatureProgress, saveFeatureProgress } from '../../utils/worldProgressStorage';
import './memoryAlbum.css';

const MOBILE_QUERY = '(max-width: 767px)';

function subscribeToMediaQuery(cb) {
  const mq = window.matchMedia(MOBILE_QUERY);
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
}

function getIsMobileSnapshot() {
  return window.matchMedia(MOBILE_QUERY).matches;
}

function getServerSnapshot() {
  return null;
}

export function MemoryAlbumBook({ experienceId, config }) {
  const isMobile = useSyncExternalStore(
    subscribeToMediaQuery,
    getIsMobileSnapshot,
    getServerSnapshot
  );

  const pages = useMemo(() => buildAlbumPages(config), [config]);

  const [savedState] = useState(() => {
    return loadFeatureProgress(experienceId, 'album', { desktopStep: 0, mobileIndex: 0 });
  });

  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [returnFocusEl, setReturnFocusEl] = useState(null);

  const handleDesktopStepChange = useCallback(
    (step) => {
      const current = loadFeatureProgress(experienceId, 'album', {
        desktopStep: 0,
        mobileIndex: 0,
      });
      saveFeatureProgress(experienceId, 'album', { ...current, desktopStep: step });
    },
    [experienceId]
  );

  const handleMobileIndexChange = useCallback(
    (idx) => {
      const current = loadFeatureProgress(experienceId, 'album', {
        desktopStep: 0,
        mobileIndex: 0,
      });
      saveFeatureProgress(experienceId, 'album', { ...current, mobileIndex: idx });
    },
    [experienceId]
  );

  const handleSelectPhoto = useCallback((photo, triggerEl) => {
    setReturnFocusEl(triggerEl || null);
    setSelectedPhoto(photo);
  }, []);

  const handleClosePhoto = useCallback(() => {
    setSelectedPhoto(null);
  }, []);

  if (isMobile === null) {
    return <div className="min-h-screen w-full bg-black" />;
  }

  return (
    <>
      {isMobile ? (
        <MobileMemoryAlbum
          config={config}
          pages={pages}
          initialPageIndex={savedState?.mobileIndex || 0}
          onPageIndexChange={handleMobileIndexChange}
          onSelectPhoto={handleSelectPhoto}
        />
      ) : (
        <DesktopMemoryAlbum
          config={config}
          pages={pages}
          initialStep={savedState?.desktopStep || 0}
          onStepChange={handleDesktopStepChange}
          onSelectPhoto={handleSelectPhoto}
        />
      )}

      <MemoryPhotoViewer
        photo={selectedPhoto}
        onClose={handleClosePhoto}
        returnFocusEl={returnFocusEl}
      />
    </>
  );
}
