import fs from 'fs';
import { PNG } from 'pngjs';
import path from 'path';

const outDir = 'C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be';
const fullPath = path.join(outDir, 'before_touch_master_full.png');

fs.createReadStream(fullPath)
  .pipe(new PNG())
  .on('parsed', function() {
    console.log(`Loaded full image: ${this.width} x ${this.height}`);

    function crop(cx, cy, cw, ch, outName) {
      const cropped = new PNG({ width: cw, height: ch });
      for (let y = 0; y < ch; y++) {
        for (let x = 0; x < cw; x++) {
          const srcIdx = ((cy + y) * 1920 + (cx + x)) * 4;
          const dstIdx = (y * cw + x) * 4;
          cropped.data[dstIdx] = this.data[srcIdx];
          cropped.data[dstIdx+1] = this.data[srcIdx+1];
          cropped.data[dstIdx+2] = this.data[srcIdx+2];
          cropped.data[dstIdx+3] = this.data[srcIdx+3];
        }
      }
      const dest = path.join(outDir, outName);
      cropped.pack().pipe(fs.createWriteStream(dest)).on('finish', () => {
        console.log(`Saved ${outName} (${cw}x${ch})`);
      });
    }

    // 1. Hands & Rose closeup: x: 820, y: 310, w: 260, h: 260
    crop.call(this, 820, 310, 260, 260, 'final_verification_hands_rose_gap.png');

    // 2. Woman's Lower Dress & Floor Stardust: x: 920, y: 550, w: 680, h: 360
    crop.call(this, 920, 550, 680, 360, 'final_verification_dress_bottom_floor.png');

    // 3. Man's Kneeling Pose & Shoes on Floor: x: 320, y: 550, w: 600, h: 360
    crop.call(this, 320, 550, 600, 360, 'final_verification_man_kneeling_floor.png');

    // 4. Centered Couple Crop: x: 300, y: 80, w: 1320, h: 860
    crop.call(this, 300, 80, 1320, 860, 'final_verification_before_touch_couple.png');
  });
