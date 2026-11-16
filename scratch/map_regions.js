import fs from 'fs';
import jpeg from 'jpeg-js';
import { PNG } from 'pngjs';

const jpegData = fs.readFileSync('C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/.user_uploaded/media_1794856355814_a6e7ea1a.jpg');
const raw = jpeg.decode(jpegData, { useTArray: true });
const w = raw.width;
const h = raw.height;
const d = raw.data;

// Let us inspect the exact bounding regions in ref_macro_hands_rose_zoomed:
// Rose Bloom:
// Let us scan row by row from y=210 to y=260 and find the left and right extents of the red petals
console.log('=== ROSE BLOOM PETALS ===');
for (let y = 215; y <= 255; y += 2) {
  let minX = 9999, maxX = -1;
  for (let x = 450; x <= 525; x++) {
    const idx = (y * w + x) * 4;
    const r = d[idx], g = d[idx+1], b = d[idx+2];
    if (r > 35 && r > g * 1.2 && r > b * 1.2) {
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
    }
  }
  if (maxX >= 0) {
    console.log(`y=${y}: x in [${minX}..${maxX}], width=${maxX - minX + 1}`);
  }
}

// Inspect Woman Hand:
console.log('\n=== WOMAN HAND ===');
for (let y = 215; y <= 250; y += 2) {
  let minX = 9999, maxX = -1;
  for (let x = 505; x <= 585; x++) {
    const idx = (y * w + x) * 4;
    const r = d[idx], g = d[idx+1], b = d[idx+2];
    const bri = (r + g + b) / 3;
    if (bri > 30) {
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
    }
  }
  if (maxX >= 0) {
    console.log(`y=${y}: x in [${minX}..${maxX}]`);
  }
}

// Inspect Man Hand:
console.log('\n=== MAN HAND ===');
for (let y = 265; y <= 330; y += 3) {
  let minX = 9999, maxX = -1;
  for (let x = 440; x <= 495; x++) {
    const idx = (y * w + x) * 4;
    const r = d[idx], g = d[idx+1], b = d[idx+2];
    const bri = (r + g + b) / 3;
    if (bri > 30) {
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
    }
  }
  if (maxX >= 0) {
    console.log(`y=${y}: x in [${minX}..${maxX}]`);
  }
}
