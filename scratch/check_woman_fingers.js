import fs from 'fs';
import jpeg from 'jpeg-js';

const jpegData = fs.readFileSync('C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/.user_uploaded/media_1794856355814_a6e7ea1a.jpg');
const raw = jpeg.decode(jpegData, { useTArray: true });
const w = raw.width;
const d = raw.data;

console.log('--- Woman 5 Fingers Detailed Pixel Scan ---');
// Let us scan columns x from 500 (fingertips) to 560 (palm/wrist)
for (let x = 500; x <= 560; x += 3) {
  let activeY = [];
  for (let y = 215; y <= 248; y++) {
    const idx = (y * w + x) * 4;
    const r = d[idx], g = d[idx+1], b = d[idx+2];
    const bri = (r + g + b) / 3;
    // exclude red rose petals
    if (x <= 515 && r > 50 && r > g * 1.3 && r > b * 1.3) continue;
    if (bri > 30) {
      activeY.push(y);
    }
  }
  if (activeY.length > 0) {
    console.log(`x=${x}: Y in [${Math.min(...activeY)}..${Math.max(...activeY)}], points: ${activeY.join(',')}`);
  }
}
