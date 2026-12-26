import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { supabase, isSupabaseConfigured } from '../supabase/supabaseClient';
import { buildDefaultExperienceConfig } from '../config/experienceSchema';

const ExperienceContext = createContext(null);
const experienceCache = new Map();

export function ExperienceProvider({ experienceId = 'default', children }) {
  const defaultConfig = useMemo(
    () => buildDefaultExperienceConfig(experienceId),
    [experienceId]
  );

  const [config, setConfig] = useState(
    () => experienceCache.get(experienceId) || defaultConfig
  );
  const [loading, setLoading] = useState(false);
  const [source, setSource] = useState(
    experienceCache.has(experienceId) ? 'cache' : 'local'
  );

  useEffect(() => {
    let cancelled = false;

    if (experienceCache.has(experienceId)) {
      setConfig(experienceCache.get(experienceId));
      setSource('cache');
      return undefined;
    }

    if (!isSupabaseConfigured || !supabase) {
      setConfig(defaultConfig);
      setSource('local');
      return undefined;
    }

    async function loadFromSupabase() {
      setLoading(true);
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
          if (!cancelled) {
            setConfig(defaultConfig);
            setSource('local');
          }
          return;
        }

        const { data: expRow } = await supabase
          .from('love_experiences')
          .select('revision, config')
          .eq('id', experienceId)
          .maybeSingle();

        const remote = expRow?.config;
        if (!cancelled && remote && Object.keys(remote).length > 0) {
          const merged = {
            ...defaultConfig,
            ...remote,
            identity: { ...defaultConfig.identity, ...(remote.identity || {}) },
            cinematic: { ...defaultConfig.cinematic, ...(remote.cinematic || {}) },
            world: { ...defaultConfig.world, ...(remote.world || {}) },
            features: { ...defaultConfig.features, ...(remote.features || {}) },
          };
          experienceCache.set(experienceId, merged);
          setConfig(merged);
          setSource('supabase');
        } else if (!cancelled) {
          setConfig(defaultConfig);
          setSource('local');
        }
      } catch {
        if (!cancelled) {
          setConfig(defaultConfig);
          setSource('local');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadFromSupabase();
    return () => {
      cancelled = true;
    };
  }, [experienceId, defaultConfig]);

  const value = useMemo(
    () => ({
      experienceId,
      config,
      loading,
      source,
      isSupabaseConfigured,
    }),
    [experienceId, config, loading, source]
  );

  return (
    <ExperienceContext.Provider value={value}>
      {children}
    </ExperienceContext.Provider>
  );
}

export function useExperience() {
  const ctx = useContext(ExperienceContext);
  if (!ctx) {
    return {
      experienceId: 'default',
      config: buildDefaultExperienceConfig('default'),
      loading: false,
      source: 'local',
      isSupabaseConfigured,
    };
  }
  return ctx;
}
