import fs from 'fs';
import { PNG } from 'pngjs';

const p1 = PNG.sync.read(fs.readFileSync('scratch/crop_detail_hands_rose.png'));
const p2 = PNG.sync.read(fs.readFileSync('scratch/test_hands_rose_segmented.png'));

// Crop 1 was: x0 = 430, y0 = 200, w = 150, h = 160
// Crop 2 was: x0 = 420, y0 = 190, w = 170, h = 170
// Let's create an aligned side-by-side on the exact same coordinate system:
// x in [420..590], y in [190..360]
const W = 170, H = 170;
const sbs = new PNG({ width: W * 2 + 10, height: H });

// Fill black
for (let i = 0; i < sbs.data.length; i += 4) {
  sbs.data[i] = 0; sbs.data[i+1] = 0; sbs.data[i+2] = 0; sbs.data[i+3] = 255;
}

// Left side: original image
import jpeg from 'jpeg-js';
const img = jpeg.decode(fs.readFileSync('C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/.user_uploaded/media_1794856355814_a6e7ea1a.jpg'));

for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const srcX = 420 + x;
    const srcY = 190 + y;
    const srcIdx = (srcY * img.width + srcX) * 4;

    // Left: master
    const dstIdxL = (y * (W * 2 + 10) + x) * 4;
    sbs.data[dstIdxL] = img.data[srcIdx];
    sbs.data[dstIdxL+1] = img.data[srcIdx+1];
    sbs.data[dstIdxL+2] = img.data[srcIdx+2];
    sbs.data[dstIdxL+3] = 255;

    // Right: segmented
    const dstIdxR = (y * (W * 2 + 10) + (x + W + 10)) * 4;
    const p2Idx = (y * W + x) * 4;
    sbs.data[dstIdxR] = p2.data[p2Idx];
    sbs.data[dstIdxR+1] = p2.data[p2Idx+1];
    sbs.data[dstIdxR+2] = p2.data[p2Idx+2];
    sbs.data[dstIdxR+3] = 255;
  }
}

fs.writeFileSync('scratch/sbs_rose_hands_detail.png', PNG.sync.write(sbs));
console.log('Saved scratch/sbs_rose_hands_detail.png');
