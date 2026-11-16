import fs from 'fs';
import jpeg from 'jpeg-js';

const jpegData = fs.readFileSync('C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/.user_uploaded/media_1794860804158_6f256451.jpg');
const raw = jpeg.decode(jpegData, { useTArray: true });
const w = raw.width;
const h = raw.height;
const d = raw.data;

console.log('--- Checking Vertical Extents across Master Reference ---');
// Let us scan row by row from y=450 to y=681 and find active pixels on left (man) and right (woman)
for (let y = 450; y < h; y += 10) {
  let manPts = 0, womanPts = 0;
  for (let x = 0; x < w; x++) {
    const idx = (y * w + x) * 4;
    const bri = (d[idx] + d[idx+1] + d[idx+2]) / 3;
    if (bri > 15) {
      if (x < 490) manPts++;
      else womanPts++;
    }
  }
  if (manPts > 0 || womanPts > 0) {
    console.log(`y=${y}: manPts=${manPts}, womanPts=${womanPts}`);
  }
}
