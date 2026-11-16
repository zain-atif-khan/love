import fs from 'fs';
import path from 'path';

// Deterministic PRNG (Mulberry32)
function mulberry32(a) {
  return function() {
    let t = a += 0x6D2B79F5;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20261116);

// Orthonormal frame for 3D segment profiling
function getOrthoFrame(T) {
  const len = Math.hypot(T[0], T[1], T[2]) || 1;
  const tn = [T[0] / len, T[1] / len, T[2] / len];
  let up = [0, 1, 0];
  if (Math.abs(tn[1]) > 0.92) up = [0, 0, 1];
  
  let nx = tn[1] * up[2] - tn[2] * up[1];
  let ny = tn[2] * up[0] - tn[0] * up[2];
  let nz = tn[0] * up[1] - tn[1] * up[0];
  const nLen = Math.hypot(nx, ny, nz) || 1;
  const n = [nx / nLen, ny / nLen, nz / nLen];
  
  const bx = tn[1] * n[2] - tn[2] * n[1];
  const by = tn[2] * n[0] - tn[0] * n[2];
  const bz = tn[0] * n[1] - tn[1] * n[0];
  const b = [bx, by, bz];

  return { t: tn, n, b };
}

const particles = [];

function addP(pRest, pTouch, partType, revealOrder, size, colorT) {
  particles.push({
    rest: pRest,
    touch: pTouch || pRest,
    partType, // 0: Rose flower, 1: Rose stem/leaves, 2: Man hand gripping stem, 3.0: Man body, 3.5: Man offer arm, 4.0: Woman body, 4.5: Woman reach arm/hand, 5: Ambient
    revealOrder: Math.max(0, Math.min(1, revealOrder)),
    size: size || (1.05 + rand() * 0.65),
    colorT: colorT !== undefined ? colorT : rand(),
    random: rand()
  });
}

function addAnatomicalSegment(p1Rest, p2Rest, p1Touch, p2Touch, r1, r2, count, partType, orderMin, orderMax, profileFn) {
  const dirRest = [p2Rest[0] - p1Rest[0], p2Rest[1] - p1Rest[1], p2Rest[2] - p1Rest[2]];
  const dirTouch = [p2Touch[0] - p1Touch[0], p2Touch[1] - p1Touch[1], p2Touch[2] - p1Touch[2]];
  const frameRest = getOrthoFrame(dirRest);
  const frameTouch = getOrthoFrame(dirTouch);

  for (let i = 0; i < count; i++) {
    const t = rand();
    const theta = rand() * Math.PI * 2.0;
    
    const isSurface = rand() > 0.35;
    const radFactor = isSurface ? (0.85 + 0.15 * rand()) : Math.sqrt(rand()) * 0.85;
    
    const baseR = r1 + (r2 - r1) * t;
    const muscleMod = profileFn ? profileFn(t) : 1.0;
    const currentR = baseR * muscleMod * radFactor;

    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);

    const dispRest = [
      (frameRest.n[0] * cosT + frameRest.b[0] * sinT) * currentR,
      (frameRest.n[1] * cosT + frameRest.b[1] * sinT) * currentR,
      (frameRest.n[2] * cosT + frameRest.b[2] * sinT) * currentR
    ];

    const dispTouch = [
      (frameTouch.n[0] * cosT + frameTouch.b[0] * sinT) * currentR,
      (frameTouch.n[1] * cosT + frameTouch.b[1] * sinT) * currentR,
      (frameTouch.n[2] * cosT + frameTouch.b[2] * sinT) * currentR
    ];

    const rest = [
      p1Rest[0] + dirRest[0] * t + dispRest[0],
      p1Rest[1] + dirRest[1] * t + dispRest[1],
      p1Rest[2] + dirRest[2] * t + dispRest[2]
    ];

    const touch = [
      p1Touch[0] + dirTouch[0] * t + dispTouch[0],
      p1Touch[1] + dirTouch[1] * t + dispTouch[1],
      p1Touch[2] + dirTouch[2] * t + dispTouch[2]
    ];

    const order = orderMin + t * (orderMax - orderMin) + (rand() - 0.5) * 0.015;
    addP(rest, touch, partType, order, 1.05 + rand() * 0.55, rand());
  }
}

async function buildScene() {
  console.log('Building Master Proposal Scene with Exact Reference Rose and Realistic Anatomy...');

  // ----------------------------------------------------------------------------------
  // 1. LOAD EXACT MASTER REFERENCE ROSE
  // Sampled from media_1794758824639_8e1331f2.jpg (public/master_rose.bin)
  // ----------------------------------------------------------------------------------
  const masterRoseBuf = fs.readFileSync('public/master_rose.bin');
  const masterCount = masterRoseBuf.readUInt32LE(0);
  console.log(`Loaded ${masterCount} particles from master_rose.bin`);

  let offset = 4;
  offset += masterCount * 3 * 4; // skip posInitial
  const mrPosTarget = new Float32Array(masterRoseBuf.buffer, masterRoseBuf.byteOffset + offset, masterCount * 3);
  offset += masterCount * 3 * 4; // posTarget
  const mrColorRGB = new Float32Array(masterRoseBuf.buffer, masterRoseBuf.byteOffset + offset, masterCount * 3);
  offset += masterCount * 3 * 4; // colorRGB
  const mrDrawOrders = new Float32Array(masterRoseBuf.buffer, masterRoseBuf.byteOffset + offset, masterCount);
  offset += masterCount * 4; // drawOrders
  const mrSizes = new Float32Array(masterRoseBuf.buffer, masterRoseBuf.byteOffset + offset, masterCount);
  offset += masterCount * 4; // sizes
  const mrRandomSeeds = new Float32Array(masterRoseBuf.buffer, masterRoseBuf.byteOffset + offset, masterCount);
  offset += masterCount * 4; // randomSeeds
  const mrIsFlower = new Float32Array(masterRoseBuf.buffer, masterRoseBuf.byteOffset + offset, masterCount);

  // Proportions of the Rose in the Proposal Scene:
  // Scale factor S = 0.245 brings the master rose to:
  // - Flower head width: ~0.52 units (prominent, majestic, fully open)
  // - Flower head height: ~0.38 units
  // - Stem length: ~0.34 units
  // - Grip point on stem: y = -0.85 in master coordinates
  const ROSE_SCALE = 0.245;

  // Master rose stem grip point in local coordinates:
  const GRIP_LOCAL_X = -0.125 * ROSE_SCALE;
  const GRIP_LOCAL_Y = -0.850 * ROSE_SCALE;
  const GRIP_LOCAL_Z = 0.000;

  // Desired grip point in Man's hand (Rest Pose & Offer Pose):
  // In rest pose: Hand is at [-0.10, -0.20, 0.02]
  // In offer pose: Hand extends to [-0.02, -0.14, 0.02]
  const MAN_HAND_REST = [-0.10, -0.20, 0.02];
  const MAN_HAND_TOUCH = [-0.02, -0.14, 0.02];

  const ROSE_OFFSET_REST = [
    MAN_HAND_REST[0] - GRIP_LOCAL_X,
    MAN_HAND_REST[1] - GRIP_LOCAL_Y,
    MAN_HAND_REST[2] - GRIP_LOCAL_Z
  ];

  const ROSE_OFFSET_TOUCH = [
    MAN_HAND_TOUCH[0] - GRIP_LOCAL_X,
    MAN_HAND_TOUCH[1] - GRIP_LOCAL_Y,
    MAN_HAND_TOUCH[2] - GRIP_LOCAL_Z
  ];

  // Offer arm displacement
  const OFFER_DX = MAN_HAND_TOUCH[0] - MAN_HAND_REST[0]; // +0.08
  const OFFER_DY = MAN_HAND_TOUCH[1] - MAN_HAND_REST[1]; // +0.06
  const OFFER_DZ = MAN_HAND_TOUCH[2] - MAN_HAND_REST[2]; // 0.00

  // Subsample master rose for clean performance & density (~36,000 particles)
  // Keep 2 out of every 3 particles
  let roseCountAdded = 0;
  let maxOuterPetalX = -999;
  let outerPetalY = 0;
  let outerPetalZ = 0;

  for (let i = 0; i < masterCount; i++) {
    // Retain 68% of particles for crisp density
    if (rand() > 0.68) continue;

    const lx = mrPosTarget[i * 3 + 0] * ROSE_SCALE;
    const ly = mrPosTarget[i * 3 + 1] * ROSE_SCALE;
    const lz = mrPosTarget[i * 3 + 2] * ROSE_SCALE;

    const restX = ROSE_OFFSET_REST[0] + lx;
    const restY = ROSE_OFFSET_REST[1] + ly;
    const restZ = ROSE_OFFSET_REST[2] + lz;

    const touchX = ROSE_OFFSET_TOUCH[0] + lx;
    const touchY = ROSE_OFFSET_TOUCH[1] + ly;
    const touchZ = ROSE_OFFSET_TOUCH[2] + lz;

    const isFl = mrIsFlower[i] > 0.5;
    const partType = isFl ? 0 : 1; // 0 = Flower petals, 1 = Stem, sepals & leaves

    // Reveal order: Stem forms first (0.00 - 0.05), calyx (0.05 - 0.08), outer petals (0.08 - 0.14), inner bud (0.14 - 0.18)
    const drawOrd = mrDrawOrders[i] * 0.18;

    // Track outer right petal for exact contact
    if (isFl && touchX > maxOuterPetalX && touchY > 0.18 && touchY < 0.32) {
      maxOuterPetalX = touchX;
      outerPetalY = touchY;
      outerPetalZ = touchZ;
    }

    // Color parameter:
    // For flower: map red brightness
    // For stem/leaves: map green luminance
    const cr = mrColorRGB[i * 3 + 0];
    const cg = mrColorRGB[i * 3 + 1];
    const cb = mrColorRGB[i * 3 + 2];
    const colorVal = isFl ? Math.min(1.0, cr * 1.1) : Math.min(1.0, cg * 1.15);

    addP(
      [restX, restY, restZ],
      [touchX, touchY, touchZ],
      partType,
      drawOrd,
      mrSizes[i] * 1.15,
      colorVal
    );
    roseCountAdded++;
  }

  console.log(`Added ${roseCountAdded} master rose particles. Outer petal contact point: [${maxOuterPetalX.toFixed(3)}, ${outerPetalY.toFixed(3)}, ${outerPetalZ.toFixed(3)}]`);

  const CONTACT_POINT = [maxOuterPetalX, outerPetalY, outerPetalZ];

  // ----------------------------------------------------------------------------------
  // 2. THE MAN'S HAND GRIPPING THE STEM (partType = 2)
  // Visibly wraps around the rose stem at y = -0.15 to -0.25 (Rest) and y = -0.09 to -0.19 (Touch)
  // ----------------------------------------------------------------------------------
  const gripCenterRest = MAN_HAND_REST;
  const gripCenterTouch = MAN_HAND_TOUCH;
  const STEM_RADIUS = 0.013;

  // Palm and wrist connection
  for (let i = 0; i < 2200; i++) {
    const u = rand(); // from wrist to palm base
    const v = rand(); // palm width
    const w = (rand() - 0.5) * 2.0;

    const px = gripCenterRest[0] - 0.02 - u * 0.065 + (rand() - 0.5) * 0.012;
    const py = gripCenterRest[1] - 0.02 - v * 0.065 + (rand() - 0.5) * 0.012;
    const pz = gripCenterRest[2] - 0.01 + w * 0.028 + (rand() - 0.5) * 0.010;

    addP(
      [px, py, pz],
      [px + OFFER_DX, py + OFFER_DY, pz + OFFER_DZ],
      2,
      0.20 + u * 0.04,
      1.10,
      rand()
    );
  }

  // 4 Wrapped Fingers around the Stem (Index, Middle, Ring, Pinky)
  // Each finger curls from behind the stem, around the front (+X), and clamps the stem
  const manFingers = [
    { dy: +0.020, r: STEM_RADIUS + 0.012, count: 520, order: 0.23 }, // Index finger
    { dy: -0.005, r: STEM_RADIUS + 0.013, count: 540, order: 0.25 }, // Middle finger
    { dy: -0.030, r: STEM_RADIUS + 0.012, count: 500, order: 0.27 }, // Ring finger
    { dy: -0.055, r: STEM_RADIUS + 0.010, count: 460, order: 0.29 }  // Pinky finger
  ];

  manFingers.forEach(f => {
    for (let i = 0; i < f.count; i++) {
      const t = rand();
      // Curl angle: from back of stem (phi = -0.4*PI) across front (+X) to inside (phi = 1.35*PI)
      const phi = -0.35 * Math.PI + t * 1.50 * Math.PI;
      const fx = gripCenterRest[0] + Math.cos(phi) * f.r;
      const fy = gripCenterRest[1] + f.dy + (rand() - 0.5) * 0.008;
      const fz = gripCenterRest[2] + Math.sin(phi) * f.r;

      addP(
        [fx, fy, fz],
        [fx + OFFER_DX, fy + OFFER_DY, fz + OFFER_DZ],
        2,
        f.order + rand() * 0.02,
        1.10,
        rand()
      );
    }
  });

  // Opposing Thumb pressing against the back-side of the stem
  for (let i = 0; i < 700; i++) {
    const t = rand();
    const tx = gripCenterRest[0] - 0.035 + t * 0.030 + (rand() - 0.5) * 0.008;
    const ty = gripCenterRest[1] - 0.030 + t * 0.045 + (rand() - 0.5) * 0.008;
    const tz = gripCenterRest[2] + 0.020 - t * 0.018 + (rand() - 0.5) * 0.008;

    addP(
      [tx, ty, tz],
      [tx + OFFER_DX, ty + OFFER_DY, tz + OFFER_DZ],
      2,
      0.24 + rand() * 0.03,
      1.12,
      rand()
    );
  }

  // ----------------------------------------------------------------------------------
  // 3. THE KNEELING MAN (partType = 3.0 for body/legs, 3.5 for offering arm)
  // ----------------------------------------------------------------------------------
  const manHeadCenter = [-0.94, 0.28, 0.0];

  // Head Oval
  for (let i = 0; i < 2400; i++) {
    const theta = rand() * Math.PI * 2.0;
    const phi = Math.acos(2.0 * rand() - 1.0);
    const rad = Math.cbrt(rand());
    const hx = manHeadCenter[0] + Math.sin(phi) * Math.cos(theta) * 0.11 * rad;
    const hy = manHeadCenter[1] + Math.cos(phi) * 0.13 * rad;
    const hz = manHeadCenter[2] + Math.sin(phi) * Math.sin(theta) * 0.09 * rad;
    addP([hx, hy, hz], [hx, hy, hz], 3.0, 0.32 + rand() * 0.05, 1.05 + rand() * 0.45, rand());
  }

  // Facial Profile facing right (+X toward woman)
  for (let i = 0; i < 1100; i++) {
    const t = rand();
    const y = 0.39 - t * 0.24;
    let x = -0.83;
    if (t > 0.28 && t < 0.56) {
      x += 0.042 * Math.sin((t - 0.28) / 0.28 * Math.PI); // Nose
    } else if (t >= 0.56 && t < 0.74) {
      x += 0.020 * Math.sin((t - 0.56) / 0.18 * Math.PI); // Lips
    } else if (t >= 0.74) {
      x += 0.035 * Math.sin((t - 0.74) / 0.26 * Math.PI); // Chin
    }
    const z = (rand() - 0.5) * 0.08;
    addP([x + (rand() - 0.5) * 0.010, y, z], [x + (rand() - 0.5) * 0.010, y, z], 3.0, 0.33 + rand() * 0.04, 1.10, rand());
  }

  // Styled Wavy Hair
  for (let i = 0; i < 2200; i++) {
    const theta = rand() * Math.PI * 2.0;
    const phi = rand() * Math.PI * 0.62;
    const rad = 0.115 + rand() * 0.035;
    const wave = Math.sin(theta * 6.0) * 0.012;
    const hx = manHeadCenter[0] + Math.sin(phi) * Math.cos(theta) * (rad + wave);
    const hy = manHeadCenter[1] + Math.cos(phi) * (rad * 1.18 + wave);
    const hz = manHeadCenter[2] + Math.sin(phi) * Math.sin(theta) * rad;
    if (hx < -0.85 || hy > 0.32) {
      addP([hx, hy, hz], [hx, hy, hz], 3.0, 0.34 + rand() * 0.05, 1.12, rand());
    }
  }

  // Neck
  addAnatomicalSegment(
    [-0.93, 0.17, 0.0], [-0.93, 0.05, 0.0],
    [-0.93, 0.17, 0.0], [-0.93, 0.05, 0.0],
    0.050, 0.058, 800, 3.0, 0.36, 0.40
  );

  // Torso / Suit Jacket
  const manTorsoTop = [-0.93, 0.05, 0.0];
  const manWaist = [-0.94, -0.48, 0.0];
  for (let i = 0; i < 4800; i++) {
    const t = rand();
    const angle = rand() * Math.PI * 2.0;
    const spineArch = 0.03 * Math.sin(t * Math.PI);
    const rx = (0.11 - t * 0.025) * (0.8 + 0.2 * Math.sqrt(rand()));
    const rz = (0.15 - t * 0.030) * (0.8 + 0.2 * Math.sqrt(rand()));
    const tx = manTorsoTop[0] + (manWaist[0] - manTorsoTop[0]) * t + spineArch + Math.cos(angle) * rx;
    const ty = manTorsoTop[1] + (manWaist[1] - manTorsoTop[1]) * t;
    const tz = manTorsoTop[2] + Math.sin(angle) * rz;
    const isLapel = Math.abs(tz) < 0.035 && tx > (manTorsoTop[0] + 0.05);
    addP([tx, ty, tz], [tx, ty, tz], 3.0, 0.38 + t * 0.08 + rand() * 0.02, isLapel ? 1.25 : 1.05, rand());
  }

  // Left Arm (Resting on left knee)
  const manLShoulder = [-0.94, 0.02, -0.15];
  const manLElbow = [-0.72, -0.32, -0.19];
  const manLHand = [-0.46, -0.74, -0.11];
  addAnatomicalSegment(
    manLShoulder, manLElbow, manLShoulder, manLElbow,
    0.055, 0.046, 1200, 3.0, 0.42, 0.46,
    (t) => 1.0 + 0.14 * Math.sin(t * Math.PI)
  );
  addAnatomicalSegment(
    manLElbow, manLHand, manLElbow, manLHand,
    0.046, 0.036, 1100, 3.0, 0.46, 0.50,
    (t) => 1.0 + 0.12 * Math.sin(t * Math.PI)
  );
  for (let i = 0; i < 450; i++) {
    const hx = manLHand[0] + (rand() - 0.5) * 0.06;
    const hy = manLHand[1] + (rand() - 0.5) * 0.035;
    const hz = manLHand[2] + (rand() - 0.5) * 0.045;
    addP([hx, hy, hz], [hx, hy, hz], 3.0, 0.49 + rand() * 0.02, 1.10, rand());
  }

  // Right Arm (Offering Arm holding the Rose — partType = 3.5)
  const manRShoulder = [-0.80, 0.02, 0.12];
  const manRElbowRest = [-0.52, -0.22, 0.10];
  const manRWristRest = [-0.18, -0.22, 0.03];

  const manRElbowTouch = [-0.38, -0.14, 0.08];
  const manRWristTouch = [-0.10, -0.14, 0.03];

  addAnatomicalSegment(
    manRShoulder, manRElbowRest, manRShoulder, manRElbowTouch,
    0.056, 0.048, 1400, 3.5, 0.28, 0.33,
    (t) => 1.0 + 0.15 * Math.sin(t * Math.PI)
  );
  addAnatomicalSegment(
    manRElbowRest, manRWristRest, manRElbowTouch, manRWristTouch,
    0.048, 0.038, 1350, 3.5, 0.31, 0.36,
    (t) => 1.0 + 0.12 * Math.sin(t * Math.PI)
  );

  // Kneeling Leg (Right leg bent back along floor)
  const manRHip = [-0.94, -0.50, 0.08];
  const manRKnee = [-0.98, -1.45, 0.08];
  const manRAnkle = [-1.38, -1.46, 0.08];
  const manRToe = [-1.48, -1.50, 0.08];
  addAnatomicalSegment(manRHip, manRKnee, manRHip, manRKnee, 0.090, 0.072, 2400, 3.0, 0.48, 0.53, (t) => 1.0 + 0.16 * Math.sin(t * Math.PI));
  addAnatomicalSegment(manRKnee, manRAnkle, manRKnee, manRAnkle, 0.072, 0.055, 1800, 3.0, 0.52, 0.56, (t) => 1.0 + 0.12 * Math.sin(t * Math.PI));
  for (let i = 0; i < 800; i++) {
    const t = rand();
    const sx = manRAnkle[0] + (manRToe[0] - manRAnkle[0]) * t + (rand() - 0.5) * 0.030;
    const sy = -1.45 - t * 0.05 + (rand() - 0.5) * 0.022;
    const sz = manRAnkle[2] + (rand() - 0.5) * 0.040;
    addP([sx, sy, sz], [sx, sy, sz], 3.0, 0.55 + rand() * 0.03, 1.12, rand());
  }

  // Upright Bent Leg (Left leg knee up at 90 deg)
  const manLHip = [-0.90, -0.50, -0.08];
  const manLKnee = [-0.46, -0.84, -0.10];
  const manLAnkle = [-0.46, -1.45, -0.10];
  const manLToe = [-0.22, -1.48, -0.10];
  addAnatomicalSegment(manLHip, manLKnee, manLHip, manLKnee, 0.090, 0.072, 2300, 3.0, 0.46, 0.51, (t) => 1.0 + 0.16 * Math.sin(t * Math.PI));
  addAnatomicalSegment(manLKnee, manLAnkle, manLKnee, manLAnkle, 0.072, 0.055, 2000, 3.0, 0.50, 0.54, (t) => 1.0 + 0.14 * Math.sin(t * Math.PI));
  for (let i = 0; i < 850; i++) {
    const t = rand();
    const sx = manLAnkle[0] + (manLToe[0] - manLAnkle[0]) * t + (rand() - 0.5) * 0.030;
    const sy = -1.46 - rand() * 0.040;
    const sz = manLAnkle[2] + (rand() - 0.5) * 0.040;
    addP([sx, sy, sz], [sx, sy, sz], 3.0, 0.53 + rand() * 0.03, 1.15, rand());
  }

  // ----------------------------------------------------------------------------------
  // 4. THE STANDING WOMAN (partType = 4.0 for body/gown, 4.5 for reaching arm & hand)
  // ----------------------------------------------------------------------------------
  const girlHeadCenter = [0.92, 0.58, 0.0];

  // Head Oval
  for (let i = 0; i < 2200; i++) {
    const theta = rand() * Math.PI * 2.0;
    const phi = Math.acos(2.0 * rand() - 1.0);
    const rad = Math.cbrt(rand());
    const hx = girlHeadCenter[0] + Math.sin(phi) * Math.cos(theta) * 0.10 * rad;
    const hy = girlHeadCenter[1] + Math.cos(phi) * 0.13 * rad;
    const hz = girlHeadCenter[2] + Math.sin(phi) * Math.sin(theta) * 0.09 * rad;
    addP([hx, hy, hz], [hx, hy, hz], 4.0, 0.60 + rand() * 0.05, 1.05 + rand() * 0.45, rand());
  }

  // Facial Profile facing left (-X toward man)
  for (let i = 0; i < 1200; i++) {
    const t = rand();
    const y = 0.68 - t * 0.23;
    let x = 0.82;
    if (t > 0.26 && t < 0.55) {
      x -= 0.038 * Math.sin((t - 0.26) / 0.29 * Math.PI); // Nose
    } else if (t >= 0.55 && t < 0.75) {
      x -= 0.020 * Math.sin((t - 0.55) / 0.20 * Math.PI); // Lips
    } else if (t >= 0.75) {
      x -= 0.024 * Math.sin((t - 0.75) / 0.25 * Math.PI); // Chin
    }
    const z = (rand() - 0.5) * 0.075;
    addP([x + (rand() - 0.5) * 0.009, y, z], [x + (rand() - 0.5) * 0.009, y, z], 4.0, 0.61 + rand() * 0.04, 1.08, rand());
  }

  // Cascading Hair
  for (let i = 0; i < 3400; i++) {
    const t = rand();
    const wave = Math.sin(t * 8.0) * 0.030 + Math.cos(t * 14.0) * 0.010;
    const hx = 0.94 + t * 0.08 + wave + (rand() - 0.5) * 0.032;
    const hy = 0.62 - t * 0.65 + (rand() - 0.5) * 0.022;
    const hz = (rand() - 0.5) * 0.16;
    addP([hx, hy, hz], [hx, hy, hz], 4.0, 0.62 + t * 0.08 + rand() * 0.03, 1.05 + rand() * 0.45, rand());
  }

  // Neck
  addAnatomicalSegment(
    [0.91, 0.45, 0.0], [0.91, 0.30, 0.0],
    [0.91, 0.45, 0.0], [0.91, 0.30, 0.0],
    0.040, 0.048, 800, 4.0, 0.64, 0.68
  );

  // Bodice & Waist
  const girlShoulders = [0.91, 0.30, 0.0];
  const girlWaist = [0.92, -0.05, 0.0];
  for (let i = 0; i < 4000; i++) {
    const t = rand();
    const angle = rand() * Math.PI * 2.0;
    const rx = (0.125 - t * 0.035) * (0.8 + 0.2 * Math.sqrt(rand()));
    const rz = (0.145 - t * 0.040) * (0.8 + 0.2 * Math.sqrt(rand()));
    const bx = girlShoulders[0] + (girlWaist[0] - girlShoulders[0]) * t + Math.cos(angle) * rx;
    const by = girlShoulders[1] + (girlWaist[1] - girlShoulders[1]) * t;
    const bz = girlShoulders[2] + Math.sin(angle) * rz;
    addP([bx, by, bz], [bx, by, bz], 4.0, 0.66 + t * 0.07 + rand() * 0.03, 1.12, rand());
  }

  // Sweeping Ballgown
  for (let i = 0; i < 11500; i++) {
    const t = rand();
    const angle = rand() * Math.PI * 2.0;
    const baseR = 0.09 + Math.pow(t, 1.15) * 0.38;
    const ripples = 1.0 + 0.16 * Math.sin(angle * 12.0 + t * 3.0) + 0.08 * Math.cos(angle * 6.0);
    const r = baseR * ripples * (0.85 + 0.15 * Math.sqrt(rand()));
    const gx = 0.92 + Math.cos(angle) * r * 0.95;
    const gy = -0.05 - t * 1.45;
    const gz = Math.sin(angle) * r;
    addP([gx, gy, gz], [gx, gy, gz], 4.0, 0.68 + t * 0.16 + rand() * 0.04, 1.15 + rand() * 0.5, rand());
  }

  // Left Arm (Relaxed at side)
  const girlLShoulder = [0.91, 0.30, -0.13];
  const girlLElbow = [0.93, 0.04, -0.15];
  const girlLHand = [0.91, -0.24, -0.12];
  addAnatomicalSegment(girlLShoulder, girlLElbow, girlLShoulder, girlLElbow, 0.040, 0.036, 1000, 4.0, 0.70, 0.75, (t) => 1.0 + 0.12 * Math.sin(t * Math.PI));
  addAnatomicalSegment(girlLElbow, girlLHand, girlLElbow, girlLHand, 0.036, 0.028, 950, 4.0, 0.74, 0.78, (t) => 1.0 + 0.10 * Math.sin(t * Math.PI));
  for (let i = 0; i < 400; i++) {
    const hx = girlLHand[0] + (rand() - 0.5) * 0.04;
    const hy = girlLHand[1] + (rand() - 0.5) * 0.045;
    const hz = girlLHand[2] + (rand() - 0.5) * 0.04;
    addP([hx, hy, hz], [hx, hy, hz], 4.0, 0.77 + rand() * 0.03, 1.08, rand());
  }

  // ----------------------------------------------------------------------------------
  // 5. RECONSTRUCTED REACHING ARM & REALISTIC 5-FINGER HAND (partType = 4.5)
  // ----------------------------------------------------------------------------------
  const girlRShoulder = [0.85, 0.30, 0.12];

  // Natural resting pose: arm hangs gracefully down along her gown
  const girlRElbowRest = [0.88, 0.02, 0.10];
  const girlRWristRest = [0.84, -0.24, 0.08];

  // Reaching pose: arm extends forward gracefully to meet rose
  const girlRElbowTouch = [0.64, 0.18, 0.08];
  const girlRWristTouch = [0.44, 0.22, 0.04];

  // Upper arm & forearm
  addAnatomicalSegment(
    girlRShoulder, girlRElbowRest, girlRShoulder, girlRElbowTouch,
    0.044, 0.038, 1400, 4.5, 0.70, 0.76,
    (t) => 1.0 + 0.14 * Math.sin(t * Math.PI)
  );
  addAnatomicalSegment(
    girlRElbowRest, girlRWristRest, girlRElbowTouch, girlRWristTouch,
    0.038, 0.028, 1350, 4.5, 0.74, 0.80,
    (t) => 1.0 + 0.12 * Math.sin(t * Math.PI)
  );

  // Palm of Woman's Hand
  // Connects smoothly to wrist and broadens toward knuckle arch
  const knuckleCenterRest = [0.825, -0.30, 0.07];
  const knuckleCenterTouch = [0.380, 0.23, 0.03];

  for (let i = 0; i < 1500; i++) {
    const u = rand(); // from wrist to knuckle line
    const v = (rand() - 0.5) * 2.0; // palm breadth
    const thickness = (rand() - 0.5) * 0.016;

    const palmWidth = 0.020 + u * 0.016;

    // Rest pose
    const rx = girlRWristRest[0] + (knuckleCenterRest[0] - girlRWristRest[0]) * u + (rand() - 0.5) * 0.006;
    const ry = girlRWristRest[1] + (knuckleCenterRest[1] - girlRWristRest[1]) * u;
    const rz = girlRWristRest[2] + v * palmWidth + thickness;

    // Touch pose
    const tx = girlRWristTouch[0] + (knuckleCenterTouch[0] - girlRWristTouch[0]) * u + (rand() - 0.5) * 0.006;
    const ty = girlRWristTouch[1] + (knuckleCenterTouch[1] - girlRWristTouch[1]) * u;
    const tz = girlRWristTouch[2] + v * palmWidth + thickness;

    addP([rx, ry, rz], [tx, ty, tz], 4.5, 0.78 + u * 0.03, 1.10, rand());
  }

  // FIVE ARTICULATED FINGERS WITH NATURAL HUMAN ANATOMY
  // 1. THUMB: naturally abducted at base of palm
  const thumbRestBase = [0.835, -0.26, 0.09];
  const thumbRestTip = [0.810, -0.31, 0.08];
  const thumbTouchBase = [0.415, 0.20, 0.05];
  const thumbTouchTip = [0.365, 0.17, 0.04];
  addAnatomicalSegment(thumbRestBase, thumbRestTip, thumbTouchBase, thumbTouchTip, 0.012, 0.008, 480, 4.5, 0.80, 0.83);

  // 2. INDEX FINGER (The touching finger): Extends forward directly to outer petal
  // Contact point on rose is CONTACT_POINT: [maxOuterPetalX, outerPetalY, outerPetalZ]
  const indexRestMCP = [0.825, -0.30, 0.08];
  const indexRestPIP = [0.815, -0.34, 0.075];
  const indexRestTip = [0.805, -0.38, 0.07];

  const indexTouchMCP = [0.380, 0.242, 0.035];
  const indexTouchPIP = [0.335, 0.244, 0.028];
  const indexTouchTip = CONTACT_POINT; // Exactly touches the outer petal!

  addAnatomicalSegment(indexRestMCP, indexRestPIP, indexTouchMCP, indexTouchPIP, 0.010, 0.008, 450, 4.5, 0.81, 0.84);
  addAnatomicalSegment(indexRestPIP, indexRestTip, indexTouchPIP, indexTouchTip, 0.008, 0.006, 550, 4.5, 0.84, 0.87);

  // 3. MIDDLE FINGER: Slightly curled, resting just behind index finger (no contact)
  const midRestMCP = [0.825, -0.30, 0.065];
  const midRestTip = [0.810, -0.385, 0.060];
  const midTouchMCP = [0.380, 0.230, 0.022];
  const midTouchTip = [0.315, 0.225, 0.016];
  addAnatomicalSegment(midRestMCP, midRestTip, midTouchMCP, midTouchTip, 0.010, 0.007, 750, 4.5, 0.82, 0.86);

  // 4. RING FINGER: Curled inward gracefully
  const ringRestMCP = [0.828, -0.30, 0.052];
  const ringRestTip = [0.815, -0.375, 0.050];
  const ringTouchMCP = [0.385, 0.218, 0.012];
  const ringTouchTip = [0.330, 0.210, 0.008];
  addAnatomicalSegment(ringRestMCP, ringRestTip, ringTouchMCP, ringTouchTip, 0.009, 0.0065, 650, 4.5, 0.83, 0.87);

  // 5. PINKY FINGER: Delicate, curled inward toward palm
  const pinkyRestMCP = [0.830, -0.30, 0.040];
  const pinkyRestTip = [0.820, -0.360, 0.038];
  const pinkyTouchMCP = [0.390, 0.205, 0.002];
  const pinkyTouchTip = [0.345, 0.198, 0.000];
  addAnatomicalSegment(pinkyRestMCP, pinkyRestTip, pinkyTouchMCP, pinkyTouchTip, 0.008, 0.0055, 550, 4.5, 0.84, 0.88);

  // Shoes beneath gown
  for (let i = 0; i < 550; i++) {
    const fx = 0.90 + (rand() - 0.5) * 0.075;
    const fy = -1.52 + (rand() - 0.5) * 0.02;
    const fz = (rand() - 0.5) * 0.075;
    addP([fx, fy, fz], [fx, fy, fz], 4.0, 0.88 + rand() * 0.03, 1.10, rand());
  }

  // ----------------------------------------------------------------------------------
  // 6. AMBIENT STARDUST (partType = 5)
  // ----------------------------------------------------------------------------------
  for (let i = 0; i < 2800; i++) {
    const theta = rand() * Math.PI * 2.0;
    const rad = 0.35 + rand() * 2.2;
    const ax = Math.cos(theta) * rad * 1.15;
    const ay = -0.35 + Math.sin(theta) * rad * 0.85;
    const az = (rand() - 0.5) * 1.5;
    addP([ax, ay, az], [ax, ay, az], 5.0, rand() * 0.85, 0.7 + rand() * 0.6, rand());
  }

  console.log(`Total particles in master proposal scene: ${particles.length}`);

  // ----------------------------------------------------------------------------------
  // 7. WRITE TO BINARY FILE (public/love_story.bin)
  // ----------------------------------------------------------------------------------
  const count = particles.length;
  const posInitial = new Float32Array(count * 3);
  const posRest = new Float32Array(count * 3);
  const posTouch = new Float32Array(count * 3);
  const partTypes = new Float32Array(count);
  const revealOrders = new Float32Array(count);
  const sizes = new Float32Array(count);
  const colorTs = new Float32Array(count);
  const randomSeeds = new Float32Array(count);

  particles.forEach((p, i) => {
    const i3 = i * 3;
    const radiusInit = 2.0 + rand() * 4.0;
    const thetaInit = rand() * Math.PI * 2.0;
    const phiInit = (rand() - 0.5) * Math.PI;
    posInitial[i3] = Math.cos(phiInit) * Math.cos(thetaInit) * radiusInit;
    posInitial[i3 + 1] = Math.sin(phiInit) * radiusInit;
    posInitial[i3 + 2] = Math.cos(phiInit) * Math.sin(thetaInit) * radiusInit * 0.7;

    posRest[i3] = p.rest[0];
    posRest[i3 + 1] = p.rest[1];
    posRest[i3 + 2] = p.rest[2];

    posTouch[i3] = p.touch[0];
    posTouch[i3 + 1] = p.touch[1];
    posTouch[i3 + 2] = p.touch[2];

    partTypes[i] = p.partType;
    revealOrders[i] = p.revealOrder;
    sizes[i] = p.size;
    colorTs[i] = p.colorT;
    randomSeeds[i] = p.random;
  });

  const totalBytes = 8 + count * 4 * (3 + 3 + 3 + 1 + 1 + 1 + 1 + 1);
  const buffer = Buffer.alloc(totalBytes);

  buffer.write('LOVE', 0, 4, 'ascii');
  buffer.writeUInt32LE(count, 4);

  let outOffset = 8;
  const writeFloatArray = (f32Arr) => {
    const byteLen = f32Arr.length * 4;
    Buffer.from(f32Arr.buffer).copy(buffer, outOffset, 0, byteLen);
    outOffset += byteLen;
  };

  writeFloatArray(posInitial);
  writeFloatArray(posRest);
  writeFloatArray(posTouch);
  writeFloatArray(partTypes);
  writeFloatArray(revealOrders);
  writeFloatArray(sizes);
  writeFloatArray(colorTs);
  writeFloatArray(randomSeeds);

  const outPath = path.resolve('public', 'love_story.bin');
  fs.writeFileSync(outPath, buffer);
  console.log(`SUCCESS: Generated love_story.bin (${(totalBytes / (1024*1024)).toFixed(2)} MB, ${count} particles)`);
  console.log(`Saved exact contact point to config: [${CONTACT_POINT.join(', ')}]`);
}

buildScene().catch(console.error);
