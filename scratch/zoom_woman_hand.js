import fs from 'fs';
import jpeg from 'jpeg-js';
import { PNG } from 'pngjs';

const jpegData = fs.readFileSync('C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/.user_uploaded/media_1794856355814_a6e7ea1a.jpg');
const raw = jpeg.decode(jpegData, { useTArray: true });
const w = raw.width;
const h = raw.height;
const d = raw.data;

// Generate an ultra-high-contrast visualization of the hand area
// x: 495..585, y: 210..250
const cropW = 90, cropH = 40;
const png = new PNG({ width: cropW * 8, height: cropH * 8 });

// Scale 8x nearest neighbor
for (let y = 0; y < cropH; y++) {
  for (let x = 0; x < cropW; x++) {
    const srcX = 495 + x;
    const srcY = 210 + y;
    const srcIdx = (srcY * w + srcX) * 4;
    const r = d[srcIdx], g = d[srcIdx+1], b = d[srcIdx+2];

    for (let dy = 0; dy < 8; dy++) {
      for (let dx = 0; dx < 8; dx++) {
        const dstIdx = ((y * 8 + dy) * (cropW * 8) + (x * 8 + dx)) * 4;
        png.data[dstIdx] = r;
        png.data[dstIdx + 1] = g;
        png.data[dstIdx + 2] = b;
        png.data[dstIdx + 3] = 255;
      }
    }
  }
}

const outPath = 'C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/woman_hand_8x_zoom.png';
fs.writeFileSync(outPath, PNG.sync.write(png));
console.log('Wrote 8x zoomed woman hand to', outPath);
