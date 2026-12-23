/**
 * Shared progress-storage abstraction for Section 12 — Our Little World.
 *
 * NOTE: Currently persists only IDs (never copies private letter/message contents)
 * to device-local localStorage, namespaced by experienceId and feature key.
 * Cross-device sync will be added when the authenticated backend is implemented.
 */
function buildKey(experienceId, feature) {
  const safeId = String(experienceId || 'dev-demo').replace(/[^a-zA-Z0-9_-]/g, '');
  const safeFeature = String(feature || 'default').replace(/[^a-zA-Z0-9_-]/g, '');
  return `olw:${safeId}:${safeFeature}`;
}

export function loadFeatureProgress(experienceId, feature, fallback = { ids: [], cycle: 1 }) {
  try {
    const raw = window.localStorage.getItem(buildKey(experienceId, feature));
    if (!raw) return { ...fallback };
    const parsed = JSON.parse(raw);
    return {
      ids: Array.isArray(parsed.ids) ? parsed.ids : [],
      cycle: typeof parsed.cycle === 'number' && parsed.cycle >= 1 ? parsed.cycle : 1,
    };
  } catch {
    return { ...fallback };
  }
}

export function saveFeatureProgress(experienceId, feature, data) {
  try {
    const payload = {
      ids: Array.isArray(data.ids) ? Array.from(new Set(data.ids)) : [],
      cycle: typeof data.cycle === 'number' && data.cycle >= 1 ? data.cycle : 1,
    };
    window.localStorage.setItem(buildKey(experienceId, feature), JSON.stringify(payload));
  } catch {
    // Storage quota or privacy mode — fail silently without breaking UI
  }
}

export function clearFeatureProgress(experienceId, feature) {
  try {
    window.localStorage.removeItem(buildKey(experienceId, feature));
  } catch {
    // ignore
  }
}

export function loadFeatureData(experienceId, feature, fallback = null) {
  try {
    const raw = window.localStorage.getItem(buildKey(experienceId, feature));
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function saveFeatureData(experienceId, feature, data) {
  try {
    window.localStorage.setItem(buildKey(experienceId, feature), JSON.stringify(data));
  } catch {
    // Storage quota or privacy mode — fail silently without breaking UI
  }
}
