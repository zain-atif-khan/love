import fs from 'fs';
import jpeg from 'jpeg-js';

const MASTER_IMG_PATH = 'C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/.user_uploaded/media_1794856355814_a6e7ea1a.jpg';
const OUTPUT_BIN_PATH = 'C:/Users/SIRI/OneDrive/Documents/flower/public/love_story.bin';
const DIST_BIN_PATH = 'C:/Users/SIRI/OneDrive/Documents/flower/dist/love_story.bin';

console.log('Loading Master Reference Image:', MASTER_IMG_PATH);
const jpegData = fs.readFileSync(MASTER_IMG_PATH);
const raw = jpeg.decode(jpegData, { useTArray: true });
const w = raw.width;  // 1024
const h = raw.height; // 682
const d = raw.data;

console.log(`Image decoded: ${w} x ${h}`);

// Calibration Constants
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

let seed = 987654321;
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

    let partType = 3.0;
    let isPetal = false;
    let isStemLeaf = false;
    let isManHand = false;
    let isManArm = false;
    let isWomanArmHand = false;
    let isWomanBody = false;

    // A. ROSE PETALS: x in [455..508], y in [215..262]
    // Complete bloom including shadows and edges (R > 16, R > G*1.12, R > B*1.12)
    // STRICT RULE: X <= 508. Zero red particles in woman hand (X >= 514) or gap!
    if (x >= 455 && x <= 508 && y >= 215 && y <= 262 && (r > 16 && r > g * 1.12 && r > b * 1.12)) {
      isPetal = true;
      partType = 0.0;
      countPetals++;
    }
    // B. ROSE STEM, CALYX & LEAVES:
    else if (
      (x >= 480 && x <= 502 && y >= 258 && y <= 268) || // Calyx
      (x >= 487 && x <= 494 && y >= 263 && y <= 286) || // Stem above hand
      (x >= 458 && x <= 487 && y >= 254 && y <= 278 && bri > 12) || // Left leaf
      (x >= 494 && x <= 518 && y >= 254 && y <= 280 && bri > 12) || // Right leaf
      (x >= 473 && x <= 478 && y >= 324 && y <= 342 && bri > 12)    // Lower stem tip
    ) {
      isStemLeaf = true;
      partType = 1.0;
      countStemLeaves++;
    }
    // C. MAN ROSE-GRIPPING HAND: x in [440..498], y in [285..330]
    else if (x >= 440 && x <= 498 && y >= 285 && y <= 330) {
      isManHand = true;
      partType = 2.0;
      countManHand++;
    }
    // D. WOMAN REACHING ARM & 5-FINGER HAND: x in [514..610], y in [210..260]
    // STRICT RULE: X >= 514. Separated from rose by 7px black gap!
    else if (x >= 514 && x <= 610 && y >= 210 && y <= 260) {
      isWomanArmHand = true;
      partType = 4.5;
      countWomanArmHand++;
    }
    // E. MAN OFFERING ARM: x in [325..450], y in [260..360]
    else if (x >= 325 && x <= 450 && y >= 260 && y <= 360 && (y - 0.55 * x > 30 || x > 380)) {
      isManArm = true;
      partType = 3.5;
      countManArm++;
    }
    // F. MAN BODY, HEAD & KNEELING LEGS: x < 500
    else if (x < 500) {
      partType = 3.0;
      countManBody++;
    }
    // G. WOMAN BODY, HEAD, BODICE & FULL GOWN TO FLOOR: x >= 500
    else {
      isWomanBody = true;
      partType = 4.0;
      countWomanBodyGown++;
    }

    // Precise sculpted 3D relief depth (ZERO random scatter noise!)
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

    // World coordinate at Before-Touch pose
    const touch = toWorld(x, y, pz);

    // Initial Rest pose (Scene 6) before offering/reaching
    let rest = touch;
    if (partType <= 2.5) {
      // Rose and gripping hand held closer to chest before Scene 7
      rest = [touch[0] - OFFER_DX, touch[1] - OFFER_DY, touch[2] - OFFER_DZ];
    } else if (partType === 3.5) {
      const armT = Math.min(1.0, Math.max(0.0, (x - 330.0) / 120.0));
      rest = [touch[0] - OFFER_DX * armT, touch[1] - OFFER_DY * armT, touch[2] - OFFER_DZ * armT];
    } else if (partType === 4.5) {
      const armT = Math.min(1.0, Math.max(0.0, (600.0 - x) / 85.0));
      rest = [touch[0] + 0.060 * armT, touch[1] + 0.006 * armT, touch[2]];
    }

    // Materialization reveal order
    let revealOrder = 0.0;
    if (partType === 0.0) {
      // Scene 2: Rose bloom materializes first (0.02 to 0.15)
      const distR = Math.hypot(x - 485.0, y - 238.0);
      revealOrder = 0.02 + 0.12 * (distR / 32.0);
    } else if (partType === 1.0) {
      // Scene 2: Stem and leaves materialize with rose (0.13 to 0.17)
      revealOrder = 0.13 + 0.03 * ((y - 254.0) / 85.0);
    } else if (partType === 2.0) {
      // Scene 3: Man hand wraps around stem (0.20 to 0.31)
      revealOrder = 0.20 + 0.11 * ((y - 285.0) / 45.0);
    } else if (partType === 3.5) {
      // Scene 3/4: Man arm (0.28 to 0.38)
      revealOrder = 0.28 + 0.10 * ((x - 325.0) / 125.0);
    } else if (partType === 3.0) {
      // Scene 4: Man body materializes from head down to floor (0.34 to 0.54)
      const yNorm = Math.max(0.0, Math.min(1.0, (y - 135.0) / 498.0));
      revealOrder = 0.34 + 0.20 * yNorm;
    } else if (partType === 4.5) {
      // Scene 5: Woman reaching arm (0.60 to 0.72)
      revealOrder = 0.60 + 0.12 * ((600.0 - x) / 85.0);
    } else {
      // Scene 5: Woman body & full flowing gown materializes from hair to floor hem! (0.59 to 0.86)
      const yNorm = Math.max(0.0, Math.min(1.0, (y - 50.0) / 583.0));
      revealOrder = 0.59 + 0.27 * yNorm;
    }

    // Point size calibrated by brightness
    let size = 1.35;
    if (bri > 150) size = 1.80;
    if (bri > 210) size = 2.40;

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

console.log(`Master artwork sampling complete: ${particles.length} particles.`);
console.log(`- Rose Petals: ${countPetals}`);
console.log(`- Stem/Leaves: ${countStemLeaves}`);
console.log(`- Man Hand: ${countManHand}`);
console.log(`- Man Arm: ${countManArm}`);
console.log(`- Man Body: ${countManBody}`);
console.log(`- Woman Arm/Hand: ${countWomanArmHand}`);
console.log(`- Woman Body/Gown: ${countWomanBodyGown}`);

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

// 1. posInitial (cosmic swirling scatter)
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

// 2. posRest
for (let i = 0; i < totalCount; i++) {
  const p = particles[i];
  buffer.writeFloatLE(p.rest[0], offset);
  buffer.writeFloatLE(p.rest[1], offset + 4);
  buffer.writeFloatLE(p.rest[2], offset + 8);
  offset += 12;
}

// 3. posTouch
for (let i = 0; i < totalCount; i++) {
  const p = particles[i];
  buffer.writeFloatLE(p.touch[0], offset);
  buffer.writeFloatLE(p.touch[1], offset + 4);
  buffer.writeFloatLE(p.touch[2], offset + 8);
  offset += 12;
}

// 4. partTypes
for (let i = 0; i < totalCount; i++) {
  buffer.writeFloatLE(particles[i].partType, offset);
  offset += 4;
}

// 5. revealOrders
for (let i = 0; i < totalCount; i++) {
  buffer.writeFloatLE(particles[i].revealOrder, offset);
  offset += 4;
}

// 6. sizes
for (let i = 0; i < totalCount; i++) {
  buffer.writeFloatLE(particles[i].size, offset);
  offset += 4;
}

// 7. colorTs
for (let i = 0; i < totalCount; i++) {
  buffer.writeFloatLE(particles[i].colorT, offset);
  offset += 4;
}

// 8. randomSeeds
for (let i = 0; i < totalCount; i++) {
  buffer.writeFloatLE(particles[i].random, offset);
  offset += 4;
}

fs.writeFileSync(OUTPUT_BIN_PATH, buffer);
fs.writeFileSync(DIST_BIN_PATH, buffer);
console.log(`SUCCESS: Wrote ${totalCount} particles to ${OUTPUT_BIN_PATH} and ${DIST_BIN_PATH}!`);
