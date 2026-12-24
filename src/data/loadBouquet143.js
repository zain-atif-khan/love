let cachedBouquetPromise = null;

/**
 * Loads the pre-baked lightweight 143-language particle bouquet binary (/bouquet_143.bin).
 * Includes reference-guided rose contours, stems, leaves, ribbon, and all 143 language glyphs.
 */
export function loadBouquet143Data({ isMobile = false } = {}) {
  if (!cachedBouquetPromise) {
    cachedBouquetPromise = (async () => {
      const response = await fetch('/bouquet_143.bin');
      if (!response.ok) {
        throw new Error(`Failed to load bouquet_143.bin: ${response.statusText}`);
      }
      const arrayBuffer = await response.arrayBuffer();
      const rawCount = new Uint32Array(arrayBuffer, 0, 1)[0];
      const f = new Float32Array(arrayBuffer, 4);
      return { rawCount, f };
    })();
  }

  return cachedBouquetPromise.then(({ rawCount, f }) => {
    const stride = isMobile ? 2 : 1; // Subtle mobile LOD while keeping all hero glyph particles
    const startPos = [];
    const midPos = [];
    const targetPos = [];
    const colors = [];
    const orderStart = [];
    const orderDur = [];
    const sizes = [];
    const randoms = [];
    const roles = [];
    const highlightGroups = [];

    for (let i = 0; i < rawCount; i++) {
      const base = i * 17;
      const role = f[base + 15];
      // Always keep hero & secondary glyph phrases + ribbon at full clarity; thin non-hero petals on mobile
      if (stride > 1 && role < 0.5 && (i % stride !== 0)) continue;

      startPos.push(f[base], f[base + 1], f[base + 2]);
      midPos.push(f[base + 3], f[base + 4], f[base + 5]);
      targetPos.push(f[base + 6], f[base + 7], f[base + 8]);
      colors.push(f[base + 9], f[base + 10], f[base + 11]);
      orderStart.push(f[base + 12]);
      orderDur.push(f[base + 13]);
      sizes.push(f[base + 14]);
      randoms.push(((i * 9301 + 49297) % 233280) / 233280);
      roles.push(role);
      highlightGroups.push(f[base + 16]);
    }

    return {
      count: sizes.length,
      startPos: new Float32Array(startPos),
      midPos: new Float32Array(midPos),
      targetPos: new Float32Array(targetPos),
      colors: new Float32Array(colors),
      orderStart: new Float32Array(orderStart),
      orderDur: new Float32Array(orderDur),
      sizes: new Float32Array(sizes),
      randoms: new Float32Array(randoms),
      roles: new Float32Array(roles),
      highlightGroups: new Float32Array(highlightGroups),
    };
  });
}
