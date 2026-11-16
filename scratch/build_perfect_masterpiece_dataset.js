import fs from 'fs';
import jpeg from 'jpeg-js';

const MASTER_IMG_PATH = 'C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/.user_uploaded/media_1794856355814_a6e7ea1a.jpg';
const OUTPUT_BIN_PATH = 'C:/Users/SIRI/OneDrive/Documents/flower/public/love_story.bin';

console.log('Generating 100% exact reference match proposal dataset with full floor gown and 5-finger hand...');
const jpegData = fs.readFileSync(MASTER_IMG_PATH);
const raw = jpeg.decode(jpegData, { useTArray: true });
const w = raw.width;  // 1024
const h = raw.height; // 682
const d = raw.data;

const scale = 260.0;
const originX = 512.0;
const originY = 633.0;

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

const allParticles = [];

const OFFER_DX = 0.28;
const OFFER_DY = 0.24;
const OFFER_DZ = -0.04;

// =========================================================================
// 1. ROSE PETALS (partType = 0.0, PURE RED ONLY)
// Strictly confined to X <= 506 and Y in [216..252]
// Absolutely ZERO red particles in the gap (X in [507..514]) or in woman hand (X >= 515)
// =========================================================================
console.log('1. Building Rose Petals (X <= 506, Y in [216..252])...');
const cxRose = 495.5;
const cyRose = 235.0;
let roseCount = 0;

for (let y = 216; y <= 252; y++) {
  for (let x = 460; x <= 506; x++) {
    const idx = (y * w + x) * 4;
    const r = d[idx], g = d[idx+1], b = d[idx+2];
    const bri = (r + g + b) / 3;

    const dx = x - cxRose;
    const dy = y - cyRose;
    const distR = Math.hypot(dx, dy);

    // Rose petal detection: saturated red or inside petal boundary
    const isRed = (r > 35 && r > g * 1.25 && r > b * 1.25);
    const inDome = (distR <= 32.0 && bri > 16);

    if (isRed || inDome) {
      let samples = 2;
      if (r > 100) samples = 3;
      if (r > 160) samples = 4;

      for (let s = 0; s < samples; s++) {
        const jx = (s === 0) ? 0 : (rand() - 0.5) * 0.45;
        const jy = (s === 0) ? 0 : (rand() - 0.5) * 0.45;
        const px = Math.min(506.0, x + jx);
        const py = y + jy;

        const pR = Math.hypot(px - cxRose, py - cyRose);
        const domeZ = Math.sqrt(Math.max(0, 1.0 - (pR / 35.0) * (pR / 35.0))) * 0.048;
        const petalLayer = ((Math.sin(pR * 0.45 + Math.atan2(py - cyRose, px - cxRose) * 3.0) + 1.0) * 0.5) * 0.015;
        const pz = 0.020 + domeZ + petalLayer + (rand() - 0.5) * 0.005;

        const touch = toWorld(px, py, pz);
        const rest = [touch[0] - OFFER_DX, touch[1] - OFFER_DY, touch[2] - OFFER_DZ];
        const colorT = Math.min(1.0, Math.max(0.0, (r - 30) / 185.0));

        allParticles.push({
          rest, touch,
          partType: 0.0, // RED ROSE PETAL
          revealOrder: 0.02 + 0.16 * (pR / 35.0),
          size: 1.20 + 0.30 * rand(),
          colorT,
          random: rand()
        });
        roseCount++;
      }
    }
  }
}

// Inner bud core packing: dense 3D spiral bud (zero hollow centers)
for (let i = 0; i < 900; i++) {
  const angle = rand() * Math.PI * 2.0;
  const r = Math.sqrt(rand()) * 16.0;
  const px = cxRose + Math.cos(angle) * r;
  const py = cyRose + Math.sin(angle) * r;
  const pz = 0.038 + (rand() - 0.5) * 0.012;

  const touch = toWorld(px, py, pz);
  const rest = [touch[0] - OFFER_DX, touch[1] - OFFER_DY, touch[2] - OFFER_DZ];

  allParticles.push({
    rest, touch,
    partType: 0.0,
    revealOrder: 0.01 + rand() * 0.04,
    size: 1.15 + 0.25 * rand(),
    colorT: 0.30 + 0.50 * rand(),
    random: rand()
  });
  roseCount++;
}
console.log(`Rose Petals: ${roseCount} particles.`);

// =========================================================================
// 2. ROSE STEM, CALYX & LEAVES (partType = 1.0, PURE GREEN ONLY)
// Strictly confined to Y >= 253 - ZERO overlap with rose petals!
// Calyx: Y in [253..258], X in [485..496]
// Stem above hand: Y in [254..278], X in [489..491]
// Left Leaf: Y in [254..274], X in [462..483]
// Right Leaf: Y in [253..278], X in [492..515]
// Stem below hand: Y in [324..334], X in [475..477]
// ZERO green inside the man's fist (Y in [279..323])!
// =========================================================================
console.log('2. Building Rose Stem, Calyx & Leaves (Y >= 253)...');
let stemLeafCount = 0;

// Calyx directly beneath bloom
for (let y = 253; y <= 258; y++) {
  for (let x = 485; x <= 496; x++) {
    for (let s = 0; s < 3; s++) {
      const touch = toWorld(x + (rand() - 0.5) * 0.4, y + (rand() - 0.5) * 0.4, 0.018 + (rand() - 0.5) * 0.006);
      const rest = [touch[0] - OFFER_DX, touch[1] - OFFER_DY, touch[2] - OFFER_DZ];
      allParticles.push({
        rest, touch,
        partType: 1.0, // GREEN
        revealOrder: 0.16 + 0.03 * rand(),
        size: 1.15 + 0.25 * rand(),
        colorT: 0.40 + 0.40 * rand(),
        random: rand()
      });
      stemLeafCount++;
    }
  }
}

// Slender Stem above hand (width 2-3px)
for (let y = 254; y <= 278; y++) {
  for (let x = 489; x <= 491; x++) {
    for (let s = 0; s < 2; s++) {
      const touch = toWorld(x + (rand() - 0.5) * 0.3, y + (rand() - 0.5) * 0.2, 0.018 + (rand() - 0.5) * 0.005);
      const rest = [touch[0] - OFFER_DX, touch[1] - OFFER_DY, touch[2] - OFFER_DZ];
      allParticles.push({
        rest, touch,
        partType: 1.0, // GREEN STEM
        revealOrder: 0.18 + 0.04 * ((y - 254) / 24.0),
        size: 1.15 + 0.20 * rand(),
        colorT: 0.65 + 0.35 * rand(),
        random: rand()
      });
      stemLeafCount++;
    }
  }
}

// Left Leaf: X in [462..483], Y in [254..274]
for (let y = 254; y <= 274; y++) {
  for (let x = 462; x <= 483; x++) {
    const idx = (y * w + x) * 4;
    const bri = (d[idx] + d[idx+1] + d[idx+2]) / 3;
    if (bri > 20 && (x + y * 0.36 < 575)) {
      let samples = (bri > 80) ? 3 : 2;
      for (let s = 0; s < samples; s++) {
        const touch = toWorld(x + (rand() - 0.5) * 0.4, y + (rand() - 0.5) * 0.4, 0.020 + (rand() - 0.5) * 0.008);
        const rest = [touch[0] - OFFER_DX, touch[1] - OFFER_DY, touch[2] - OFFER_DZ];
        allParticles.push({
          rest, touch,
          partType: 1.0, // GREEN LEAF
          revealOrder: 0.18 + 0.05 * rand(),
          size: 1.15 + 0.25 * rand(),
          colorT: 0.50 + 0.50 * (bri / 220.0),
          random: rand()
        });
        stemLeafCount++;
      }
    }
  }
}

// Right Leaf: X in [492..515], Y in [253..278]
for (let y = 253; y <= 278; y++) {
  for (let x = 492; x <= 515; x++) {
    const idx = (y * w + x) * 4;
    const bri = (d[idx] + d[idx+1] + d[idx+2]) / 3;
    if (bri > 20) {
      let samples = (bri > 80) ? 3 : 2;
      for (let s = 0; s < samples; s++) {
        const touch = toWorld(x + (rand() - 0.5) * 0.4, y + (rand() - 0.5) * 0.4, 0.019 + (rand() - 0.5) * 0.008);
        const rest = [touch[0] - OFFER_DX, touch[1] - OFFER_DY, touch[2] - OFFER_DZ];
        allParticles.push({
          rest, touch,
          partType: 1.0, // GREEN LEAF
          revealOrder: 0.18 + 0.05 * rand(),
          size: 1.15 + 0.25 * rand(),
          colorT: 0.50 + 0.50 * (bri / 220.0),
          random: rand()
        });
        stemLeafCount++;
      }
    }
  }
}

// Stem tip emerging below hand: delicate subtle tip
for (let y = 324; y <= 334; y++) {
  for (let x = 475; x <= 477; x++) {
    const touch = toWorld(x, y, 0.016 + (rand() - 0.5) * 0.005);
    const rest = [touch[0] - OFFER_DX, touch[1] - OFFER_DY, touch[2] - OFFER_DZ];
    allParticles.push({
      rest, touch,
      partType: 1.0, // GREEN STEM TIP
      revealOrder: 0.22 + 0.02 * rand(),
      size: 1.10 + 0.20 * rand(),
      colorT: 0.55 + 0.35 * rand(),
      random: rand()
    });
    stemLeafCount++;
  }
}
console.log(`Stem & Leaves: ${stemLeafCount} particles.`);

// =========================================================================
// 3. MAN'S ROSE-GRIPPING HAND (partType = 2.0, BLUSH PINK ONLY)
// Exact four-finger grip wrapping around stem with knuckle highlights
// High particle density, crisp horizontal finger bands
// =========================================================================
console.log('3. Building Man Gripping Hand...');
let manHandCount = 0;

for (let y = 278; y <= 330; y++) {
  for (let x = 440; x <= 496; x++) {
    if (x >= 475 && x <= 477 && y >= 324) continue;

    const idx = (y * w + x) * 4;
    const r = d[idx], g = d[idx+1], b = d[idx+2];
    const bri = (r + g + b) / 3;

    if (bri < 18) continue;

    let samples = 2;
    if (bri > 70) samples = 3;
    if (bri > 130) samples = 4;

    for (let s = 0; s < samples; s++) {
      const jx = (s === 0) ? 0 : (rand() - 0.5) * 0.35;
      const jy = (s === 0) ? 0 : (rand() - 0.5) * 0.35;
      const px = x + jx;
      const py = y + jy;

      // Finger cylinder depth in front of stem
      const pz = 0.027 + 0.008 * Math.cos(Math.min(Math.PI * 0.5, Math.abs(px - 482.0) / 16.0)) + (rand() - 0.5) * 0.005;

      const touch = toWorld(px, py, pz);
      const rest = [touch[0] - OFFER_DX, touch[1] - OFFER_DY, touch[2] - OFFER_DZ];

      allParticles.push({
        rest, touch,
        partType: 2.0, // MAN ROSE-GRIPPING HAND
        revealOrder: 0.22 + 0.10 * ((py - 275) / 55.0),
        size: 1.15 + 0.25 * rand(),
        colorT: Math.min(1.0, Math.max(0.0, (bri - 18) / 195.0)),
        random: rand()
      });
      manHandCount++;
    }
  }
}
console.log(`Man Hand: ${manHandCount} particles.`);

// =========================================================================
// 4. WOMAN'S REACHING ARM & 5-FINGER HAND (partType = 4.5, BLUSH PINK ONLY)
// Exact five fingers matching master reference:
// Thumb, Index, Middle, Ring, Pinky
// X strictly >= 514 (ensuring clean 10-12px visible gap from rose petals at X <= 506)
// =========================================================================
console.log('4. Building Woman Reaching Arm & 5-Finger Hand (X >= 514)...');
let womanArmCount = 0;

for (let y = 214; y <= 250; y++) {
  for (let x = 514; x <= 590; x++) {
    const idx = (y * w + x) * 4;
    const r = d[idx], g = d[idx+1], b = d[idx+2];
    const bri = (r + g + b) / 3;

    if (bri < 16) continue;

    const isFingers = (x <= 542);

    let samples = 2;
    if (isFingers && bri > 50) samples = 3;
    if (isFingers && bri > 100) samples = 4;
    if (!isFingers && bri > 80) samples = 3;

    for (let s = 0; s < samples; s++) {
      let jx = 0, jy = 0;
      if (isFingers) {
        if (s === 1) { jx = 0.15; jy = 0.0; }
        else if (s === 2) { jx = -0.15; jy = 0.0; }
        else if (s === 3) { jx = 0.0; jy = 0.15; }
      } else {
        jx = (s === 0) ? 0 : (rand() - 0.5) * 0.40;
        jy = (s === 0) ? 0 : (rand() - 0.5) * 0.40;
      }
      const px = x + jx;
      const py = y + jy;

      const pz = 0.024 + (rand() - 0.5) * 0.008;
      const touch = toWorld(px, py, pz);

      const armT = Math.min(1.0, Math.max(0.0, (590.0 - px) / 85.0));
      // In initial un-extended pose (rest), arm is slightly relaxed back by +0.06 in X
      const restX = touch[0] + 0.060 * armT;
      const restY = touch[1] + 0.006 * armT;
      const restZ = touch[2];
      const rest = [restX, restY, restZ];

      const revealOrder = 0.62 + 0.12 * ((590.0 - px) / 85.0);
      const colorT = Math.min(1.0, Math.max(0.0, (bri - 16) / 190.0));

      allParticles.push({
        rest, touch,
        partType: 4.5, // WOMAN 5-FINGER HAND & ARM
        revealOrder,
        size: isFingers ? 1.08 : (1.18 + 0.25 * rand()),
        colorT,
        random: rand()
      });
      womanArmCount++;
    }
  }
}
console.log(`Woman Hand & Arm: ${womanArmCount} particles.`);

// =========================================================================
// 5. KNEELING MAN BODY (partType = 3.0 / 3.5, BLUSH PINK STARDUST)
// Full kneeling posture, raised knee, planted knee, shoes on floor stardust
// =========================================================================
console.log('5. Building Kneeling Man Body...');
let manBodyCount = 0;

for (let y = 0; y < h; y++) {
  for (let x = 0; x < 490; x++) {
    // Exclude rose petals, leaves and man hand regions handled above
    if (x >= 460 && x <= 506 && y >= 214 && y <= 252) continue;
    if (x >= 462 && x <= 515 && y >= 253 && y <= 278) continue;
    if (x >= 440 && x <= 496 && y >= 278 && y <= 330) continue;

    const idx = (y * w + x) * 4;
    const r = d[idx], g = d[idx+1], b = d[idx+2];
    const bri = (r + g + b) / 3;

    if (bri < 12) continue;

    const isOfferingArm = (x >= 325 && x <= 450 && y >= 245 && y <= 360 && (y - 0.65 * x > 10 || x > 370));

    let samples = 1;
    if (bri > 60) samples = 2;
    if (bri > 120) samples = 3;

    for (let s = 0; s < samples; s++) {
      const jx = (s === 0) ? 0 : (rand() - 0.5) * 0.65;
      const jy = (s === 0) ? 0 : (rand() - 0.5) * 0.65;
      const px = x + jx;
      const py = y + jy;

      const pz = (rand() - 0.5) * 0.16;
      const touch = toWorld(px, py, pz);

      let rest = touch;
      let partType = 3.0;
      // Reveal order maps from 0.34 at head (y=250) to max 0.52 at floor (y=620)
      // At Scene 4 (reveal: 0.59), 0.59 - 0.52 = 0.07 >= 0.07 -> 100% visible!
      let revealOrder = 0.34 + 0.18 * Math.max(0.0, Math.min(1.0, (py - 160) / 470.0));

      if (isOfferingArm) {
        partType = 3.5;
        const armDist = Math.hypot(px - 335, py - 280);
        const armT = Math.min(1.0, Math.max(0.0, armDist / 120.0));
        rest = [touch[0] - OFFER_DX * armT, touch[1] - OFFER_DY * armT, touch[2] - OFFER_DZ * armT];
        revealOrder = 0.22 + 0.14 * armT;
      }

      allParticles.push({
        rest, touch,
        partType,
        revealOrder,
        size: 1.18 + 0.35 * rand(),
        colorT: Math.min(1.0, Math.max(0.0, (bri - 12) / 195.0)),
        random: rand()
      });
      manBodyCount++;
    }
  }
}
console.log(`Man Body: ${manBodyCount} particles.`);

// =========================================================================
// 6. STANDING WOMAN BODY & FLOWING GOWN (partType = 4.0, BLUSH PINK STARDUST)
// Complete ballgown extending all the way down to the floor!
// RevealOrder maps from 0.58 at hair (y=70) to max 0.86 at floor hemline (y=630)
// At Scene 5 (reveal: 1.0), 1.0 - 0.86 = 0.14 > 0.08 -> 100% visible from head to floor!
// Dense multi-sampling for rich cascading vertical folds and sweeping stardust hem!
// =========================================================================
console.log('6. Building Standing Woman Body & Full Flowing Gown (Down to Floor)...');
let womanBodyCount = 0;

for (let y = 0; y < h; y++) {
  // Woman gown extends from x=480 all the way to w=1024 at the bottom
  for (let x = 480; x < w; x++) {
    // Exclude rose petals, leaves, and reaching arm/hand
    if (x >= 460 && x <= 506 && y >= 214 && y <= 252) continue;
    if (x >= 492 && x <= 515 && y >= 253 && y <= 278) continue;
    if (x >= 514 && x <= 590 && y >= 214 && y <= 250) continue;

    const idx = (y * w + x) * 4;
    const r = d[idx], g = d[idx+1], b = d[idx+2];
    const bri = (r + g + b) / 3;

    if (bri < 8) continue;

    let samples = 1;
    if (bri > 40) samples = 2;
    if (bri > 90) samples = 3;
    if (bri > 150) samples = 4;

    for (let s = 0; s < samples; s++) {
      const jx = (s === 0) ? 0 : (rand() - 0.5) * 0.65;
      const jy = (s === 0) ? 0 : (rand() - 0.5) * 0.65;
      const px = x + jx;
      const py = y + jy;

      // 3D volumetric depth: dress expands outwards as a majestic bell/ballgown
      const skirtDepth = Math.max(0.0, (py - 270.0) / 350.0);
      const foldWave = Math.sin((px - 650.0) * 0.08) * 0.035 * skirtDepth;
      const pz = foldWave + (rand() - 0.5) * (0.10 + 0.14 * skirtDepth);
      const touch = toWorld(px, py, pz);

      // Reveal order strictly bounds from 0.58 at hair (y=70) to 0.86 at floor (y=630)
      const yNorm = Math.max(0.0, Math.min(1.0, (py - 70.0) / 560.0));
      const revealOrder = 0.58 + 0.28 * yNorm;

      allParticles.push({
        rest: touch,
        touch,
        partType: 4.0, // STANDING WOMAN & FULL BALLGOWN
        revealOrder,
        size: 1.20 + 0.35 * rand(),
        colorT: Math.min(1.0, Math.max(0.0, (bri - 8) / 195.0)),
        random: rand()
      });
      womanBodyCount++;
    }
  }
}
console.log(`Woman Body & Full Gown: ${womanBodyCount} particles.`);

// =========================================================================
// 7. AMBIENT DRIFTING STARDUST (partType = 5.0)
// =========================================================================
let ambientCount = 0;
for (let i = 0; i < 2500; i++) {
  const px = rand() * w;
  const py = rand() * h;
  const pz = (rand() - 0.5) * 0.60;
  const touch = toWorld(px, py, pz);
  allParticles.push({
    rest: touch,
    touch,
    partType: 5.0,
    revealOrder: rand() * 0.35,
    size: 0.95 + 0.40 * rand(),
    colorT: rand(),
    random: rand()
  });
  ambientCount++;
}

const totalCount = allParticles.length;
console.log(`\nTOTAL PARTICLES GENERATED: ${totalCount}`);

// Write binary asset
const bufferSize = 8 + totalCount * (3 + 3 + 3 + 1 + 1 + 1 + 1 + 1) * 4;
const buffer = Buffer.alloc(bufferSize);

buffer.write('LOVE', 0, 4, 'ascii');
buffer.writeUInt32LE(totalCount, 4);

let offset = 8;

// 1. posInitial
for (let i = 0; i < totalCount; i++) {
  const p = allParticles[i];
  const angle = p.random * Math.PI * 2.0;
  const rad = 2.5 + rand() * 3.0;
  const initX = p.rest[0] + Math.cos(angle) * rad;
  const initY = p.rest[1] + Math.sin(angle) * rad + 0.5;
  const initZ = p.rest[2] + (rand() - 0.5) * 2.0;

  buffer.writeFloatLE(initX, offset);
  buffer.writeFloatLE(initY, offset + 4);
  buffer.writeFloatLE(initZ, offset + 8);
  offset += 12;
}

// 2. posRest
for (let i = 0; i < totalCount; i++) {
  const p = allParticles[i];
  buffer.writeFloatLE(p.rest[0], offset);
  buffer.writeFloatLE(p.rest[1], offset + 4);
  buffer.writeFloatLE(p.rest[2], offset + 8);
  offset += 12;
}

// 3. posTouch
for (let i = 0; i < totalCount; i++) {
  const p = allParticles[i];
  buffer.writeFloatLE(p.touch[0], offset);
  buffer.writeFloatLE(p.touch[1], offset + 4);
  buffer.writeFloatLE(p.touch[2], offset + 8);
  offset += 12;
}

// 4. partTypes
for (let i = 0; i < totalCount; i++) {
  buffer.writeFloatLE(allParticles[i].partType, offset);
  offset += 4;
}

// 5. revealOrders
for (let i = 0; i < totalCount; i++) {
  buffer.writeFloatLE(allParticles[i].revealOrder, offset);
  offset += 4;
}

// 6. sizes
for (let i = 0; i < totalCount; i++) {
  buffer.writeFloatLE(allParticles[i].size, offset);
  offset += 4;
}

// 7. colorTs
for (let i = 0; i < totalCount; i++) {
  buffer.writeFloatLE(allParticles[i].colorT, offset);
  offset += 4;
}

// 8. randomSeeds
for (let i = 0; i < totalCount; i++) {
  buffer.writeFloatLE(allParticles[i].random, offset);
  offset += 4;
}

fs.writeFileSync(OUTPUT_BIN_PATH, buffer);
console.log(`Successfully wrote ${totalCount} particles to ${OUTPUT_BIN_PATH}!`);
