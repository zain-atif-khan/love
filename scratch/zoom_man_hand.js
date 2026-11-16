import fs from 'fs';
import jpeg from 'jpeg-js';
import { PNG } from 'pngjs';

const jpegData = fs.readFileSync('C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/.user_uploaded/media_1794856355814_a6e7ea1a.jpg');
const raw = jpeg.decode(jpegData, { useTArray: true });
const w = raw.width;
const h = raw.height;
const d = raw.data;

// Crop Man hand & stem area: x: 440..510, y: 245..335
const cropX = 440, cropY = 245, cropW = 75, cropH = 95;
const png = new PNG({ width: cropW * 6, height: cropH * 6 });

for (let y = 0; y < cropH; y++) {
  for (let x = 0; x < cropW; x++) {
    const srcX = cropX + x;
    const srcY = cropY + y;
    const srcIdx = (srcY * w + srcX) * 4;
    const r = d[srcIdx], g = d[srcIdx+1], b = d[srcIdx+2];

    for (let dy = 0; dy < 6; dy++) {
      for (let dx = 0; dx < 6; dx++) {
        const dstIdx = ((y * 6 + dy) * (cropW * 6) + (x * 6 + dx)) * 4;
        png.data[dstIdx] = r;
        png.data[dstIdx + 1] = g;
        png.data[dstIdx + 2] = b;
        png.data[dstIdx + 3] = 255;
      }
    }
  }
}

const outPath = 'C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/man_hand_stem_6x_zoom.png';
fs.writeFileSync(outPath, PNG.sync.write(png));
console.log('Wrote 6x zoomed man hand to', outPath);
