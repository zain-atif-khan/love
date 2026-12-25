import { useCallback, useEffect, useState } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { db, storage, isFirebaseConfigured } from '../../firebase/firebaseApp';
import { buildDefaultExperienceConfig } from '../../config/experienceSchema';

export function useAdminExperience(experienceId = 'default') {
  const [draft, setDraft] = useState(() => buildDefaultExperienceConfig(experienceId));
  const [history, setHistory] = useState({ past: [], future: [] });
  const [publishedMeta, setPublishedMeta] = useState({ publishedAt: null, revision: 0 });
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const fallback = buildDefaultExperienceConfig(experienceId);
      if (!isFirebaseConfigured || !db) {
        if (!cancelled) setDraft(fallback);
        return;
      }
      try {
        const draftSnap = await getDoc(doc(db, 'experiences', experienceId, 'configuration', 'draft'));
        const mainSnap = await getDoc(doc(db, 'experiences', experienceId, 'configuration', 'main'));
        if (!cancelled) {
          if (draftSnap.exists()) {
            setDraft({ ...fallback, ...draftSnap.data() });
          } else if (mainSnap.exists()) {
            setDraft({ ...fallback, ...mainSnap.data() });
          } else {
            setDraft(fallback);
          }
          if (mainSnap.exists()) {
            const m = mainSnap.data();
            setPublishedMeta({
              publishedAt: m.publishedAt || null,
              revision: m.revision || 0,
            });
          }
          setDirty(false);
        }
      } catch {
        if (!cancelled) setDraft(fallback);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [experienceId]);

  const updateDraft = useCallback((updater) => {
    setDraft((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      setHistory((h) => ({ past: [...h.past.slice(-29), prev], future: [] }));
      return next;
    });
    setDirty(true);
    setStatusMsg('');
  }, []);

  const undo = useCallback(() => {
    setHistory((h) => {
      if (h.past.length === 0) return h;
      const previous = h.past[h.past.length - 1];
      setDraft((curr) => {
        setHistory((hh) => ({
          past: hh.past.slice(0, -1),
          future: [curr, ...hh.future],
        }));
        return previous;
      });
      setDirty(true);
      return h;
    });
  }, []);

  const redo = useCallback(() => {
    setHistory((h) => {
      if (h.future.length === 0) return h;
      const next = h.future[0];
      setDraft((curr) => {
        setHistory((hh) => ({
          past: [...hh.past, curr],
          future: hh.future.slice(1),
        }));
        return next;
      });
      setDirty(true);
      return h;
    });
  }, []);

  const saveDraft = useCallback(async () => {
    if (!isFirebaseConfigured || !db) {
      setStatusMsg('Firebase is not configured.');
      return;
    }
    setSaving(true);
    try {
      const payload = { ...draft, updatedAt: new Date().toISOString() };
      await setDoc(doc(db, 'experiences', experienceId, 'configuration', 'draft'), payload, { merge: true });
      setDirty(false);
      setStatusMsg('Draft saved.');
    } catch (err) {
      setStatusMsg(err?.message || 'Failed to save draft.');
    } finally {
      setSaving(false);
    }
  }, [draft, experienceId]);

  const publishDraft = useCallback(async () => {
    if (!isFirebaseConfigured || !db) {
      setStatusMsg('Firebase is not configured.');
      return;
    }
    setSaving(true);
    try {
      const nextRev = (publishedMeta.revision || 0) + 1;
      const nowIso = new Date().toISOString();
      const payload = {
        ...draft,
        publishedAt: nowIso,
        revision: nextRev,
      };
      await setDoc(doc(db, 'experiences', experienceId, 'configuration', 'draft'), payload, { merge: true });
      await setDoc(doc(db, 'experiences', experienceId, 'configuration', 'main'), payload, { merge: true });
      setPublishedMeta({ publishedAt: nowIso, revision: nextRev });
      setDirty(false);
      setStatusMsg(`Published revision #${nextRev}.`);
    } catch (err) {
      setStatusMsg(err?.message || 'Failed to publish.');
    } finally {
      setSaving(false);
    }
  }, [draft, experienceId, publishedMeta.revision]);

  const uploadMedia = useCallback(
    (category, file, onProgress) => {
      if (!isFirebaseConfigured || !storage) {
        return Promise.reject(new Error('Firebase Storage is not configured.'));
      }
      const safeName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      const storageRef = ref(storage, `experiences/${experienceId}/${category}/${safeName}`);
      return new Promise((resolve, reject) => {
        const task = uploadBytesResumable(storageRef, file);
        task.on(
          'state_changed',
          (snap) => {
            if (snap.totalBytes > 0) {
              onProgress?.(Math.round((snap.bytesTransferred / snap.totalBytes) * 100));
            }
          },
          reject,
          async () => {
            const url = await getDownloadURL(task.snapshot.ref);
            const entry = {
              id: `media-${Date.now()}`,
              url,
              name: file.name,
              size: file.size,
              type: file.type,
              category,
              uploadedAt: new Date().toISOString(),
            };
            setDraft((prev) => ({
              ...prev,
              mediaLibrary: [entry, ...(prev.mediaLibrary || [])],
            }));
            setDirty(true);
            resolve(entry);
          }
        );
      });
    },
    [experienceId]
  );

  return {
    draft,
    updateDraft,
    undo,
    redo,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    publishedMeta,
    dirty,
    saving,
    statusMsg,
    saveDraft,
    publishDraft,
    uploadMedia,
  };
}
