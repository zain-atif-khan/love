import fs from 'fs';
import jpeg from 'jpeg-js';

const jpegData = fs.readFileSync('C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/.user_uploaded/media_1794856355814_a6e7ea1a.jpg');
const raw = jpeg.decode(jpegData, { useTArray: true });
const w = raw.width;
const d = raw.data;

console.log('--- True Rose Petal Bottom Boundary Scan ---');
// True rose petal is vivid saturated red: r > 80, and r > 1.8 * g, and r > 1.8 * b
for (let y = 215; y <= 260; y++) {
  let redPixels = [];
  for (let x = 460; x <= 530; x++) {
    const idx = (y * w + x) * 4;
    const r = d[idx], g = d[idx+1], b = d[idx+2];
    if (r > 60 && r > g * 1.6 && r > b * 1.6) {
      redPixels.push(x);
    }
  }
  if (redPixels.length > 0) {
    console.log(`y=${y}: ${redPixels.length} pure red pixels, X in [${Math.min(...redPixels)}..${Math.max(...redPixels)}]`);
  }
}
