import fs from 'fs';
import jpeg from 'jpeg-js';
import { PNG } from 'pngjs';

const MASTER_IMG_PATH = 'C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/.user_uploaded/media_1794856355814_a6e7ea1a.jpg';
const OUTPUT_BIN_PATH = 'C:/Users/SIRI/OneDrive/Documents/flower/public/love_story.bin';
const DIAG_DIR = 'C:/Users/SIRI/OneDrive/Documents/flower/scratch';

// Deterministic PRNG (Mulberry32)
function mulberry32(a) {
  return function() {
    let t = a += 0x6D2B79F5;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20261223);

// Exact point-in-polygon helper (ray casting)
function pointInPoly(px, py, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1];
    const xj = poly[j][0], yj = poly[j][1];
    const intersect = ((yi > py) !== (yj > py)) &&
      (px < (xj - xi) * (py - yi) / (yj - yi) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

// Smoothstep helper
function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// Rotate 2D point around pivot
function rotateAround(x, y, px, py, angleRad) {
  const c = Math.cos(angleRad);
  const s = Math.sin(angleRad);
  const dx = x - px;
  const dy = y - py;
  return [px + dx * c - dy * s, py + dx * s + dy * c];
}

console.log('Decoding master reference:', MASTER_IMG_PATH);
const img = jpeg.decode(fs.readFileSync(MASTER_IMG_PATH), { useTArray: true });
const W = img.width;  // 1024
const H = img.height; // 682
const D = img.data;

// World coordinate calibration (matches b5e7358 LoveStoryExperience camera)
const SCALE = 260.0;
const ORIGIN_X = 512.0;
const ORIGIN_Y = 633.0;

function toWorld(px, py, pz) {
  return [
    (px - ORIGIN_X) / SCALE,
    (ORIGIN_Y - py) / SCALE,
    pz
  ];
}

function toPx(wx, wy) {
  return [wx * SCALE + ORIGIN_X, ORIGIN_Y - wy * SCALE];
}

// =========================================================================
// EXACT POLYGON OWNERSHIP MASKS (verified against grid_master_rose_hands,
// grid_woman_arm, and grid_man_arm at 4x zoom)
// =========================================================================

// 1. ROSE FLOWER PETALS (partType = 0.0 — PURE RED ONLY)
// Includes rightmost protruding lower petal up to x=516 (y=230..237)
// Strictly stops at x=509 at y=218..228 to preserve clean gap to woman's index fingertip!
const ROSE_PETALS_POLY = [
  [474, 217], [499, 217], [509, 220], [509, 228],
  [516, 230], [516, 238], [508, 244], [501, 250],
  [479, 250], [472, 245], [463, 239], [463, 230],
  [468, 222]
];

// 2. ROSE SEPALS (CALYX) — partType = 1.2 (BOTANICAL GREEN)
const ROSE_SEPALS_POLY = [
  [477, 249], [504, 249], [504, 258], [495, 258],
  [493, 261], [488, 261], [486, 258], [477, 258]
];

// 3. ROSE LEFT LEAF — partType = 1.2 (BOTANICAL GREEN)
const LEFT_LEAF_POLY = [
  [459, 260], [474, 259], [485, 267], [489, 276],
  [487, 279], [477, 273], [464, 268], [459, 263]
];

// 4. ROSE RIGHT LEAF — partType = 1.2 (BOTANICAL GREEN)
const RIGHT_LEAF_POLY = [
  [493, 277], [497, 267], [506, 258], [519, 257],
  [519, 264], [509, 272], [499, 274], [494, 279]
];

// 5. ROSE STEM (ABOVE & BELOW HAND) — partType = 1.0 (BOTANICAL GREEN)
const STEM_UPPER_POLY = [
  [487, 250], [495, 250], [495, 281], [487, 281]
];
const STEM_LOWER_POLY = [
  [490, 310], [497, 310], [497, 328], [490, 328]
];

// 6. MAN'S ROSE-GRIPPING HAND & FINGERS — partType = 2.0 (BLUSH PINK)
// Strictly wraps the stem below the leaves, ends cleanly at the suit cuff diagonal
const MAN_HAND_POLY = [
  [467, 307], [473, 294], [483, 282], [489, 278],
  [499, 278], [502, 287], [501, 303], [497, 312],
  [487, 314], [479, 318], [472, 313]
];

// 7. MAN'S OFFERING ARM & CUFF — partType = 3.5 (BLUSH PINK)
// Carefully traced ONLY around his bent offering arm (elbow -> forearm -> cuff)
// Generous lower margin swallows 100% of the sleeve/cuff bottom edge; never touches neck/chin/lapel!
const MAN_ARM_POLY = [
  [368, 304], [385, 311], [406, 322], [420, 324],
  [443, 312], [463, 299], [472, 305], [482, 322],
  [482, 340], [468, 356], [442, 372], [414, 376],
  [389, 366], [372, 348], [362, 324]
];

// 8. WOMAN'S REACHING ARM & 5-FINGER HAND — partType = 4.5 (BLUSH PINK)
// Strictly right of the rose petal polygon, generous lower wrist/forearm margin so ZERO orphan pixels remain!
const WOMAN_ARM_POLY = [
  [523, 212], [546, 210], [568, 220], [600, 234],
  [622, 242], [625, 255], [621, 272], [596, 260],
  [570, 244], [552, 241], [538, 242], [527, 241],
  [519, 239], [519, 229], [512, 228], [512, 224],
  [517, 218]
];

// 9. CLEARANCE EXCLUSION ZONE around the rose + both hands
// Any pixel inside this zone that is NOT in one of the exact polygons above
// is stray dust / JPEG speckle and MUST BE DISCARDED so ZERO ghost fragments exist!
const INTERACTION_EXCLUSION_POLY = [
  [454, 206], [518, 206], [525, 242], [526, 278],
  [508, 286], [508, 332], [482, 332], [470, 314],
  [456, 300], [450, 260]
];

// Rigid offering transform for the rose + man's hand (matches b5e7358 feel)
// In posRest, the man holds the rose comfortably closer to his chest/lower-left
const OFFER_DX_PX = 52;   // moves right by 52 px (~0.20 world)
const OFFER_DY_PX = -44;  // moves up by 44 px (~0.17 world)
const OFFER_DZ = 0.0;
const OFFER_DX_WORLD = OFFER_DX_PX / SCALE;
const OFFER_DY_WORLD = -OFFER_DY_PX / SCALE;

// Man's elbow pivot (pixel coords) so his offering sleeve attaches smoothly to his torso
const MAN_ELBOW_PX = 406;
const MAN_ELBOW_PY = 344;

// Woman's shoulder pivot (pixel coords) so her reaching arm attaches seamlessly to her shoulder
const WOMAN_SHOULDER_PX = 622;
const WOMAN_SHOULDER_PY = 252;
const WOMAN_REST_ANGLE_RAD = -0.68; // Lowers arm gracefully down toward bodice in posRest

// Exact contact adjustment:
// At master pose (Before-Touch), index fingertip is at (514, 226) and outer upper-right petal edge is at (509, 225).
// In posTouch (womanReach = 1.0), we gently bring her hand slightly left by 5.5px (with shoulder fixed)
// so her actual index fingertip gently touches the outer petal at world (-0.0154, 1.5692, 0.024).
const WOMAN_CONTACT_SHIFT_X_PX = -5.5;
const WOMAN_CONTACT_SHIFT_Y_PX = -0.5;

const particles = [];

function addParticle(rest, touch, partType, revealOrder, size, colorT, random = rand()) {
  particles.push({ rest, touch, partType, revealOrder, size, colorT, random });
}

// Helper: compute woman's arm transform for rest vs beforeTouch vs touch
function getWomanArmRestPx(px, py) {
  return rotateAround(px, py, WOMAN_SHOULDER_PX, WOMAN_SHOULDER_PY, WOMAN_REST_ANGLE_RAD);
}

function getWomanArmTouchPx(px, py) {
  // Smooth reach weight from 0 at shoulder (x>=622) to 1 at wrist/hand (x<=548)
  const reachT = smoothstep(WOMAN_SHOULDER_PX, 548, px);
  return [
    px + WOMAN_CONTACT_SHIFT_X_PX * reachT,
    py + WOMAN_CONTACT_SHIFT_Y_PX * reachT
  ];
}

// Helper: compute man's offering arm rest position anchored smoothly at his elbow/upper arm
function getManArmRestPx(px, py) {
  // Smooth blend: 0 near back of elbow (x<=380), 1 near cuff/hand (x>=460)
  const t = smoothstep(374, 462, px);
  return [
    px - OFFER_DX_PX * t,
    py - OFFER_DY_PX * t
  ];
}

// =========================================================================
// PART A: SAMPLE THE MASTER REFERENCE IMAGE WITH EXACT POLYGON OWNERSHIP
// =========================================================================
console.log('1. Sampling master reference pixels with strict 5-group polygon ownership...');

const stats = { 0: 0, 1: 0, 1.2: 0, 2: 0, 3: 0, 3.5: 0, 4: 0, 4.5: 0, dropped: 0 };

for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const idx = (y * W + x) * 4;
    const r = D[idx], g = D[idx + 1], b = D[idx + 2];
    const bri = (r + g + b) / 3;

    // Pure black background cutoff
    if (bri < 14) continue;

    // Ownership priority (strictly mutually exclusive — zero duplicate ownership!):
    // 1. Man's hand (in front of stem)
    const inManHand = pointInPoly(x, y, MAN_HAND_POLY);
    // 2. Rose petals
    const inPetals = !inManHand && pointInPoly(x, y, ROSE_PETALS_POLY);
    // 3. Rose sepals & leaves
    const inLeavesSepals = !inManHand && !inPetals && (
      pointInPoly(x, y, ROSE_SEPALS_POLY) ||
      pointInPoly(x, y, LEFT_LEAF_POLY) ||
      pointInPoly(x, y, RIGHT_LEAF_POLY)
    );
    // 4. Rose stem (upper & lower, excluding hand/petals/leaves)
    const inStem = !inManHand && !inPetals && !inLeavesSepals && (
      pointInPoly(x, y, STEM_UPPER_POLY) ||
      pointInPoly(x, y, STEM_LOWER_POLY)
    );
    // 5. Woman's reaching arm & 5-finger hand
    const inWomanArm = !inPetals && !inLeavesSepals && !inStem && !inManHand &&
      pointInPoly(x, y, WOMAN_ARM_POLY);
    // 6. Man's offering arm & cuff
    const inManArm = !inPetals && !inLeavesSepals && !inStem && !inManHand && !inWomanArm &&
      pointInPoly(x, y, MAN_ARM_POLY);

    // 7. Inside clearance exclusion zone? Drop stray speckle!
    if (!inPetals && !inLeavesSepals && !inStem && !inManHand && !inWomanArm && !inManArm) {
      if (pointInPoly(x, y, INTERACTION_EXCLUSION_POLY)) {
        stats.dropped++;
        continue;
      }
      // Also drop isolated faint noise specks around the figure (3x3 neighbor check)
      if (bri < 32) {
        let nb = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0) continue;
            const nx = x + dx, ny = y + dy;
            if (nx >= 0 && nx < W && ny >= 0 && ny < H) {
              const ni = (ny * W + nx) * 4;
              if ((D[ni] + D[ni + 1] + D[ni + 2]) / 3 > 22) nb++;
            }
          }
        }
        if (nb < 2) {
          stats.dropped++;
          continue;
        }
      }
    }

    // Sub-pixel jitter eliminates grid/checkerboard banding while keeping crisp contours
    const jitterScale = (inPetals || inLeavesSepals || inStem || inManHand || inWomanArm) ? 0.35 : 0.65;

    if (inPetals) {
      // Pure red petals — use red channel intensity for rich crimson-to-ruby shading
      if (r < 22) continue;
      const samples = r > 140 ? 2 : 1;
      for (let s = 0; s < samples; s++) {
        const px = x + (rand() - 0.5) * jitterScale;
        const py = y + (rand() - 0.5) * jitterScale;
        const distR = Math.hypot(px - 488, py - 235);
        const pz = 0.022 + Math.sqrt(Math.max(0, 1 - (distR / 28) ** 2)) * 0.032 + (rand() - 0.5) * 0.004;
        const touch = toWorld(px, py, pz);
        const rest = [touch[0] - OFFER_DX_WORLD, touch[1] - OFFER_DY_WORLD, touch[2] - OFFER_DZ];
        const colorT = Math.max(0, Math.min(1, (r - 28) / 210));
        addParticle(rest, touch, 0.0, 0.02 + 0.11 * Math.min(1, distR / 26), 1.25 + rand() * 0.45, colorT);
        stats[0]++;
      }
    } else if (inLeavesSepals) {
      // Botanical green sepals & leaves
      if (bri < 18) continue;
      const samples = bri > 100 ? 2 : 1;
      for (let s = 0; s < samples; s++) {
        const px = x + (rand() - 0.5) * jitterScale;
        const py = y + (rand() - 0.5) * jitterScale;
        const pz = 0.016 + (rand() - 0.5) * 0.005;
        const touch = toWorld(px, py, pz);
        const rest = [touch[0] - OFFER_DX_WORLD, touch[1] - OFFER_DY_WORLD, touch[2] - OFFER_DZ];
        const colorT = Math.max(0, Math.min(1, (bri - 18) / 170));
        addParticle(rest, touch, 1.2, 0.13 + rand() * 0.04, 1.05 + rand() * 0.35, colorT);
        stats[1.2]++;
      }
    } else if (inStem) {
      // Only keep the slender stem column itself (exclude any noise far from axis)
      const stemCenterX = y < 290 ? 491.0 : 493.5;
      if (Math.abs(x - stemCenterX) > 2.6 || bri < 20) continue;
      const samples = bri > 120 ? 2 : 1;
      for (let s = 0; s < samples; s++) {
        const px = x + (rand() - 0.5) * 0.28;
        const py = y + (rand() - 0.5) * 0.28;
        const pz = 0.014 + (rand() - 0.5) * 0.003;
        const touch = toWorld(px, py, pz);
        const rest = [touch[0] - OFFER_DX_WORLD, touch[1] - OFFER_DY_WORLD, touch[2] - OFFER_DZ];
        const colorT = Math.max(0, Math.min(1, (bri - 20) / 180));
        addParticle(rest, touch, 1.0, 0.12 + 0.06 * Math.max(0, Math.min(1, (py - 250) / 76)), 1.05 + rand() * 0.30, colorT);
        stats[1]++;
      }
    } else if (inManHand) {
      // Blush pink man's gripping hand & fingers (in FRONT of the green stem!)
      const samples = bri > 110 ? 2 : 1;
      for (let s = 0; s < samples; s++) {
        const px = x + (rand() - 0.5) * jitterScale;
        const py = y + (rand() - 0.5) * jitterScale;
        // Fingers curl in front (+Z) of the stem (stem is at z=0.014)
        const pz = 0.026 + (rand() - 0.5) * 0.006;
        const touch = toWorld(px, py, pz);
        const rest = [touch[0] - OFFER_DX_WORLD, touch[1] - OFFER_DY_WORLD, touch[2] - OFFER_DZ];
        const colorT = Math.max(0, Math.min(1, (bri - 14) / 210));
        addParticle(rest, touch, 2.0, 0.20 + 0.11 * Math.max(0, Math.min(1, (py - 278) / 38)), 1.05 + rand() * 0.35, colorT);
        stats[2]++;
      }
    } else if (inWomanArm) {
      // Blush pink woman's reaching arm & 5-finger hand (strictly independent of rose!)
      // Subtle edge-safe sampling so delicate individual fingers stay razor crisp
      const isFingers = x < 548;
      const samples = (isFingers && bri > 95) ? 2 : 1;
      for (let s = 0; s < samples; s++) {
        const px = x + (rand() - 0.5) * (isFingers ? 0.24 : 0.40);
        const py = y + (rand() - 0.5) * (isFingers ? 0.24 : 0.40);
        const pz = 0.024 + (rand() - 0.5) * 0.005;
        const [rx, ry] = getWomanArmRestPx(px, py);
        const [tx, ty] = getWomanArmTouchPx(px, py);
        const rest = toWorld(rx, ry, pz);
        const touch = toWorld(tx, ty, pz);
        const armT = smoothstep(WOMAN_SHOULDER_PX, 514, px);
        const colorT = Math.max(0, Math.min(1, (bri - 14) / 205));
        addParticle(rest, touch, 4.5, 0.65 + 0.13 * armT, (isFingers ? 0.98 : 1.08) + rand() * 0.35, colorT);
        stats[4.5]++;
      }
    } else if (inManArm) {
      // Blush pink man's offering forearm & cuff
      const px = x + (rand() - 0.5) * jitterScale;
      const py = y + (rand() - 0.5) * jitterScale;
      const pz = 0.018 + (rand() - 0.5) * 0.018;
      const [rx, ry] = getManArmRestPx(px, py);
      const rest = toWorld(rx, ry, pz);
      const touch = toWorld(px, py, pz);
      const armT = smoothstep(374, 462, px);
      const colorT = Math.max(0, Math.min(1, (bri - 14) / 210));
      addParticle(rest, touch, 3.5, 0.34 + 0.12 * armT, 1.08 + rand() * 0.42, colorT);
      stats[3.5]++;
    } else if (x < 485) {
      // Man's body, head, suit & kneeling legs (partType = 3.0)
      // Strict bounding box guard: ignore stray right-side pixels
      if (x > 475 && y < 370) { stats.dropped++; continue; }
      const px = x + (rand() - 0.5) * jitterScale;
      const py = y + (rand() - 0.5) * jitterScale;
      const pz = (rand() - 0.5) * 0.10;
      const pos = toWorld(px, py, pz);
      const yNorm = Math.max(0, Math.min(1, (py - 160) / 470));
      const colorT = Math.max(0, Math.min(1, (bri - 14) / 210));
      addParticle(pos, pos, 3.0, 0.35 + 0.22 * yNorm, 1.08 + rand() * 0.45, colorT);
      stats[3]++;
    } else {
      // Woman's body, head, hair, bodice & full-length gown down to floor (partType = 4.0)
      // Strict guard: zero particles allowed left of x=520 above waist (y<300)
      if (x < 520 && y < 300) { stats.dropped++; continue; }
      const px = x + (rand() - 0.5) * jitterScale;
      const py = y + (rand() - 0.5) * jitterScale;
      const skirtDepth = Math.max(0, (py - 280) / 350);
      const fold = Math.sin((px - 660) * 0.075) * 0.025 * skirtDepth;
      const pz = fold + (rand() - 0.5) * (0.06 + 0.08 * skirtDepth);
      const pos = toWorld(px, py, pz);
      // Max revealOrder is 0.87 so at reveal = 0.96 (Scene 5 end), 100% of dress & floor hem is visible!
      const yNorm = Math.max(0, Math.min(1, (py - 56) / 577));
      const colorT = Math.max(0, Math.min(1, (bri - 14) / 210));
      addParticle(pos, pos, 4.0, 0.59 + 0.27 * yNorm, 1.08 + rand() * 0.46, colorT);
      stats[4]++;
    }
  }
}

console.log('Base master image sampling stats:', stats);

// =========================================================================
// PART B: REINFORCE COMPLETE 3D ROSE, STEM, SEPALS & LEAVES
// Guarantees ZERO black center holes, continuous green stem, and crisp leaves!
// =========================================================================
console.log('2. Adding complete 3D velvety layered inner rose petals (closing center hole)...');
const roseCx = 488.5;
const roseCy = 235.5;

// Fill inner cup smoothly with dark velvet crimson base (eliminates any black hole!)
for (let i = 0; i < 650; i++) {
  const a = rand() * Math.PI * 2;
  const r = Math.sqrt(rand()) * 17.5;
  const px = roseCx + Math.cos(a) * r * 1.18;
  const py = roseCy + Math.sin(a) * r * 0.78;
  if (!pointInPoly(px, py, ROSE_PETALS_POLY)) continue;
  const pz = 0.025 + Math.sqrt(Math.max(0, 1 - (r / 20) ** 2)) * 0.018;
  const touch = toWorld(px, py, pz);
  const rest = [touch[0] - OFFER_DX_WORLD, touch[1] - OFFER_DY_WORLD, touch[2] - OFFER_DZ];
  // Natural shading: deeper crimson in center folds, richer ruby outward
  const colorT = 0.14 + 0.36 * (r / 17.5) + 0.18 * rand();
  addParticle(rest, touch, 0.0, 0.03 + 0.08 * (r / 17.5), 1.22 + rand() * 0.32, Math.min(1, colorT));
  stats[0]++;
}

// 4 concentric scalloped velvet petal rims (authentic English rose layers, no hard spiral!)
const innerLayers = [
  { petals: 4, rx: 4.8, ry: 3.4, count: 140, phase: 0.3, rimC: 0.85 },
  { petals: 5, rx: 8.8, ry: 6.2, count: 210, phase: 1.1, rimC: 0.90 },
  { petals: 6, rx: 13.0, ry: 9.0, count: 260, phase: 2.0, rimC: 0.94 },
  { petals: 7, rx: 17.2, ry: 11.4, count: 280, phase: 0.7, rimC: 0.96 },
];
for (let li = 0; li < innerLayers.length; li++) {
  const L = innerLayers[li];
  for (let i = 0; i < L.count; i++) {
    const a = rand() * Math.PI * 2;
    const wave = 1.0 + 0.12 * Math.sin(a * L.petals + L.phase);
    const band = Math.pow(rand(), 0.45); // denser toward curved petal rim
    const rScale = 0.72 + 0.28 * band;
    const px = roseCx + Math.cos(a) * L.rx * wave * rScale;
    const py = roseCy - 1.5 + Math.sin(a) * L.ry * wave * rScale;
    if (!pointInPoly(px, py, ROSE_PETALS_POLY)) continue;
    const pz = 0.032 + (1 - li / 4) * 0.015 + band * 0.006;
    const touch = toWorld(px, py, pz);
    const rest = [touch[0] - OFFER_DX_WORLD, touch[1] - OFFER_DY_WORLD, touch[2] - OFFER_DZ];
    // Darker in petal valley, bright ruby at petal lip edge
    const colorT = 0.18 + band * (L.rimC - 0.18) + (rand() - 0.5) * 0.08;
    addParticle(rest, touch, 0.0, 0.02 + li * 0.022 + band * 0.02, 1.14 + rand() * 0.30, Math.max(0, Math.min(1, colorT)));
    stats[0]++;
  }
}

// Continuous botanical green stem — ONLY visible segments above fist (y=250..279) and below fist (y=311..326)!
// Occluding the hidden segment inside the closed grip prevents green additive bleed through his blush-pink fingers.
console.log('3. Reinforcing continuous green stem (occluded cleanly behind grip), sepals & veined leaves...');
for (const seg of [{ y0: 250, y1: 279, count: 220, halfW: 1.45 }, { y0: 311, y1: 326, count: 110, halfW: 1.15 }]) {
  for (let i = 0; i < seg.count; i++) {
    const py = seg.y0 + rand() * (seg.y1 - seg.y0);
    const t = (py - 250) / 76;
    const centerX = 491.0 + Math.pow(t, 1.6) * 2.5 + Math.sin(t * Math.PI) * 0.6;
    const px = centerX + (rand() - 0.5) * 2.0 * seg.halfW;
    const pz = 0.016 + (rand() - 0.5) * 0.003;
    const touch = toWorld(px, py, pz);
    const rest = [touch[0] - OFFER_DX_WORLD, touch[1] - OFFER_DY_WORLD, touch[2] - OFFER_DZ];
    const edgeT = 1.0 - Math.abs(px - centerX) / seg.halfW;
    addParticle(rest, touch, 1.0, 0.12 + 0.06 * t, 0.98 + rand() * 0.25, 0.30 + 0.60 * edgeT);
    stats[1]++;
  }
}

// Crisp green sepals directly under the rose flower head
const sepals = [
  { x0: 490, y0: 251, x1: 480, y1: 256.5, cx: 484, cy: 252 },
  { x0: 492, y0: 251, x1: 501.5, y1: 256.5, cx: 497, cy: 252 },
  { x0: 489, y0: 250, x1: 485, y1: 258, cx: 487, cy: 255 },
  { x0: 493, y0: 250, x1: 497, y1: 258, cx: 495, cy: 255 },
  { x0: 491, y0: 249.5, x1: 491, y1: 259, cx: 491, cy: 254 }
];
for (const sp of sepals) {
  for (let i = 0; i < 65; i++) {
    const t = rand();
    const u = 1 - t;
    const bx = u*u*sp.x0 + 2*u*t*sp.cx + t*t*sp.x1;
    const by = u*u*sp.y0 + 2*u*t*sp.cy + t*t*sp.y1;
    const width = (1 - t) * 2.2 + 0.4;
    const px = bx + (rand() - 0.5) * width;
    const py = by + (rand() - 0.5) * width * 0.7;
    const touch = toWorld(px, py, 0.019 + (rand() - 0.5) * 0.004);
    const rest = [touch[0] - OFFER_DX_WORLD, touch[1] - OFFER_DY_WORLD, touch[2] - OFFER_DZ];
    addParticle(rest, touch, 1.2, 0.13 + t * 0.02, 0.95 + rand() * 0.25, 0.35 + 0.55 * (1 - t));
    stats[1.2]++;
  }
}

// Crisp botanical left & right leaves with petioles, serrated outlines & central veins
function addBotanicalLeaf(stemX, stemY, tipX, tipY, widthPx, curvePx, count) {
  const dx = tipX - stemX;
  const dy = tipY - stemY;
  const len = Math.hypot(dx, dy);
  const nx = -dy / len;
  const ny = dx / len;

  for (let i = 0; i < count; i++) {
    const t = rand();
    if (t < 0.22) {
      // Petiole connecting leaf cleanly to the stem
      const pt = t / 0.22;
      const px = stemX + dx * (pt * 0.24) + (rand() - 0.5) * 0.8;
      const py = stemY + dy * (pt * 0.24) + (rand() - 0.5) * 0.8;
      const touch = toWorld(px, py, 0.016);
      const rest = [touch[0] - OFFER_DX_WORLD, touch[1] - OFFER_DY_WORLD, touch[2] - OFFER_DZ];
      addParticle(rest, touch, 1.2, 0.15 + pt * 0.02, 0.95, 0.65 + 0.25 * rand());
      stats[1.2]++;
    } else {
      const u = (t - 0.22) / 0.78; // 0..1 along leaf blade
      const arch = Math.sin(u * Math.PI) * curvePx;
      const baseW = Math.sin(Math.pow(u, 0.78) * Math.PI) * widthPx;
      const pick = rand();
      let v;
      let colorT;
      if (pick < 0.18) {
        // Bright central vein
        v = (rand() - 0.5) * 0.12;
        colorT = 0.85 + 0.15 * rand();
      } else if (pick < 0.45) {
        // Crisp leaf outline
        v = (rand() > 0.5 ? 1 : -1) * (0.88 + 0.12 * rand());
        colorT = 0.60 + 0.30 * rand();
      } else {
        // Interior leaf surface
        v = (rand() - 0.5) * 1.85;
        colorT = 0.25 + 0.45 * (1 - Math.abs(v));
      }
      const bladeT = 0.22 + u * 0.78;
      const px = stemX + dx * bladeT + nx * (arch + v * baseW * 0.5);
      const py = stemY + dy * bladeT + ny * (arch + v * baseW * 0.5);
      const pz = 0.017 + (1 - Math.abs(v)) * 0.003;
      const touch = toWorld(px, py, pz);
      const rest = [touch[0] - OFFER_DX_WORLD, touch[1] - OFFER_DY_WORLD, touch[2] - OFFER_DZ];
      addParticle(rest, touch, 1.2, 0.15 + bladeT * 0.03, 0.96 + rand() * 0.26, colorT);
      stats[1.2]++;
    }
  }
}

addBotanicalLeaf(490.5, 276.5, 461.5, 261.5, 11.5, -2.5, 360);
addBotanicalLeaf(492.0, 276.5, 517.5, 259.5, 11.0, 2.5, 360);

// =========================================================================
// PART C: REINFORCE MAN'S 4 WRAPPING FINGERS & THUMB (BLUSH PINK, z > stem)
// =========================================================================
console.log('4. Reinforcing anatomical man gripping fingers & woman 5 delicate fingers...');
const manFingers = [
  { x0: 486, y0: 281, x1: 499, y1: 281, r: 2.3 }, // index
  { x0: 487, y0: 288, x1: 500, y1: 289, r: 2.4 }, // middle
  { x0: 486, y0: 295, x1: 499, y1: 297, r: 2.2 }, // ring
  { x0: 485, y0: 302, x1: 497, y1: 305, r: 2.0 }, // pinky
];
for (const fg of manFingers) {
  for (let i = 0; i < 65; i++) {
    const t = rand();
    const ang = (rand() - 0.5) * Math.PI;
    const px = fg.x0 + (fg.x1 - fg.x0) * t;
    const py = fg.y0 + (fg.y1 - fg.y0) * t + Math.sin(ang) * fg.r;
    const pz = 0.027 + Math.cos(ang) * 0.005;
    const touch = toWorld(px, py, pz);
    const rest = [touch[0] - OFFER_DX_WORLD, touch[1] - OFFER_DY_WORLD, touch[2] - OFFER_DZ];
    addParticle(rest, touch, 2.0, 0.23 + t * 0.05, 0.96 + rand() * 0.24, 0.55 + 0.40 * Math.cos(ang));
    stats[2]++;
  }
}

// Thumb along the left-front of the stem
for (let i = 0; i < 80; i++) {
  const t = rand();
  const px = 476 + t * 14 + (rand() - 0.5) * 2.2;
  const py = 292 - t * 12 + (rand() - 0.5) * 2.2;
  const pz = 0.029;
  const touch = toWorld(px, py, pz);
  const rest = [touch[0] - OFFER_DX_WORLD, touch[1] - OFFER_DY_WORLD, touch[2] - OFFER_DZ];
  addParticle(rest, touch, 2.0, 0.22 + t * 0.04, 0.98 + rand() * 0.22, 0.65 + 0.30 * rand());
  stats[2]++;
}

// Subtle clean anatomical reinforcement on woman's 5 delicate fingers (blush pink ONLY)
const womanFingers = [
  // Index: knuckle (534, 219) -> fingertip (514, 226)
  { x0: 534, y0: 219, x1: 514, y1: 226, cx: 523, cy: 221, r: 1.4, n: 80 },
  // Middle: knuckle (536, 221) -> tip (520, 232)
  { x0: 536, y0: 221, x1: 520, y1: 232, cx: 527, cy: 224, r: 1.35, n: 70 },
  // Ring: knuckle (539, 223) -> tip (526, 235)
  { x0: 539, y0: 223, x1: 526, y1: 235, cx: 532, cy: 227, r: 1.25, n: 60 },
  // Pinky: knuckle (542, 226) -> tip (532, 236)
  { x0: 542, y0: 226, x1: 532, y1: 236, cx: 536, cy: 230, r: 1.10, n: 48 },
  // Thumb: base (546, 229) -> tip (533, 232)
  { x0: 546, y0: 229, x1: 533, y1: 232, cx: 540, cy: 231, r: 1.45, n: 50 },
];
for (const wf of womanFingers) {
  for (let i = 0; i < wf.n; i++) {
    const t = rand();
    const u = 1 - t;
    const bx = u*u*wf.x0 + 2*u*t*wf.cx + t*t*wf.x1;
    const by = u*u*wf.y0 + 2*u*t*wf.cy + t*t*wf.y1;
    const width = wf.r * (1.0 - t * 0.35);
    const px = bx + (rand() - 0.5) * width * 1.4;
    const py = by + (rand() - 0.5) * width * 1.4;
    const pz = 0.025 + (rand() - 0.5) * 0.004;
    const [rx, ry] = getWomanArmRestPx(px, py);
    const [tx, ty] = getWomanArmTouchPx(px, py);
    const armT = smoothstep(WOMAN_SHOULDER_PX, 514, px);
    addParticle(toWorld(rx, ry, pz), toWorld(tx, ty, pz), 4.5, 0.72 + 0.08 * armT, 0.90 + rand() * 0.22, 0.58 + 0.35 * (1 - t * 0.3));
    stats[4.5]++;
  }
}

// Report exact contact point in world space (where woman index fingertip touches outer petal)
const [contactPxX, contactPxY] = getWomanArmTouchPx(514, 226);
const contactWorld = toWorld(contactPxX, contactPxY, 0.024);
console.log('EXACT CONTACT POINT (index fingertip -> outer petal):', {
  beforeTouchTipPx: [514, 226],
  touchTipPx: [contactPxX, contactPxY],
  contactWorld
});

// =========================================================================
// WRITE BINARY DATASET (love_story.bin)
// =========================================================================
const totalCount = particles.length;
console.log(`\nFINAL TOTAL PARTICLES: ${totalCount}`);
console.log('Final group counts:', stats);

const bufferSize = 8 + totalCount * (3 + 3 + 3 + 1 + 1 + 1 + 1 + 1) * 4;
const buffer = Buffer.alloc(bufferSize);
buffer.write('LOVE', 0, 4, 'ascii');
buffer.writeUInt32LE(totalCount, 4);

let offset = 8;
// 1. posInitial (organic cosmic scatter)
for (let i = 0; i < totalCount; i++) {
  const p = particles[i];
  const ang = p.random * Math.PI * 2;
  const dist = 2.0 + rand() * 2.6;
  buffer.writeFloatLE(p.rest[0] + Math.cos(ang) * dist, offset);
  buffer.writeFloatLE(p.rest[1] + Math.sin(ang) * dist + 0.35, offset + 4);
  buffer.writeFloatLE(p.rest[2] + (rand() - 0.5) * 1.8, offset + 8);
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
for (let i = 0; i < totalCount; i++) { buffer.writeFloatLE(particles[i].partType, offset); offset += 4; }
// 5. revealOrders
for (let i = 0; i < totalCount; i++) { buffer.writeFloatLE(particles[i].revealOrder, offset); offset += 4; }
// 6. sizes
for (let i = 0; i < totalCount; i++) { buffer.writeFloatLE(particles[i].size, offset); offset += 4; }
// 7. colorTs
for (let i = 0; i < totalCount; i++) { buffer.writeFloatLE(particles[i].colorT, offset); offset += 4; }
// 8. randomSeeds
for (let i = 0; i < totalCount; i++) { buffer.writeFloatLE(particles[i].random, offset); offset += 4; }

fs.writeFileSync(OUTPUT_BIN_PATH, buffer);
console.log(`Wrote ${OUTPUT_BIN_PATH} (${(buffer.length / 1024 / 1024).toFixed(2)} MB)`);

// =========================================================================
// RENDER ALL 6 DIAGNOSTIC PREVIEWS (plus ownership color map)
// =========================================================================
function renderPreview(filename, filterFn, mode, xMin, xMax, yMin, yMax, scale = 4) {
  const cw = Math.round((xMax - xMin) * scale);
  const ch = Math.round((yMax - yMin) * scale);
  const png = new PNG({ width: cw, height: ch });
  for (let i = 3; i < png.data.length; i += 4) png.data[i] = 255;

  for (let i = 0; i < totalCount; i++) {
    const p = particles[i];
    if (!filterFn(p)) continue;

    let pos;
    if (mode === 'rest') {
      pos = p.rest;
    } else if (mode === 'beforeTouch') {
      // Man has completed offering (manOffer = 1.0 -> touch pose),
      // Woman is at 0.85 of her reach (clearly separated empty black gap!)
      if (p.partType === 4.5) {
        const wT = 0.84;
        pos = [
          p.rest[0] + (p.touch[0] - p.rest[0]) * wT,
          p.rest[1] + (p.touch[1] - p.rest[1]) * wT,
          p.rest[2] + (p.touch[2] - p.rest[2]) * wT
        ];
      } else {
        pos = p.touch;
      }
    } else if (mode === 'beforeTouchMaster') {
      // Exactly right before the final 5.5px fingertip closure
      if (p.partType === 4.5) {
        const [wx, wy] = toPx(p.touch[0], p.touch[1]);
        const reachT = smoothstep(WOMAN_SHOULDER_PX, 548, wx);
        const origX = wx - WOMAN_CONTACT_SHIFT_X_PX * reachT;
        const origY = wy - WOMAN_CONTACT_SHIFT_Y_PX * reachT;
        pos = toWorld(origX, origY, p.touch[2]);
      } else {
        pos = p.touch;
      }
    } else {
      pos = p.touch;
    }

    const [px, py] = toPx(pos[0], pos[1]);
    const ix = Math.round((px - xMin) * scale);
    const iy = Math.round((py - yMin) * scale);
    if (ix < 0 || ix >= cw || iy < 0 || iy >= ch) continue;

    // Realistic shader-matched colors
    let r, g, b;
    const t = p.colorT;
    if (p.partType < 0.5) {
      r = 160 + 95 * t; g = 6 + 18 * t; b = 14 + 34 * t;
    } else if (p.partType < 1.5) {
      r = 18 + 60 * t; g = 105 + 130 * t; b = 32 + 58 * t;
    } else {
      r = 195 + 60 * t; g = 102 + 88 * t; b = 136 + 80 * t;
    }

    // Soft additive dot (2x2 for clarity at zoom)
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const ox = ix + dx, oy = iy + dy;
        if (ox < 0 || ox >= cw || oy < 0 || oy >= ch) continue;
        const d2 = dx*dx + dy*dy;
        const w = d2 === 0 ? 0.85 : (d2 === 1 ? 0.35 : 0.12);
        const di = (oy * cw + ox) * 4;
        png.data[di] = Math.min(255, png.data[di] + Math.round(r * w * 0.65));
        png.data[di + 1] = Math.min(255, png.data[di + 1] + Math.round(g * w * 0.65));
        png.data[di + 2] = Math.min(255, png.data[di + 2] + Math.round(b * w * 0.65));
      }
    }
  }

  fs.writeFileSync(`${DIAG_DIR}/${filename}`, PNG.sync.write(png));
  console.log(`Saved diagnostic: scratch/${filename}`);
}

// 1. Complete rose alone (petals + stem + leaves & sepals)
renderPreview('diag_1_rose_alone.png', p => p.partType < 1.5, 'touch', 450, 530, 210, 335, 5);
// 2. Man's hand alone
renderPreview('diag_2_man_hand_alone.png', p => p.partType === 2.0, 'touch', 455, 515, 270, 330, 6);
// 3. Woman's hand alone
renderPreview('diag_3_woman_hand_alone.png', p => p.partType === 4.5, 'beforeTouchMaster', 505, 625, 205, 275, 5);
// 4. Man holding complete rose (hand + stem + leaves/sepals + petals)
renderPreview('diag_4_man_holding_rose.png', p => p.partType <= 2.0 || p.partType === 3.5, 'touch', 370, 530, 210, 375, 4);
// 5. Both characters immediately before contact (zoomed on hands + rose)
renderPreview('diag_5_before_contact_zoom.png', () => true, 'beforeTouchMaster', 435, 585, 205, 340, 4);
// 6. Both characters at exact moment of contact (zoomed on hands + rose)
renderPreview('diag_6_at_contact_zoom.png', () => true, 'touch', 435, 585, 205, 340, 4);
// 7. Full-frame rest pose (verify ZERO floating ghost fragments!)
renderPreview('diag_7_full_rest_pose.png', () => true, 'rest', 80, 960, 40, 650, 1);
// 8. Full-frame before-contact pose (compare directly against master reference!)
renderPreview('diag_8_full_before_contact.png', () => true, 'beforeTouchMaster', 80, 960, 40, 650, 1);
