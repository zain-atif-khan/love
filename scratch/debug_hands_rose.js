import fs from 'fs';
import jpeg from 'jpeg-js';
import { PNG } from 'pngjs';

const MASTER_IMG_PATH = 'C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/.user_uploaded/media_1794856355814_a6e7ea1a.jpg';
const jpegData = fs.readFileSync(MASTER_IMG_PATH);
const img = jpeg.decode(jpegData, { useTArray: true });
const w = img.width, h = img.height, d = img.data;

const cw = 170, ch = 170;
const png = new PNG({ width: cw, height: ch });

for (let y = 0; y < ch; y++) {
  for (let x = 0; x < cw; x++) {
    const srcX = 420 + x;
    const srcY = 190 + y;
    const srcIdx = (srcY * w + srcX) * 4;
    const dstIdx = (y * cw + x) * 4;

    const r = d[srcIdx], g = d[srcIdx+1], b = d[srcIdx+2];
    const bri = (r + g + b) / 3;

    if (bri < 8) {
      png.data[dstIdx] = 0;
      png.data[dstIdx+1] = 0;
      png.data[dstIdx+2] = 0;
      png.data[dstIdx+3] = 255;
      continue;
    }

    // 1. Botanical Calyx, Stem & Leaves (GREEN):
    // Left leaf: x in [458..484], y in [254..276]
    // Right leaf: x in [496..518], y in [254..278]
    // Calyx: x in [480..500], y in [258..266]
    // Stem above hand: x in [488..493], y in [264..288]
    // Lower stem tip: x in [473..477], y in [328..340]
    const isLeftLeaf = (srcX >= 458 && srcX <= 484 && srcY >= 254 && srcY <= 276 && bri > 12);
    const isRightLeaf = (srcX >= 496 && srcX <= 518 && srcY >= 254 && srcY <= 278 && bri > 12);
    const isCalyx = (srcX >= 480 && srcX <= 500 && srcY >= 258 && srcY <= 266 && bri > 12);
    const isStemAbove = (srcX >= 488 && srcX <= 493 && srcY >= 264 && srcY <= 288 && bri > 12);
    const isStemBelow = (srcX >= 473 && srcX <= 477 && srcY >= 328 && srcY <= 340 && bri > 12);

    const isStemLeaf = isLeftLeaf || isRightLeaf || isCalyx || isStemAbove || isStemBelow;

    // 2. Rose Petals (RED):
    // x in [455..508], y in [212..258], where not stem/leaves
    const isPetal = (!isStemLeaf && srcX >= 455 && srcX <= 508 && srcY >= 212 && srcY <= 258 && r > 16 && r > g * 1.12 && r > b * 1.12);

    // 3. Man's Rose-Gripping Hand (BLUE):
    // x in [440..498], y in [286..330], where not stem below
    const isManHand = (!isStemBelow && srcX >= 440 && srcX <= 498 && srcY >= 286 && srcY <= 330);

    // 4. Woman's Hand & Fingers (YELLOW):
    // x in [514..580], y in [210..260]
    const isWomanHand = (srcX >= 514 && srcX <= 580 && srcY >= 210 && srcY <= 260);

    if (isPetal) {
      png.data[dstIdx] = 255;
      png.data[dstIdx+1] = 0;
      png.data[dstIdx+2] = 0;
    } else if (isStemLeaf) {
      png.data[dstIdx] = 0;
      png.data[dstIdx+1] = 255;
      png.data[dstIdx+2] = 0;
    } else if (isManHand) {
      png.data[dstIdx] = 0;
      png.data[dstIdx+1] = 140;
      png.data[dstIdx+2] = 255;
    } else if (isWomanHand) {
      png.data[dstIdx] = 255;
      png.data[dstIdx+1] = 255;
      png.data[dstIdx+2] = 0;
    } else {
      png.data[dstIdx] = bri;
      png.data[dstIdx+1] = bri;
      png.data[dstIdx+2] = bri;
    }
    png.data[dstIdx+3] = 255;
  }
}

fs.writeFileSync('scratch/test_hands_rose_segmented_refined.png', PNG.sync.write(png));
console.log('Saved scratch/test_hands_rose_segmented_refined.png');
