import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../firebase/firebaseApp';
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

    if (!isFirebaseConfigured || !db) {
      setConfig(defaultConfig);
      setSource('local');
      return undefined;
    }

    async function loadFromFirestore() {
      setLoading(true);
      try {
        const configRef = doc(db, 'experiences', experienceId, 'configuration', 'main');
        const snap = await getDoc(configRef);
        if (!cancelled && snap.exists()) {
          const remote = snap.data();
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
          setSource('firestore');
        } else if (!cancelled) {
          setConfig(defaultConfig);
          setSource('local');
        }
      } catch {
        // Graceful fallback to local sample configuration on network/auth/permission errors
        if (!cancelled) {
          setConfig(defaultConfig);
          setSource('local');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadFromFirestore();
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
      isFirebaseConfigured,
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
      isFirebaseConfigured,
    };
  }
  return ctx;
}

/**
 * Intentional one-time seed utility for future admin/CLI use.
 * Never called automatically on app startup.
 */
export async function seedExperienceToFirestore(experienceId = 'default') {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase is not configured.');
  }
  const payload = buildDefaultExperienceConfig(experienceId);
  const configRef = doc(db, 'experiences', experienceId, 'configuration', 'main');
  await setDoc(configRef, payload, { merge: true });
  experienceCache.set(experienceId, payload);
  return payload;
}
