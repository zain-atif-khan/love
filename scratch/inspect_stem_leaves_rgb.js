import fs from 'fs';
import jpeg from 'jpeg-js';

const jpegData = fs.readFileSync('C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/.user_uploaded/media_1794856355814_a6e7ea1a.jpg');
const raw = jpeg.decode(jpegData, { useTArray: true });
const w = raw.width;
const d = raw.data;

console.log('Inspecting pixels along stem and leaves...');
for (let y = 245; y <= 275; y += 3) {
  const row = [];
  for (let x = 450; x <= 505; x += 3) {
    const idx = (y * w + x) * 4;
    const r = d[idx], g = d[idx+1], b = d[idx+2];
    if (r + g + b > 30) {
      row.push(`(${x},${y}): R=${r},G=${g},B=${b}`);
    }
  }
  if (row.length > 0) {
    console.log(row.join(' | '));
  }
}
