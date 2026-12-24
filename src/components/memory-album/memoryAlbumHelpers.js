/**
 * Dynamic pagination & spread grouping for the Memory Album.
 * Supports any number of configurable memories, including odd page counts,
 * appending the final handwritten closing page automatically.
 */
export function buildAlbumPages(config = {}) {
  const rawPages = Array.isArray(config.pages) ? config.pages : [];
  const sorted = [...rawPages].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  const memoryPages = sorted.map((p, idx) => ({
    ...p,
    id: p.id || `memory-page-${idx + 1}`,
    pageNumber: idx + 1,
    isClosing: false,
  }));

  // Final handwritten emotional closing page
  memoryPages.push({
    id: 'album-closing-page',
    pageNumber: memoryPages.length + 1,
    isClosing: true,
    closingLines: config.closingLines || [
      "My favourite memories are still the ones we haven't made yet.",
      "Here's to a lifetime of little moments with you.",
    ],
    signature: config.signature || '',
  });

  return memoryPages;
}

/**
 * Pairs pages into desktop double-page sheets for GrabFold.
 * Handles odd page counts by adding a clean blank parchment inner leaf.
 */
export function buildDesktopSheets(pages) {
  const sheets = [];
  for (let i = 0; i < pages.length; i += 2) {
    sheets.push({
      front: pages[i],
      back: pages[i + 1] || {
        id: `blank-leaf-${i}`,
        pageNumber: pages.length + 1,
        isBlank: true,
      },
    });
  }
  return sheets;
}
