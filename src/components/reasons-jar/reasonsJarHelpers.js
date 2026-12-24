export function initializeJarState(saved, allReasons) {
  const allIds = allReasons.map((r) => r.id);
  const validSet = new Set(allIds);

  // If already in new two-jar format, validate & reconcile with allReasons
  if (saved && Array.isArray(saved.unseenIds) && Array.isArray(saved.seenIds)) {
    const seenSet = new Set(saved.seenIds.filter((id) => validSet.has(id)));
    const unseenSet = new Set(
      saved.unseenIds.filter((id) => validSet.has(id) && !seenSet.has(id))
    );
    // Any newly added reasons go to unseen
    for (const id of allIds) {
      if (!seenSet.has(id) && !unseenSet.has(id)) {
        unseenSet.add(id);
      }
    }
    const discoveredSet = new Set(
      (Array.isArray(saved.discoveredIds) ? saved.discoveredIds : Array.from(seenSet)).filter(
        (id) => validSet.has(id)
      )
    );
    return {
      unseenIds: Array.from(unseenSet),
      seenIds: Array.from(seenSet),
      discoveredIds: Array.from(discoveredSet),
      lastPickedId: saved.lastPickedId || null,
    };
  }

  // Migrate legacy single-jar format: { ids: [...] }
  const legacySeen = Array.isArray(saved?.ids)
    ? saved.ids.filter((id) => validSet.has(id))
    : [];
  const seenSet = new Set(legacySeen);
  const unseenIds = allIds.filter((id) => !seenSet.has(id));

  return {
    unseenIds,
    seenIds: Array.from(seenSet),
    discoveredIds: Array.from(seenSet),
    lastPickedId: null,
  };
}

export function pickRandomNoteId(poolIds, lastPickedId, discoveredIds = [], prioritizeUndiscovered = false) {
  if (!poolIds || poolIds.length === 0) return null;
  if (poolIds.length === 1) return poolIds[0];

  let candidates = poolIds.filter((id) => id !== lastPickedId);
  if (candidates.length === 0) candidates = poolIds;

  if (prioritizeUndiscovered && discoveredIds.length > 0) {
    const discoveredSet = new Set(discoveredIds);
    const undiscovered = candidates.filter((id) => !discoveredSet.has(id));
    if (undiscovered.length > 0) {
      candidates = undiscovered;
    }
  }

  return candidates[Math.floor(Math.random() * candidates.length)];
}

const CHIT_TONES = [
  'linear-gradient(135deg, #f3e1c3 0%, #e4caa0 100%)', // warm beige
  'linear-gradient(135deg, #faf0de 0%, #ecd9b9 100%)', // cream
  'linear-gradient(135deg, #f6e0e2 0%, #e6c6ca 100%)', // subtle blush-pink paper
];

function seededRandom(seed) {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

export function buildChitPile(noteCount, seedOffset = 0) {
  if (noteCount <= 0) return [];
  const visualCount = Math.min(26, Math.max(1, Math.ceil(noteCount * 0.65)));
  const chits = [];

  for (let i = 0; i < visualCount; i++) {
    const s = i + 1 + seedOffset * 100;
    const r1 = seededRandom(s);
    const r2 = seededRandom(s + 17);
    const r3 = seededRandom(s + 37);
    const r4 = seededRandom(s + 59);

    const row = Math.floor(i / 5);
    const col = i % 5;
    const leftPct = 14 + col * 14 + (r1 - 0.5) * 10;
    const bottomPx = 10 + row * 12 + r2 * 8;
    const rotateDeg = (r3 - 0.5) * 44;
    const tone = CHIT_TONES[Math.floor(r4 * CHIT_TONES.length) % CHIT_TONES.length];

    chits.push({
      key: `chit-${seedOffset}-${i}`,
      leftPct: Math.max(10, Math.min(72, leftPct)),
      bottomPx: Math.min(82, bottomPx),
      rotateDeg,
      tone,
      zIndex: i + 1,
    });
  }

  return chits;
}
