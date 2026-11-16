import fs from 'fs';
import jpeg from 'jpeg-js';

const jpegData = fs.readFileSync('C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/.user_uploaded/media_1794856355814_a6e7ea1a.jpg');
const raw = jpeg.decode(jpegData, { useTArray: true });
const w = raw.width;
const d = raw.data;

console.log('--- Stem below hand ---');
for (let y = 320; y <= 340; y += 2) {
  for (let x = 475; x <= 495; x++) {
    const idx = (y * w + x) * 4;
    const r = d[idx], g = d[idx+1], b = d[idx+2];
    const bri = (r + g + b) / 3;
    if (bri > 30) {
      console.log(`y=${y}, x=${x}: R=${r}, G=${g}, B=${b}`);
    }
  }
}
