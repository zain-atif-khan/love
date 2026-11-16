import fs from 'fs';
import jpeg from 'jpeg-js';

const MASTER_IMG_PATH = 'C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/.user_uploaded/media_1794856355814_a6e7ea1a.jpg';
const OUTPUT_BIN_PATH = 'C:/Users/SIRI/OneDrive/Documents/flower/public/love_story.bin';
const DIST_BIN_PATH = 'C:/Users/SIRI/OneDrive/Documents/flower/dist/love_story.bin';

console.log('Building Masterpiece Dataset v4 from:', MASTER_IMG_PATH);
const jpegData = fs.readFileSync(MASTER_IMG_PATH);
const raw = jpeg.decode(jpegData, { useTArray: true });
const w = raw.width;  // 1024
const h = raw.height; // 682
const d = raw.data;

const scale = 260.0;
const originX = 512.0;
const originY = 633.0; // Floor stardust level

function toWorld(px, py, pz) {
  return [
    (px - originX) / scale,
    (originY - py) / scale,
    pz
  ];
}

let seed = 44556677;
function rand() {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
}

const particles = [];

// Scene 7 Offering vector for man's arm, hand & rose:
const OFFER_DX = 0.28;
const OFFER_DY = 0.24;
const OFFER_DZ = -0.04;

let countPetals = 0;
let countStemLeaves = 0;
let countManHand = 0;
let countManArm = 0;
let countManBody = 0;
let countWomanArmHand = 0;
let countWomanBodyGown = 0;

for (let y = 0; y < h; y++) {
  for (let x = 0; x < w; x++) {
    const idx = (y * w + x) * 4;
    const r = d[idx], g = d[idx+1], b = d[idx+2];
    const bri = (r + g + b) / 3;

    if (bri < 8) continue; // Pure black background

    // 1. Botanical Calyx, Stem & Leaves (GREEN):
    const isLeftLeaf = (x >= 458 && x <= 484 && y >= 254 && y <= 276 && bri > 12);
    const isRightLeaf = (x >= 496 && x <= 518 && y >= 254 && y <= 278 && bri > 12);
    const isCalyx = (x >= 480 && x <= 500 && y >= 258 && y <= 266 && bri > 12);
    const isStemAbove = (x >= 488 && x <= 493 && y >= 264 && y <= 288 && bri > 12);
    const isStemBelow = (x >= 473 && x <= 477 && y >= 328 && y <= 340 && bri > 12);
    const isStemLeaf = isLeftLeaf || isRightLeaf || isCalyx || isStemAbove || isStemBelow;

    // 2. Rose Petals (RED):
    // Strict separation: x <= 508, y in [212..258]
    const isPetal = (!isStemLeaf && x >= 455 && x <= 508 && y >= 212 && y <= 258 && r > 16 && r > g * 1.12 && r > b * 1.12);

    // 3. Man's Rose-Gripping Hand:
    const isManHand = (!isStemBelow && x >= 440 && x <= 498 && y >= 286 && y <= 330);

    // 4. Woman's Hand & Fingers:
    // Strict separation: x >= 514, clean visible gap to rose petals at x <= 508
    const isWomanArmHand = (x >= 514 && x <= 610 && y >= 210 && y <= 260);

    // 5. Man's Offering Arm:
    const isManArm = (!isManHand && !isStemLeaf && x >= 325 && x <= 450 && y >= 260 && y <= 360 && (y - 0.55 * x > 30 || x > 380));

    // 6. Man Body, Head & Kneeling Legs:
    const isManBody = (!isPetal && !isStemLeaf && !isManHand && !isManArm && x < 500);

    // 7. Woman Body, Head, Bodice & Full Gown to Floor:
    const isWomanBody = (!isWomanArmHand && x >= 500);

    let partType = 3.0;
    if (isPetal) { partType = 0.0; countPetals++; }
    else if (isStemLeaf) { partType = 1.0; countStemLeaves++; }
    else if (isManHand) { partType = 2.0; countManHand++; }
    else if (isWomanArmHand) { partType = 4.5; countWomanArmHand++; }
    else if (isManArm) { partType = 3.5; countManArm++; }
    else if (isManBody) { partType = 3.0; countManBody++; }
    else { partType = 4.0; countWomanBodyGown++; }

    // 3D sculpted depth (organic relief, zero jitter noise)
    let pz = 0.0;
    if (isPetal) {
      const dx = x - 485.0;
      const dy = y - 238.0;
      const distR = Math.hypot(dx, dy);
      pz = 0.024 + Math.sqrt(Math.max(0, 1.0 - (distR / 32.0) * (distR / 32.0))) * 0.030;
    } else if (isStemLeaf) {
      pz = 0.018;
    } else if (isManHand) {
      pz = 0.026 + 0.008 * Math.cos(Math.min(Math.PI * 0.5, Math.abs(x - 482.0) / 16.0));
    } else if (isWomanArmHand) {
      pz = 0.024;
    } else if (isManArm) {
      pz = 0.020;
    } else if (isWomanBody) {
      const skirtT = Math.max(0.0, (y - 300.0) / 330.0);
      pz = Math.sin((x - 650.0) * 0.06) * 0.035 * skirtT;
    }

    // Sub-sampling: bright pixels get 2 sub-particles with sub-pixel micro-jitter (dissolves the grid!)
    let samples = 1;
    if (bri > 80) samples = 2;
    if (bri > 160) samples = 3;

    for (let s = 0; s < samples; s++) {
      // Sub-pixel micro-jitter (+-0.28 px) eliminates screen door grid while preserving razor sharp edges
      const jx = (s === 0) ? 0 : (rand() - 0.5) * 0.56;
      const jy = (s === 0) ? 0 : (rand() - 0.5) * 0.56;
      const px = x + jx;
      const py = y + jy;

      const touch = toWorld(px, py, pz);

      // Initial Rest pose (Scene 6) before offering/reaching
      let rest = touch;
      if (partType <= 2.5) {
        rest = [touch[0] - OFFER_DX, touch[1] - OFFER_DY, touch[2] - OFFER_DZ];
      } else if (partType === 3.5) {
        const armT = Math.min(1.0, Math.max(0.0, (px - 325.0) / 125.0));
        rest = [touch[0] - OFFER_DX * armT, touch[1] - OFFER_DY * armT, touch[2] - OFFER_DZ * armT];
      } else if (partType === 4.5) {
        const armT = Math.min(1.0, Math.max(0.0, (600.0 - px) / 85.0));
        rest = [touch[0] + 0.060 * armT, touch[1] + 0.006 * armT, touch[2]];
      }

      // Materialization reveal order
      let revealOrder = 0.0;
      if (partType === 0.0) {
        const distR = Math.hypot(px - 485.0, py - 238.0);
        revealOrder = 0.02 + 0.12 * (distR / 32.0);
      } else if (partType === 1.0) {
        revealOrder = 0.13 + 0.03 * ((py - 254.0) / 85.0);
      } else if (partType === 2.0) {
        revealOrder = 0.20 + 0.11 * ((py - 285.0) / 45.0);
      } else if (partType === 3.5) {
        revealOrder = 0.28 + 0.10 * ((px - 325.0) / 125.0);
      } else if (partType === 3.0) {
        const yNorm = Math.max(0.0, Math.min(1.0, (py - 135.0) / 498.0));
        revealOrder = 0.34 + 0.20 * yNorm;
      } else if (partType === 4.5) {
        revealOrder = 0.60 + 0.12 * ((600.0 - px) / 85.0);
      } else {
        const yNorm = Math.max(0.0, Math.min(1.0, (py - 50.0) / 583.0));
        revealOrder = 0.59 + 0.27 * yNorm;
      }

      let size = 1.35;
      if (bri > 120) size = 1.75;
      if (bri > 180) size = 2.25;

      const colorT = Math.min(1.0, Math.max(0.0, (bri - 8) / 200.0));

      particles.push({
        rest, touch,
        partType,
        revealOrder,
        size,
        colorT,
        random: rand()
      });
    }
  }
}

// Ambient cosmic stardust
for (let i = 0; i < 2500; i++) {
  const px = rand() * w;
  const py = rand() * h;
  const pz = (rand() - 0.5) * 0.80;
  const touch = toWorld(px, py, pz);
  particles.push({
    rest: touch,
    touch,
    partType: 5.0,
    revealOrder: rand() * 0.30,
    size: 0.90 + 0.40 * rand(),
    colorT: rand(),
    random: rand()
  });
}

const totalCount = particles.length;
console.log(`\nTOTAL PARTICLES GENERATED: ${totalCount}`);

// Write Binary Dataset
const bufferSize = 8 + totalCount * (3 + 3 + 3 + 1 + 1 + 1 + 1 + 1) * 4;
const buffer = Buffer.alloc(bufferSize);

buffer.write('LOVE', 0, 4, 'ascii');
buffer.writeUInt32LE(totalCount, 4);

let offset = 8;

for (let i = 0; i < totalCount; i++) {
  const p = particles[i];
  const angle = p.random * Math.PI * 2.0;
  const rad = 2.2 + rand() * 2.8;
  const initX = p.rest[0] + Math.cos(angle) * rad;
  const initY = p.rest[1] + Math.sin(angle) * rad + 0.4;
  const initZ = p.rest[2] + (rand() - 0.5) * 1.8;

  buffer.writeFloatLE(initX, offset);
  buffer.writeFloatLE(initY, offset + 4);
  buffer.writeFloatLE(initZ, offset + 8);
  offset += 12;
}

for (let i = 0; i < totalCount; i++) {
  buffer.writeFloatLE(particles[i].rest[0], offset);
  buffer.writeFloatLE(particles[i].rest[1], offset + 4);
  buffer.writeFloatLE(particles[i].rest[2], offset + 8);
  offset += 12;
}

for (let i = 0; i < totalCount; i++) {
  buffer.writeFloatLE(particles[i].touch[0], offset);
  buffer.writeFloatLE(particles[i].touch[1], offset + 4);
  buffer.writeFloatLE(particles[i].touch[2], offset + 8);
  offset += 12;
}

for (let i = 0; i < totalCount; i++) {
  buffer.writeFloatLE(particles[i].partType, offset);
  offset += 4;
}

for (let i = 0; i < totalCount; i++) {
  buffer.writeFloatLE(particles[i].revealOrder, offset);
  offset += 4;
}

for (let i = 0; i < totalCount; i++) {
  buffer.writeFloatLE(particles[i].size, offset);
  offset += 4;
}

for (let i = 0; i < totalCount; i++) {
  buffer.writeFloatLE(particles[i].colorT, offset);
  offset += 4;
}

for (let i = 0; i < totalCount; i++) {
  buffer.writeFloatLE(particles[i].random, offset);
  offset += 4;
}

fs.writeFileSync(OUTPUT_BIN_PATH, buffer);
fs.writeFileSync(DIST_BIN_PATH, buffer);
console.log(`SUCCESS: Wrote ${totalCount} particles to ${OUTPUT_BIN_PATH} and ${DIST_BIN_PATH}!`);
