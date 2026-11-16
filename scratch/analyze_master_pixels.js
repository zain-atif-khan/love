import fs from 'fs';
import jpeg from 'jpeg-js';
import { PNG } from 'pngjs';

const jpegData = fs.readFileSync('C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/.user_uploaded/media_1794856355814_a6e7ea1a.jpg');
const raw = jpeg.decode(jpegData, { useTArray: true });
const w = raw.width; // 1024
const h = raw.height; // 682
const d = raw.data;

console.log(`Image dimensions: ${w} x ${h}`);

// Let us find local maxima (individual stardust particles) across the image!
// A particle center is a pixel (x, y) that is brighter than background (bri > threshold)
// and is a local peak or high-contrast element.

// Also, let us analyze the regions:
// 1. Rose Bloom
let roseBloomPixels = 0;
let minX_rose = w, maxX_rose = 0, minY_rose = h, maxY_rose = 0;

for (let y = 180; y <= 260; y++) {
  for (let x = 430; x <= 520; x++) {
    const idx = (y * w + x) * 4;
    const r = d[idx], g = d[idx+1], b = d[idx+2];
    // Red petal condition
    if (r > 35 && r > g * 1.25 && r > b * 1.25) {
      roseBloomPixels++;
      minX_rose = Math.min(minX_rose, x);
      maxX_rose = Math.max(maxX_rose, x);
      minY_rose = Math.min(minY_rose, y);
      maxY_rose = Math.max(maxY_rose, y);
    }
  }
}
console.log(`Rose bloom: ${roseBloomPixels} red pixels. Bounding box: X[${minX_rose}..${maxX_rose}], Y[${minY_rose}..${maxY_rose}]`);

// 2. Green Stem & Leaves
let greenPixels = 0;
let minX_green = w, maxX_green = 0, minY_green = h, maxY_green = 0;
for (let y = 240; y <= 330; y++) {
  for (let x = 435; x <= 510; x++) {
    const idx = (y * w + x) * 4;
    const r = d[idx], g = d[idx+1], b = d[idx+2];
    // Botanical green / luminous leaf vein: g > 30 and g > r * 0.85 and g > b * 1.05 or luminous emerald
    const isGreen = (g > 30 && g > r * 0.82 && g > b * 1.05) || (g > 50 && g >= r && g > b);
    if (isGreen) {
      greenPixels++;
      minX_green = Math.min(minX_green, x);
      maxX_green = Math.max(maxX_green, x);
      minY_green = Math.min(minY_green, y);
      maxY_green = Math.max(maxY_green, y);
    }
  }
}
console.log(`Green stem & leaves: ${greenPixels} green pixels. Bounding box: X[${minX_green}..${maxX_green}], Y[${minY_green}..${maxY_green}]`);

// 3. Man's Hand
let manHandPixels = 0;
let minX_mHand = w, maxX_mHand = 0, minY_mHand = h, maxY_mHand = 0;
for (let y = 265; y <= 330; y++) {
  for (let x = 445; x <= 490; x++) {
    const idx = (y * w + x) * 4;
    const r = d[idx], g = d[idx+1], b = d[idx+2];
    // Exclude green stem & leaves
    const isGreen = (g > 30 && g > r * 0.82 && g > b * 1.05);
    if (!isGreen && (r + g + b) / 3 > 18) {
      manHandPixels++;
      minX_mHand = Math.min(minX_mHand, x);
      maxX_mHand = Math.max(maxX_mHand, x);
      minY_mHand = Math.min(minY_mHand, y);
      maxY_mHand = Math.max(maxY_mHand, y);
    }
  }
}
console.log(`Man's hand: ${manHandPixels} pixels. Bounding box: X[${minX_mHand}..${maxX_mHand}], Y[${minY_mHand}..${maxY_mHand}]`);

// 4. Woman's Hand
let womanHandPixels = 0;
let minX_wHand = w, maxX_wHand = 0, minY_wHand = h, maxY_wHand = 0;
for (let y = 190; y <= 250; y++) {
  for (let x = 505; x <= 565; x++) {
    const idx = (y * w + x) * 4;
    const r = d[idx], g = d[idx+1], b = d[idx+2];
    // Woman's hand is blush pink (r > 30, b > 20, r > g)
    const isPink = (r > 25 && b > 15 && r >= g && !(r > 40 && g < 15 && b < 15));
    if (isPink && (r + g + b) / 3 > 18) {
      womanHandPixels++;
      minX_wHand = Math.min(minX_wHand, x);
      maxX_wHand = Math.max(maxX_wHand, x);
      minY_wHand = Math.min(minY_wHand, y);
      maxY_wHand = Math.max(maxY_wHand, y);
    }
  }
}
console.log(`Woman's hand: ${womanHandPixels} pixels. Bounding box: X[${minX_wHand}..${maxX_wHand}], Y[${minY_wHand}..${maxY_wHand}]`);
