import { useCallback, useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '../../supabase/supabaseClient';
import { buildDefaultExperienceConfig } from '../../config/experienceSchema';

const BUCKET = import.meta.env.VITE_SUPABASE_STORAGE_BUCKET || 'love-media';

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
      if (!isSupabaseConfigured || !supabase) {
        if (!cancelled) setDraft(fallback);
        return;
      }
      try {
        const [{ data: draftRow }, { data: expRow }] = await Promise.all([
          supabase
            .from('love_drafts')
            .select('config, updated_at')
            .eq('experience_id', experienceId)
            .maybeSingle(),
          supabase
            .from('love_experiences')
            .select('revision, config, updated_at')
            .eq('id', experienceId)
            .maybeSingle(),
        ]);

        if (!cancelled) {
          const remoteCfg =
            (draftRow?.config && Object.keys(draftRow.config).length > 0 && draftRow.config) ||
            (expRow?.config && Object.keys(expRow.config).length > 0 && expRow.config) ||
            null;

          setDraft(remoteCfg ? { ...fallback, ...remoteCfg } : fallback);
          setPublishedMeta({
            publishedAt: expRow?.updated_at || null,
            revision: expRow?.revision || 0,
          });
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
    if (!isSupabaseConfigured || !supabase) {
      setStatusMsg('Supabase is not configured.');
      return;
    }
    setSaving(true);
    try {
      const { error } = await supabase.from('love_drafts').upsert(
        {
          experience_id: experienceId,
          config: draft,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'experience_id' }
      );
      if (error) throw error;
      setDirty(false);
      setStatusMsg('Draft saved to Supabase.');
    } catch (err) {
      setStatusMsg(err?.message || 'Failed to save draft.');
    } finally {
      setSaving(false);
    }
  }, [draft, experienceId]);

  const publishDraft = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setStatusMsg('Supabase is not configured.');
      return;
    }
    setSaving(true);
    try {
      const mediaIds = (draft.mediaLibrary || []).map((m) => m.id).filter(Boolean);
      const resetHearts = Boolean(draft.world?.secretHearts?.resetVersion);

      const { data: newRev, error } = await supabase.rpc('love_publish', {
        p_experience: experienceId,
        p_expected_revision: publishedMeta.revision || 0,
        p_config: draft,
        p_reset_hearts: resetHearts,
        p_media_ids: mediaIds,
      });

      let finalRev = newRev;
      if (error) {
        // Fallback: direct authenticated upsert to love_experiences if RPC EXECUTE is restricted
        const nextRev = (publishedMeta.revision || 0) + 1;
        const { error: upErr } = await supabase
          .from('love_experiences')
          .upsert(
            {
              id: experienceId,
              config: draft,
              revision: nextRev,
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'id' }
          );
        if (upErr) throw error;
        finalRev = nextRev;
      }

      const nowIso = new Date().toISOString();
      setPublishedMeta({ publishedAt: nowIso, revision: finalRev ?? (publishedMeta.revision || 0) + 1 });
      setDirty(false);
      setStatusMsg(`Published revision #${finalRev ?? (publishedMeta.revision || 0) + 1}.`);
    } catch (err) {
      setStatusMsg(err?.message || 'Failed to publish to Supabase.');
    } finally {
      setSaving(false);
    }
  }, [draft, experienceId, publishedMeta.revision]);

  const uploadMedia = useCallback(
    async (category, file, onProgress) => {
      if (!isSupabaseConfigured || !supabase) {
        throw new Error('Supabase is not configured.');
      }
      const mediaId = crypto.randomUUID ? crypto.randomUUID() : `media-${Date.now()}`;
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const storagePath = `${experienceId}/${category}/${mediaId}_${safeName}`;

      onProgress?.(25);
      const { error: uploadErr } = await supabase.storage
        .from(BUCKET)
        .upload(storagePath, file, { upsert: false, contentType: file.type });
      if (uploadErr) throw uploadErr;

      onProgress?.(75);
      const { data: signedData } = await supabase.storage
        .from(BUCKET)
        .createSignedUrl(storagePath, 3600);

      const url = signedData?.signedUrl || '';
      await supabase.from('love_media').insert({
        id: mediaId,
        experience_id: experienceId,
        category,
        storage_path: storagePath,
        file_name: file.name,
        mime_type: file.type,
        size_bytes: file.size,
      });

      onProgress?.(100);
      const entry = {
        id: mediaId,
        url,
        storagePath,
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
      return entry;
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
