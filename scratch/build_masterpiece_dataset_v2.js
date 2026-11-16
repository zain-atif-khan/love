import fs from 'fs';
import jpeg from 'jpeg-js';

const MASTER_IMG_PATH = 'C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/.user_uploaded/media_1794856355814_a6e7ea1a.jpg';
const OUTPUT_BIN_PATH = 'C:/Users/SIRI/OneDrive/Documents/flower/public/love_story.bin';

console.log('Loading Master Reference Image:', MASTER_IMG_PATH);
const jpegData = fs.readFileSync(MASTER_IMG_PATH);
const raw = jpeg.decode(jpegData, { useTArray: true });
const w = raw.width;  // 1024
const h = raw.height; // 682
const d = raw.data;

console.log(`Image decoded: ${w} x ${h}`);

// Master Calibration Constants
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

let seed = 123456789;
function rand() {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
}

const particles = [];

// Scene 7 Offering vector for man's arm, hand & rose:
const OFFER_DX = 0.28;
const OFFER_DY = 0.24;
const OFFER_DZ = -0.04;

// =========================================================================
// 1. BASE PIXEL SAMPLING FROM MASTER REFERENCE IMAGE
// Every visible pixel of the master artwork gets an exact particle!
// =========================================================================
console.log('1. Sampling all non-black pixels from master artwork with 100% precision...');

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

    // Determine exact part classification
    let partType = 3.0; // default man body
    let isPetal = false;
    let isStemLeaf = false;
    let isManHand = false;
    let isManArm = false;
    let isWomanArmHand = false;
    let isWomanBody = false;

    // A. ROSE PETALS: x in [455..508], y in [215..262]
    // STRICT RULE: X <= 508. Zero red particles in woman hand (X >= 515) or gap!
    if (x >= 455 && x <= 508 && y >= 215 && y <= 262 && (r > 40 && r > g * 1.25 && r > b * 1.25)) {
      isPetal = true;
      partType = 0.0;
    }
    // B. ROSE STEM, CALYX & LEAVES:
    else if (
      (x >= 480 && x <= 502 && y >= 260 && y <= 268) || // Calyx
      (x >= 487 && x <= 494 && y >= 263 && y <= 286) || // Stem above hand
      (x >= 458 && x <= 487 && y >= 254 && y <= 278 && bri > 15) || // Left leaf
      (x >= 494 && x <= 520 && y >= 254 && y <= 280 && bri > 15) || // Right leaf
      (x >= 473 && x <= 478 && y >= 324 && y <= 342 && bri > 15)    // Lower stem tip
    ) {
      isStemLeaf = true;
      partType = 1.0;
    }
    // C. MAN ROSE-GRIPPING HAND: x in [440..498], y in [285..330]
    else if (x >= 440 && x <= 498 && y >= 285 && y <= 330) {
      isManHand = true;
      partType = 2.0;
    }
    // D. WOMAN REACHING ARM & 5-FINGER HAND: x in [515..610], y in [210..260]
    // STRICT RULE: X >= 515. 100% separate from rose!
    else if (x >= 515 && x <= 610 && y >= 210 && y <= 260) {
      isWomanArmHand = true;
      partType = 4.5;
    }
    // E. MAN OFFERING ARM: x in [325..450], y in [260..360]
    else if (x >= 325 && x <= 450 && y >= 260 && y <= 360 && (y - 0.55 * x > 30 || x > 380)) {
      isManArm = true;
      partType = 3.5;
    }
    // F. MAN BODY, HEAD & KNEELING LEGS: x < 500
    else if (x < 500) {
      partType = 3.0;
    }
    // G. WOMAN BODY, HEAD, BODICE & FULL GOWN TO FLOOR: x >= 500
    else {
      isWomanBody = true;
      partType = 4.0;
    }

    // Calculate 3D depth Z for realism
    let pz = 0.0;
    if (isPetal) {
      const dx = x - 485.0;
      const dy = y - 238.0;
      const distR = Math.hypot(dx, dy);
      pz = 0.022 + Math.sqrt(Math.max(0, 1.0 - (distR / 32.0) * (distR / 32.0))) * 0.035 + (rand() - 0.5) * 0.005;
      countPetals++;
    } else if (isStemLeaf) {
      pz = 0.018 + (rand() - 0.5) * 0.008;
      countStemLeaves++;
    } else if (isManHand) {
      pz = 0.026 + 0.008 * Math.cos(Math.min(Math.PI * 0.5, Math.abs(x - 482.0) / 16.0)) + (rand() - 0.5) * 0.006;
      countManHand++;
    } else if (isWomanArmHand) {
      pz = 0.024 + (rand() - 0.5) * 0.008;
      countWomanArmHand++;
    } else if (isManArm) {
      pz = 0.020 + (rand() - 0.5) * 0.030;
      countManArm++;
    } else if (isWomanBody) {
      // 3D bell flare for gown: spreads wider towards floor
      const skirtT = Math.max(0.0, (y - 300.0) / 330.0);
      const foldDepth = Math.sin((x - 650.0) * 0.06) * 0.035 * skirtT;
      pz = foldDepth + (rand() - 0.5) * (0.05 + 0.12 * skirtT);
      countWomanBodyGown++;
    } else {
      pz = (rand() - 0.5) * 0.10;
      countManBody++;
    }

    // Coordinate in Before-Touch pose
    const touch = toWorld(x, y, pz);

    // Initial Rest pose (Scene 6) before offering/reaching
    let rest = touch;
    if (partType <= 2.5) {
      // Rose and gripping hand are held closer to chest before Scene 7
      rest = [touch[0] - OFFER_DX, touch[1] - OFFER_DY, touch[2] - OFFER_DZ];
    } else if (partType === 3.5) {
      // Man arm extends from shoulder
      const armT = Math.min(1.0, Math.max(0.0, (x - 330.0) / 120.0));
      rest = [touch[0] - OFFER_DX * armT, touch[1] - OFFER_DY * armT, touch[2] - OFFER_DZ * armT];
    } else if (partType === 4.5) {
      // Woman arm extends from shoulder in Scene 8
      const armT = Math.min(1.0, Math.max(0.0, (600.0 - x) / 85.0));
      rest = [touch[0] + 0.060 * armT, touch[1] + 0.006 * armT, touch[2]];
    }

    // Materialization reveal order
    let revealOrder = 0.0;
    if (partType === 0.0) {
      // Scene 2: Rose bloom materializes first
      const distR = Math.hypot(x - 485.0, y - 238.0);
      revealOrder = 0.02 + 0.14 * (distR / 32.0);
    } else if (partType === 1.0) {
      // Scene 2: Stem and leaves materialize with rose
      revealOrder = 0.14 + 0.03 * rand();
    } else if (partType === 2.0) {
      // Scene 3: Man hand wraps around stem
      revealOrder = 0.20 + 0.11 * ((y - 285.0) / 45.0);
    } else if (partType === 3.5) {
      // Scene 3/4: Man arm
      revealOrder = 0.28 + 0.10 * rand();
    } else if (partType === 3.0) {
      // Scene 4: Man body materializes from head down to kneeling knee/foot
      // y from 135 to 633
      const yNorm = Math.max(0.0, Math.min(1.0, (y - 135.0) / 498.0));
      revealOrder = 0.34 + 0.20 * yNorm; // 0.34 to 0.54 (fully complete at reveal = 0.59)
    } else if (partType === 4.5) {
      // Scene 5: Woman reaching arm
      revealOrder = 0.60 + 0.12 * ((600.0 - x) / 85.0);
    } else {
      // Scene 5: Woman body & full flowing gown materializes from hair to floor hem!
      // y from 50 to 633
      const yNorm = Math.max(0.0, Math.min(1.0, (y - 50.0) / 583.0));
      revealOrder = 0.59 + 0.28 * yNorm; // 0.59 to 0.87 (fully complete at reveal = 1.0)
    }

    // Size and brightness attributes
    // Bright stars / highlights get larger size
    let size = 1.25;
    if (bri > 160) size = 1.70;
    if (bri > 220) size = 2.10;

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

console.log(`Base sampling complete: ${particles.length} particles.`);
console.log(`- Petals: ${countPetals}`);
console.log(`- Stem/Leaves: ${countStemLeaves}`);
console.log(`- Man Hand: ${countManHand}`);
console.log(`- Man Arm: ${countManArm}`);
console.log(`- Man Body: ${countManBody}`);
console.log(`- Woman Arm/Hand: ${countWomanArmHand}`);
console.log(`- Woman Body/Gown: ${countWomanBodyGown}`);

// =========================================================================
// 2. REINFORCEMENT: DENSE 3D ROSE BUD & VELVET PETALS (PURE RED ONLY)
// Ensures the flower is luscious, thick, and has ZERO holes or cuts!
// =========================================================================
console.log('2. Adding dense 3D rose bud core and petal spirals...');
const cxRose = 485.0;
const cyRose = 238.0;

for (let i = 0; i < 2400; i++) {
  const angle = rand() * Math.PI * 2.0;
  const r = Math.sqrt(rand()) * 26.0;
  const px = cxRose + Math.cos(angle) * r;
  const py = cyRose + Math.sin(angle) * r;

  if (px > 508.0) continue; // Strict separation boundary!

  const pz = 0.024 + 0.025 * Math.cos((r / 26.0) * Math.PI * 0.5) + (rand() - 0.5) * 0.008;
  const touch = toWorld(px, py, pz);
  const rest = [touch[0] - OFFER_DX, touch[1] - OFFER_DY, touch[2] - OFFER_DZ];

  particles.push({
    rest, touch,
    partType: 0.0, // PURE RED ROSE
    revealOrder: 0.02 + 0.12 * (r / 26.0),
    size: 1.30 + 0.35 * rand(),
    colorT: 0.50 + 0.50 * rand(),
    random: rand()
  });
}

// =========================================================================
// 3. REINFORCEMENT: GREEN STEM & BOTANICAL LEAF VEINS (PURE GREEN ONLY)
// =========================================================================
console.log('3. Reinforcing botanical stem and leaves...');
// Continuous stem line from flower calyx (y=263) down into man's hand (y=288)
for (let y = 263; y <= 288; y += 0.5) {
  for (let ox = -1.0; ox <= 1.0; ox += 0.6) {
    const px = 490.5 + ox;
    const touch = toWorld(px, y, 0.018 + (rand() - 0.5) * 0.004);
    const rest = [touch[0] - OFFER_DX, touch[1] - OFFER_DY, touch[2] - OFFER_DZ];
    particles.push({
      rest, touch,
      partType: 1.0, // PURE GREEN
      revealOrder: 0.14 + 0.02 * ((y - 263) / 25.0),
      size: 1.35 + 0.20 * rand(),
      colorT: 0.80 + 0.20 * rand(),
      random: rand()
    });
  }
}

// =========================================================================
// 4. REINFORCEMENT: MAN'S 4 FINGERS WRAPPING STEM
// =========================================================================
console.log('4. Reinforcing man gripping fingers...');
for (let f = 0; f < 4; f++) {
  const fy = 293.0 + f * 9.0;
  for (let fx = 472.0; fx <= 496.0; fx += 0.6) {
    const touch = toWorld(fx, fy + (rand() - 0.5) * 1.5, 0.028 + (rand() - 0.5) * 0.005);
    const rest = [touch[0] - OFFER_DX, touch[1] - OFFER_DY, touch[2] - OFFER_DZ];
    particles.push({
      rest, touch,
      partType: 2.0, // MAN HAND
      revealOrder: 0.22 + 0.08 * (f / 3.0),
      size: 1.35 + 0.25 * rand(),
      colorT: 0.70 + 0.30 * rand(),
      random: rand()
    });
  }
}

// =========================================================================
// 5. REINFORCEMENT: WOMAN'S 5 DISTINCT FINGERS (WITH VISIBLE GAP)
// Index finger reaches to X=526, Y=222 (clean 18px gap from petal at X=508!)
// =========================================================================
console.log('5. Reinforcing woman 5 delicate fingers...');
const fingers = [
  { startX: 550, startY: 226, endX: 526, endY: 222, count: 180, name: 'index' },
  { startX: 552, startY: 232, endX: 532, endY: 233, count: 150, name: 'middle' },
  { startX: 554, startY: 238, endX: 538, endY: 242, count: 130, name: 'ring' },
  { startX: 556, startY: 244, endX: 544, endY: 250, count: 110, name: 'pinky' },
  { startX: 552, startY: 234, endX: 540, endY: 242, count: 120, name: 'thumb' }
];

for (const fg of fingers) {
  for (let i = 0; i < fg.count; i++) {
    const t = i / fg.count;
    const px = fg.startX + (fg.endX - fg.startX) * t + (rand() - 0.5) * 0.8;
    const py = fg.startY + (fg.endY - fg.startY) * t + (rand() - 0.5) * 0.8;
    const pz = 0.024 + (rand() - 0.5) * 0.006;
    const touch = toWorld(px, py, pz);

    const armT = Math.min(1.0, Math.max(0.0, (600.0 - px) / 85.0));
    const rest = [touch[0] + 0.060 * armT, touch[1] + 0.006 * armT, touch[2]];

    particles.push({
      rest, touch,
      partType: 4.5, // WOMAN 5-FINGER HAND
      revealOrder: 0.62 + 0.10 * armT,
      size: 1.30 + 0.30 * rand(),
      colorT: 0.75 + 0.25 * (1.0 - t), // Bright fingertip highlights
      random: rand()
    });
  }
}

// =========================================================================
// 6. REINFORCEMENT: GOWN VERTICAL PLEATS & FLOOR STARDUST
// =========================================================================
console.log('6. Reinforcing gown vertical drapes and floor stardust...');
for (let fold = 0; fold < 14; fold++) {
  const foldStartX = 610.0 + fold * 8.0;
  const foldEndX = 540.0 + fold * 28.0;
  for (let y = 320; y <= 633; y += 1.5) {
    const t = (y - 320.0) / 313.0;
    const px = foldStartX + (foldEndX - foldStartX) * t + Math.sin(t * 6.28) * 4.0 + (rand() - 0.5) * 1.5;
    const skirtT = t;
    const pz = Math.sin(fold * 0.8) * 0.035 * skirtT + (rand() - 0.5) * 0.04;
    const touch = toWorld(px, y, pz);

    const yNorm = Math.max(0.0, Math.min(1.0, (y - 50.0) / 583.0));
    particles.push({
      rest: touch,
      touch,
      partType: 4.0, // WOMAN GOWN
      revealOrder: 0.59 + 0.28 * yNorm,
      size: 1.35 + 0.30 * rand(),
      colorT: 0.60 + 0.40 * rand(),
      random: rand()
    });
  }
}

// Floor stardust pool (Y in [625..645])
for (let i = 0; i < 4000; i++) {
  const px = 140.0 + rand() * 780.0;
  const py = 625.0 + rand() * 20.0;
  const pz = (rand() - 0.5) * 0.30;
  const touch = toWorld(px, py, pz);
  const isManSide = px < 500;
  particles.push({
    rest: touch,
    touch,
    partType: isManSide ? 3.0 : 4.0,
    revealOrder: isManSide ? 0.52 + 0.04 * rand() : 0.84 + 0.04 * rand(),
    size: 1.10 + 0.45 * rand(),
    colorT: 0.40 + 0.50 * rand(),
    random: rand()
  });
}

// =========================================================================
// 7. AMBIENT COSMIC STARDUST
// =========================================================================
console.log('7. Adding ambient cosmic stardust...');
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
console.log(`SUCCESS: Wrote ${totalCount} particles to ${OUTPUT_BIN_PATH} (${(buffer.length / 1024 / 1024).toFixed(2)} MB)!`);
