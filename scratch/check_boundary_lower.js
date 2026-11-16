import fs from 'fs';
import jpeg from 'jpeg-js';

const jpegData = fs.readFileSync('C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/.user_uploaded/media_1794856355814_a6e7ea1a.jpg');
const raw = jpeg.decode(jpegData, { useTArray: true });
const w = raw.width;
const d = raw.data;

console.log('--- Calyx vs Bloom Boundary Scan (Y=253..275) ---');
for (let y = 253; y <= 275; y++) {
  let redCount = 0, otherCount = 0;
  for (let x = 460; x <= 520; x++) {
    const idx = (y * w + x) * 4;
    const r = d[idx], g = d[idx+1], b = d[idx+2];
    if (r > 30 && r > g * 1.35 && r > b * 1.35) redCount++;
    else if ((r + g + b) / 3 > 25) otherCount++;
  }
  console.log(`y=${y}: red=${redCount}, other=${otherCount}`);
}
