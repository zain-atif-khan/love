import fs from 'fs';
import { PNG } from 'pngjs';
import jpeg from 'jpeg-js';

const masterBuf = fs.readFileSync('C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/.user_uploaded/media_1794856355814_a6e7ea1a.jpg');
const masterImg = jpeg.decode(masterBuf);

const renderBuf = fs.readFileSync('C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/before_touch_master_full.png');
const renderImg = PNG.sync.read(renderBuf);

// Both images will be scaled or cropped to a clean side-by-side comparison
// Let's create an output image of width 2048 x 682
const W = 1024;
const H = 682;
const sbs = new PNG({ width: W * 2 + 16, height: H });

// Fill background black
for (let i = 0; i < sbs.data.length; i += 4) {
  sbs.data[i] = 0; sbs.data[i+1] = 0; sbs.data[i+2] = 0; sbs.data[i+3] = 255;
}

// 1. Left side: Master Reference (1024 x 682)
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const srcIdx = (y * masterImg.width + x) * 4;
    const dstIdx = (y * (W * 2 + 16) + x) * 4;
    sbs.data[dstIdx] = masterImg.data[srcIdx];
    sbs.data[dstIdx+1] = masterImg.data[srcIdx+1];
    sbs.data[dstIdx+2] = masterImg.data[srcIdx+2];
    sbs.data[dstIdx+3] = 255;
  }
}

// 2. Right side: WebGL Render (Crop & scale 1920x1080 to 1024x682)
// In 1920x1080 screenshot:
// The proposal couple is centered: x in [300..1620] (w = 1320), y in [100..970] (h = 870)
// Let's crop x in [350..1570] (w = 1220), y in [120..932] (h = 812) and map to 1024x682
const rx0 = 360, ry0 = 130, rw = 1200, rh = 800;

for (let y = 0; y < H; y++) {
  const srcY = Math.min(renderImg.height - 1, Math.floor(ry0 + (y / H) * rh));
  for (let x = 0; x < W; x++) {
    const srcX = Math.min(renderImg.width - 1, Math.floor(rx0 + (x / W) * rw));
    const srcIdx = (srcY * renderImg.width + srcX) * 4;
    const dstIdx = (y * (W * 2 + 16) + (x + W + 16)) * 4;

    sbs.data[dstIdx] = renderImg.data[srcIdx];
    sbs.data[dstIdx+1] = renderImg.data[srcIdx+1];
    sbs.data[dstIdx+2] = renderImg.data[srcIdx+2];
    sbs.data[dstIdx+3] = 255;
  }
}

const outPath = 'C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/sbs_master_vs_render_perfect.png';
fs.writeFileSync(outPath, PNG.sync.write(sbs));
console.log('Saved perfect side-by-side comparison to:', outPath);
