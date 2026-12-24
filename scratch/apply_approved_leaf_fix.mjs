import fs from 'fs';
import path from 'path';

const BACKUP_PATH = path.resolve('scratch/love_story.backup.bin');
const BIN_PATH = path.resolve('public/love_story.bin');

const raw = fs.readFileSync(BACKUP_PATH);
const ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
const count = new Uint32Array(ab, 4, 1)[0];

let off = 8;
const posInitial = new Float32Array(ab, off, count * 3); off += count * 12;
const posRest = new Float32Array(ab, off, count * 3); off += count * 12;
const posTouch = new Float32Array(ab, off, count * 3); off += count * 12;
const partTypes = new Float32Array(ab, off, count); off += count * 4;
const revealOrders = new Float32Array(ab, off, count); off += count * 4;
const sizes = new Float32Array(ab, off, count); off += count * 4;
const colorTs = new Float32Array(ab, off, count); off += count * 4;
const randomSeeds = new Float32Array(ab, off, count);

// 1. Find loose middle-gap ghost particles (aPartType === 4.5 in the gap between rose and woman's hand)
const looseIndices = [];
for (let i = 0; i < count; i++) {
  if (Math.abs(partTypes[i] - 4.5) < 0.1) {
    const x = posTouch[i * 3];
    const y = posTouch[i * 3 + 1];
    if (x >= -0.06 && x <= 0.08 && y >= 1.35 && y <= 1.66) {
      looseIndices.push(i);
    }
  }
}

// 2. Repurpose 180 of those loose slots to complete the right-side leaf (exact size & shape of left leaf)
// and zero-size any remaining loose middle-gap particles so nothing floats in the gap.
const stemX = -0.141;
const baseX = stemX + 0.008;
const baseY = 1.298;
const tipX = stemX + 0.068;
const tipY = 1.326;

const REST_DX = -0.28, REST_DY = -0.26, REST_DZ = 0.03808177;
const INIT_DX = -0.29304928, INIT_DY = 0.06658370, INIT_DZ = 0.06198616;

let seed = 1432027;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

const ADD_COUNT = Math.min(180, looseIndices.length);
for (let k = 0; k < looseIndices.length; k++) {
  const idx = looseIndices[k];
  if (k < ADD_COUNT) {
    const u = rand();
    const v = rand() * 2 - 1;
    const width = Math.sin(u * Math.PI) * 0.019;
    const tx = baseX + (tipX - baseX) * u + v * width * 0.25;
    const ty = baseY + (tipY - baseY) * u + v * width;
    const tz = (rand() - 0.5) * 0.015;

    const b = idx * 3;
    posTouch[b] = tx; posTouch[b + 1] = ty; posTouch[b + 2] = tz;
    posRest[b] = tx + REST_DX; posRest[b + 1] = ty + REST_DY; posRest[b + 2] = tz + REST_DZ;
    posInitial[b] = tx + INIT_DX; posInitial[b + 1] = ty + INIT_DY; posInitial[b + 2] = tz + INIT_DZ;

    partTypes[idx] = 1.0;
    revealOrders[idx] = 0.20 + u * 0.40;
    sizes[idx] = 0.85 + rand() * 0.35;
    colorTs[idx] = 0.30 + (1 - Math.abs(v)) * 0.50;
  } else {
    sizes[idx] = 0;
  }
}

fs.writeFileSync(BIN_PATH, Buffer.from(ab));
console.log('Applied approved leaf & middle-cleanup fix:', {
  looseCleaned: looseIndices.length,
  rightLeafAdded: ADD_COUNT,
});
