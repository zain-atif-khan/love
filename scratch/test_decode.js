import fs from 'fs';
import jpeg from 'jpeg-js';
import { PNG } from 'pngjs';

const jpegData = fs.readFileSync('C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/.user_uploaded/media_1794856355814_a6e7ea1a.jpg');
const rawImageData = jpeg.decode(jpegData, { useTArray: true });
console.log('Decoded successfully! Dimensions:', rawImageData.width, 'x', rawImageData.height);

// Crop rose and hands: x: 410..600, y: 170..340
const cropX = 410, cropY = 170, cropW = 190, cropH = 170;
const png = new PNG({ width: cropW, height: cropH });

for (let y = 0; y < cropH; y++) {
  for (let x = 0; x < cropW; x++) {
    const srcIdx = ((cropY + y) * rawImageData.width + (cropX + x)) * 4;
    const dstIdx = (y * cropW + x) * 4;
    png.data[dstIdx] = rawImageData.data[srcIdx];
    png.data[dstIdx + 1] = rawImageData.data[srcIdx + 1];
    png.data[dstIdx + 2] = rawImageData.data[srcIdx + 2];
    png.data[dstIdx + 3] = rawImageData.data[srcIdx + 3];
  }
}

const outPath = 'C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/ref_macro_hands_rose_zoomed.png';
fs.writeFileSync(outPath, PNG.sync.write(png));
console.log('Wrote', outPath);
