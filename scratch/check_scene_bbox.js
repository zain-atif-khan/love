import fs from 'fs';
import jpeg from 'jpeg-js';

const jpegData = fs.readFileSync('C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/.user_uploaded/media_1794860804158_6f256451.jpg');
const raw = jpeg.decode(jpegData, { useTArray: true });
const w = raw.width;  // 1024
const h = raw.height; // 682
const d = raw.data;

console.log('=== EXACT BOUNDING BOX OF COMPLETE SCENE ===');
let minX = 9999, maxX = 0, minY = 9999, maxY = 0;
let brightPixels = 0;

for (let y = 0; y < h; y++) {
  for (let x = 0; x < w; x++) {
    const idx = (y * w + x) * 4;
    const bri = (d[idx] + d[idx+1] + d[idx+2]) / 3;
    if (bri > 12) {
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
      brightPixels++;
    }
  }
}

console.log(`Bounding Box: X[${minX}..${maxX}], Y[${minY}..${maxY}]`);
console.log(`Width = ${maxX - minX + 1}, Height = ${maxY - minY + 1}`);
console.log(`Total non-black pixels: ${brightPixels}`);
console.log(`Scene Center: X = ${((minX + maxX)/2).toFixed(1)}, Y = ${((minY + maxY)/2).toFixed(1)}`);
