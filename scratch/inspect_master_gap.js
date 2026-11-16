import fs from 'fs';
import jpeg from 'jpeg-js';

const jpegData = fs.readFileSync('C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/.user_uploaded/media_1794860804158_6f256451.jpg');
const raw = jpeg.decode(jpegData, { useTArray: true });
const w = raw.width;
const h = raw.height;
const d = raw.data;

console.log('--- Inspecting Master Reference Gap & Dress ---');
// 1. Rightmost petal x at y=220..235
let maxPetalX = 0, petalY = 0;
for (let y = 220; y <= 235; y++) {
  for (let x = 480; x <= 520; x++) {
    const idx = (y * w + x) * 4;
    const r = d[idx], g = d[idx+1], b = d[idx+2];
    if (r > 60 && r > g * 1.5 && r > b * 1.5) {
      if (x > maxPetalX) {
        maxPetalX = x;
        petalY = y;
      }
    }
  }
}
console.log(`Rightmost rose petal in master ref: x=${maxPetalX}, y=${petalY}`);

// 2. Leftmost fingertip x at y=220..235
let minFingerX = 9999, fingerY = 0;
for (let y = 220; y <= 235; y++) {
  for (let x = 500; x <= 540; x++) {
    const idx = (y * w + x) * 4;
    const r = d[idx], g = d[idx+1], b = d[idx+2];
    const bri = (r + g + b) / 3;
    // Exclude red petals
    if (r > g * 1.4 && r > b * 1.4 && (g < 30 || b < 30)) continue;
    if (bri > 30) {
      if (x < minFingerX) {
        minFingerX = x;
        fingerY = y;
      }
    }
  }
}
console.log(`Leftmost fingertip in master ref: x=${minFingerX}, y=${fingerY}`);
console.log(`GAP in master ref: ${minFingerX - maxPetalX} pixels`);

// 3. Dress extent in master ref:
let minDressY = 9999, maxDressY = 0;
let minDressX = 9999, maxDressX = 0;
let dressPixelCount = 0;

for (let y = 250; y < h; y++) {
  for (let x = 490; x < w; x++) {
    const idx = (y * w + x) * 4;
    const bri = (d[idx] + d[idx+1] + d[idx+2]) / 3;
    if (bri > 12) {
      minDressY = Math.min(minDressY, y);
      maxDressY = Math.max(maxDressY, y);
      minDressX = Math.min(minDressX, x);
      maxDressX = Math.max(maxDressX, x);
      dressPixelCount++;
    }
  }
}
console.log(`Dress extent in master ref: Y[${minDressY}..${maxDressY}], X[${minDressX}..${maxDressX}], count=${dressPixelCount}`);
