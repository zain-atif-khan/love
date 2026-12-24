import fs from 'fs';
import path from 'path';

const BIN_PATH = path.resolve('public/love_story.bin');
const BACKUP_PATH = path.resolve('scratch/love_story.backup.bin');

if (!fs.existsSync(BACKUP_PATH)) {
  fs.copyFileSync(BIN_PATH, BACKUP_PATH);
  console.log('Backed up original love_story.bin to', BACKUP_PATH);
}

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

// Collect indices of the 2,610 rose particles (partType <= 1.5; preserve partType == 2 man's hand untouched!)
const roseIndices = [];
for (let i = 0; i < count; i++) {
  if (partTypes[i] <= 1.5) roseIndices.push(i);
}
console.log('Found rose slots to replace:', roseIndices.length);

function mulberry32(seed) {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20261224);

// Exact reference rose orientation & bounds in posTouch space:
// Flower head center: (-0.086, 1.490, 0.0), tilted slightly toward woman (tiltZ = -0.34 rad)
// Stem extends down from (-0.118, 1.395, 0.0) to (-0.205, 1.185, 0.0)
const HEAD_CX = -0.086;
const HEAD_CY = 1.490;
const HEAD_CZ = 0.0;
const TILT_Z = -0.34;
const cosT = Math.cos(TILT_Z);
const sinT = Math.sin(TILT_Z);

function localToTouch(lx, ly, lz) {
  const rx = lx * cosT - ly * sinT;
  const ry = lx * sinT + ly * cosT;
  return [HEAD_CX + rx, HEAD_CY + ry, HEAD_CZ + lz];
}

const newRose = [];

// 1. COMPLETE RED FLOWER HEAD (partType = 0, 1,450 particles)
// Tightly curled inner spiral center + layered cupped middle petals + wide outer petals
const FLOWER_COUNT = 1450;
const TOTAL_PETALS = 26;
for (let i = 0; i < FLOWER_COUNT; i++) {
  const p = i % TOTAL_PETALS;
  const pn = p / (TOTAL_PETALS - 1);
  const theta = p * 2.3999632;

  const u = (rand() * 2 - 1);
  const v = Math.pow(rand(), 0.72); // denser toward upper petal rims
  const widthSpan = 0.85 + pn * 0.58;
  const a = theta + u * widthSpan * (0.45 + 0.55 * v);

  const rBase = 0.005 + pn * 0.028;
  const rTop = 0.022 + pn * 0.072;
  const cup = 0.008 + pn * 0.018;
  const curlOut = pn > 0.35 ? (0.005 + pn * 0.015) : -0.005;

  const r = rBase + (rTop - rBase) * Math.pow(v, 0.75) + Math.sin(v * Math.PI) * cup;
  const curl = Math.pow(Math.max(0, v - 0.65) / 0.35, 2.0) * curlOut * (1 - 0.15 * u * u);
  const rTot = r + curl;

  const height = 0.095 - pn * 0.018;
  const arch = 1.0 - 0.16 * u * u;
  const lx = Math.cos(a) * rTot;
  const lz = Math.sin(a) * rTot * 0.78;
  const ly = -0.042 + v * arch * height - curl * 0.2;

  const [tx, ty, tz] = localToTouch(lx, ly, lz);
  newRose.push({
    tx, ty, tz,
    partType: 0,
    reveal: 0.15 + pn * 0.75,
    size: 0.92 + rand() * 0.45,
    colorT: 0.15 + v * 0.72,
  });
}

// 2. GREEN SEPALS BENEATH FLOWER HEAD + GREEN STEM (partType = 1, 600 particles)
const SEPAL_COUNT = 180;
for (let i = 0; i < SEPAL_COUNT; i++) {
  const sIdx = i % 5;
  const baseAng = (sIdx / 5) * Math.PI * 2 + 0.3;
  const f = rand();
  const spread = 0.014 + f * 0.042;
  const droop = -0.048 - f * f * 0.026;
  const lx = Math.cos(baseAng) * spread + (rand() - 0.5) * 0.006;
  const lz = Math.sin(baseAng) * spread * 0.75 + (rand() - 0.5) * 0.006;
  const ly = droop + (rand() - 0.5) * 0.004;
  const [tx, ty, tz] = localToTouch(lx, ly, lz);
  newRose.push({
    tx, ty, tz,
    partType: 1,
    reveal: 0.10 + f * 0.25,
    size: 0.85 + rand() * 0.35,
    colorT: 0.30 + f * 0.45,
  });
}

const STEM_COUNT = 420;
for (let i = 0; i < STEM_COUNT; i++) {
  const f = i / (STEM_COUNT - 1);
  // Stem from beneath flower (-0.048) down into man's grip (-0.358)
  const ly = -0.048 - f * 0.310;
  const curveX = Math.sin(f * Math.PI) * 0.008;
  const ang = rand() * Math.PI * 2;
  const rad = 0.0055 * Math.sqrt(rand());
  const lx = curveX + Math.cos(ang) * rad;
  const lz = Math.sin(ang) * rad;
  const [tx, ty, tz] = localToTouch(lx, ly, lz);
  newRose.push({
    tx, ty, tz,
    partType: 1,
    reveal: 0.02 + f * 0.35,
    size: 0.90 + rand() * 0.35,
    colorT: 0.25 + (Math.cos(ang) * 0.5 + 0.5) * 0.55,
  });
}

// 3. COMPLETE LEFT AND RIGHT GREEN LEAVES (partType = 2, 663 particles)
const LEAF_COUNT = roseIndices.length - newRose.length;
const LEFT_COUNT = Math.floor(LEAF_COUNT / 2);
for (let i = 0; i < LEAF_COUNT; i++) {
  const isLeft = i < LEFT_COUNT;
  const u = Math.pow(rand(), 0.78); // along leaf length [0..1]
  const v = rand() * 2 - 1;         // across leaf width [-1..1]
  const widthProfile = Math.sin(u * Math.PI) * Math.pow(1 - u * 0.32, 0.7) * 0.036;
  const leafLen = 0.088;

  // Attach left leaf slightly higher than right leaf on stem, just like reference
  const attachY = isLeft ? -0.135 : -0.148;
  const dirX = isLeft ? -1 : 1;
  const dirAngle = isLeft ? 0.32 : 0.26;
  const lx = dirX * (0.006 + u * leafLen * Math.cos(dirAngle)) + v * widthProfile * 0.28;
  const ly = attachY + u * leafLen * Math.sin(dirAngle) + v * widthProfile;
  const lz = (1 - Math.abs(v)) * 0.008 + (rand() - 0.5) * 0.004;

  const [tx, ty, tz] = localToTouch(lx, ly, lz);
  newRose.push({
    tx, ty, tz,
    partType: 1,
    reveal: 0.22 + u * 0.45,
    size: 0.85 + rand() * 0.38,
    colorT: 0.22 + (1 - Math.abs(v)) * 0.55,
  });
}

// Write new rose particles into the exact existing rose slots, preserving restDelta & initDelta
const REST_DX = -0.28;
const REST_DY = -0.26;
const REST_DZ = 0.03808177;
const INIT_DX = -0.29304928;
const INIT_DY = 0.06658370;
const INIT_DZ = 0.06198616;

for (let k = 0; k < roseIndices.length; k++) {
  const idx = roseIndices[k];
  const p = newRose[k];
  const b = idx * 3;

  posTouch[b] = p.tx;
  posTouch[b + 1] = p.ty;
  posTouch[b + 2] = p.tz;

  posRest[b] = p.tx + REST_DX;
  posRest[b + 1] = p.ty + REST_DY;
  posRest[b + 2] = p.tz + REST_DZ;

  posInitial[b] = p.tx + INIT_DX;
  posInitial[b + 1] = p.ty + INIT_DY;
  posInitial[b + 2] = p.tz + INIT_DZ;

  partTypes[idx] = p.partType;
  revealOrders[idx] = p.reveal;
  sizes[idx] = p.size;
  colorTs[idx] = p.colorT;
}

fs.writeFileSync(BIN_PATH, Buffer.from(ab));
console.log('Successfully updated proposal rose in public/love_story.bin:', {
  totalParticles: count,
  roseParticlesReplaced: roseIndices.length,
  flower: FLOWER_COUNT,
  sepalsAndStem: SEPAL_COUNT + STEM_COUNT,
  leaves: LEAF_COUNT,
});
