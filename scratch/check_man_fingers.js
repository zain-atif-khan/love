import fs from 'fs';
import jpeg from 'jpeg-js';

const jpegData = fs.readFileSync('C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/.user_uploaded/media_1794856355814_a6e7ea1a.jpg');
const raw = jpeg.decode(jpegData, { useTArray: true });
const w = raw.width;
const d = raw.data;

console.log('--- Man Fingers (Knuckles) Analysis ---');
for (let y = 276; y <= 320; y++) {
  let avgBri = 0, count = 0;
  for (let x = 475; x <= 495; x++) {
    const idx = (y * w + x) * 4;
    const bri = (d[idx] + d[idx+1] + d[idx+2]) / 3;
    if (bri > 25) {
      avgBri += bri;
      count++;
    }
  }
  if (count > 0) {
    const b = (avgBri / count).toFixed(1);
    const bar = '#'.repeat(Math.round(b / 8));
    console.log(`y=${y} (pts=${count}): ${b.padStart(5)} ${bar}`);
  }
}
