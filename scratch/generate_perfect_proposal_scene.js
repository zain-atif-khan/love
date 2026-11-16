import { spawn } from 'child_process';
import http from 'http';
import fs from 'fs';
import path from 'path';

function findChrome() {
  const paths = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    process.env.LOCALAPPDATA + '\\Google\\Chrome\\Application\\chrome.exe'
  ];
  for (const p of paths) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

const chromePath = findChrome();
const port = 9382;
const chromeProc = spawn(chromePath, [
  `--remote-debugging-port=${port}`,
  '--headless=new',
  '--disable-gpu',
  '--no-sandbox',
  'about:blank'
]);

function getJSON(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); } catch (e) { reject(e); }
      });
    }).on('error', reject);
  });
}

async function waitForWS() {
  for (let i = 0; i < 40; i++) {
    try {
      const list = await getJSON(`http://127.0.0.1:${port}/json/list`);
      if (list && list.length > 0 && list[0].webSocketDebuggerUrl) {
        return list[0].webSocketDebuggerUrl;
      }
    } catch (e) {}
    await new Promise(r => setTimeout(r, 200));
  }
  throw new Error('CDP target not ready');
}

setTimeout(async () => {
  try {
    const wsUrl = await waitForWS();
    const ws = new WebSocket(wsUrl);
    await new Promise(r => ws.onopen = r);
    let id = 1;
    const send = (method, params = {}) => new Promise(res => {
      const i = id++;
      const handler = (ev) => {
        const m = JSON.parse(ev.data);
        if (m.id === i) { ws.removeEventListener('message', handler); res(m.result); }
      };
      ws.addEventListener('message', handler);
      ws.send(JSON.stringify({ id: i, method, params }));
    });

    const refPath = 'C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/.user_uploaded/media_1794790246516_e780bb5a.jpg';
    const b64 = fs.readFileSync(refPath).toString('base64');

    console.log('Extracting body particles from master image (excluding rose and hands)...');
    const res = await send('Runtime.evaluate', {
      expression: `
        new Promise(resolve => {
          const img = new Image();
          img.onload = () => {
            const w = img.width;   // 1024
            const h = img.height;  // 682
            const cvs = document.createElement('canvas');
            cvs.width = w; cvs.height = h;
            const ctx = cvs.getContext('2d');
            ctx.drawImage(img, 0, 0);
            const imgData = ctx.getImageData(0, 0, w, h).data;

            const scale = 260.0;
            const originX = 512.0;
            const originY = 633.0;

            const particles = [];
            let seed = 424242;
            function rand() {
              seed = (seed * 16807) % 2147483647;
              return (seed - 1) / 2147483646;
            }

            for (let y = 0; y < h; y++) {
              for (let x = 0; x < w; x++) {
                const idx = (y * w + x) * 4;
                const r = imgData[idx];
                const g = imgData[idx + 1];
                const b = imgData[idx + 2];
                const bri = (r + g + b) / 3;

                if (bri < 14) continue;

                // STRICTLY EXCLUDE:
                // 1. Rose bloom, stem & leaves: px 445..510, py 205..335
                // 2. Woman's hand region: px 500..560, py 215..255
                // 3. Man's gripping hand: px 450..495, py 285..330
                // These are replaced by fully articulated 3D geometry!
                if (x >= 445 && x <= 512 && y >= 205 && y <= 335) continue;
                if (x >= 500 && x <= 560 && y >= 215 && y <= 255) continue;

                let numSamples = 1;
                if (bri > 155) numSamples = 2;
                else if (bri < 26 && rand() > 0.55) continue;

                for (let s = 0; s < numSamples; s++) {
                  const jx = (s === 0) ? 0 : (rand() - 0.5) * 0.75;
                  const jy = (s === 0) ? 0 : (rand() - 0.5) * 0.75;
                  const px = x + jx;
                  const py = y + jy;

                  const worldX = (px - originX) / scale;
                  const worldY = (originY - py) / scale;

                  let partType = 3.0; // Default man
                  let z = (rand() - 0.5) * 0.16;
                  let revealOrder = 0.5;

                  // Woman's upper reaching arm (shoulder down to mid-forearm)
                  if (px >= 555 && px <= 635 && py >= 195 && py <= 255) {
                    partType = 4.5;
                    z = (rand() - 0.5) * 0.08;
                    revealOrder = 0.65 + 0.14 * ((635.0 - px) / 80.0);
                  }
                  // Man's offering right arm (shoulder to forearm)
                  else if (px >= 325 && px <= 455 && py >= 255 && py <= 380 && (py - 0.65 * px > 15 || px > 375)) {
                    partType = 3.5;
                    z = (rand() - 0.5) * 0.12;
                    revealOrder = 0.34 + 0.12 * ((px - 325) / 130.0);
                  }
                  // Kneeling Man Body
                  else if (px < 485) {
                    partType = 3.0;
                    z = (rand() - 0.5) * 0.18;
                    revealOrder = 0.36 + 0.22 * ((py - 170) / 460.0);
                  }
                  // Standing Woman Body & Flowing Ballgown
                  else {
                    partType = 4.0;
                    if (py > 275) {
                      const skirtLeft = 520.0 + (py - 275) * (500.0 - 520.0) / 358.0;
                      const skirtRight = 680.0 + (py - 275) * (930.0 - 680.0) / 358.0;
                      const skirtMid = (skirtLeft + skirtRight) * 0.5;
                      const skirtRadius = (skirtRight - skirtLeft) * 0.5 / scale;
                      const dxNorm = Math.abs((px - skirtMid) / ((skirtRight - skirtLeft) * 0.5));
                      const maxZ = skirtRadius * Math.sqrt(Math.max(0.01, 1.0 - Math.min(1.0, dxNorm * dxNorm)));
                      z = (rand() > 0.5 ? 1 : -1) * (0.35 + 0.65 * rand()) * maxZ;
                    } else {
                      z = (rand() - 0.5) * 0.14;
                    }
                    revealOrder = 0.60 + 0.28 * ((py - 65) / 568.0);
                  }

                  const colorT = Math.min(1.0, Math.max(0.0, bri / 255.0));
                  const baseSize = (bri > 150) ? 1.70 : 1.40;
                  const size = baseSize * (0.85 + 0.35 * rand());

                  particles.push({
                    touchX: worldX,
                    touchY: worldY,
                    touchZ: z,
                    partType,
                    revealOrder: Math.min(0.95, Math.max(0.01, revealOrder)),
                    size,
                    colorT,
                    randSeed: rand()
                  });
                }
              }
            }
            resolve(particles);
          };
          img.src = 'data:image/jpeg;base64,' + '${b64}';
        })
      `,
      awaitPromise: true,
      returnByValue: true
    });

    const bodyParticles = res.result.value;
    console.log(`Extracted ${bodyParticles.length} clean body particles.`);

    // PRNG
    let seed = 777333;
    function rand() {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    }

    const allParticles = [];

    // Pivots
    const mPivX = (335 - 512) / 260.0;
    const mPivY = (633 - 280) / 260.0;
    const wPivX = (625 - 512) / 260.0;
    const wPivY = (633 - 205) / 260.0;

    const OFFER_DX = 0.28;
    const OFFER_DY = 0.24;
    const OFFER_DZ = -0.04;

    // Add Body Particles with rest/touch transforms
    for (const p of bodyParticles) {
      const tx = p.touchX;
      const ty = p.touchY;
      const tz = p.touchZ;

      let rx = tx;
      let ry = ty;
      let rz = tz;

      if (p.partType === 3.5) {
        const armDist = Math.hypot(tx - mPivX, ty - mPivY);
        const armT = Math.min(1.0, Math.max(0.0, armDist / 0.55));
        rx = tx - OFFER_DX * armT;
        ry = ty - OFFER_DY * armT;
        rz = tz - OFFER_DZ * armT;
      } else if (p.partType === 4.5) {
        const dx = tx - wPivX;
        const dy = ty - wPivY;
        const armDist = Math.hypot(dx, dy);
        const armT = Math.min(1.0, Math.max(0.0, armDist / 0.52));

        const rot = 0.88 * armT;
        const cosR = Math.cos(rot);
        const sinR = Math.sin(rot);
        const rdx = dx * cosR - dy * sinR;
        const rdy = dx * sinR + dy * cosR;

        rx = wPivX + rdx;
        ry = wPivY + rdy;
        rz = tz + 0.04 * armT;
      }

      allParticles.push({
        rest: [rx, ry, rz],
        touch: [tx, ty, tz],
        partType: p.partType,
        revealOrder: p.revealOrder,
        size: p.size,
        colorT: p.colorT,
        random: p.randSeed
      });
    }

    // =========================================================================
    // 1. THE COMPLETE 3D MASTER ROSE (ATTACHED TO MAN'S HAND)
    // Flower center: [-0.145, 1.545, 0.020]
    // Rightmost outer petal touches at CONTACT_POINT [-0.015, 1.545, 0.020]
    // Stem passes vertically through MAN_HAND [-0.145, 1.250, 0.020]
    // =========================================================================
    console.log('Generating Complete 3D Master Rose (Red Petals, Green Stem & Leaves)...');
    const ROSE_CX = -0.145;
    const ROSE_CY = 1.545;
    const ROSE_CZ = 0.020;

    // Helper to add rose particle
    function addRoseP(lx, ly, lz, partType, revealOrder, size, colorT) {
      const tx = ROSE_CX + lx;
      const ty = ROSE_CY + ly;
      const tz = ROSE_CZ + lz;

      const rx = tx - OFFER_DX;
      const ry = ty - OFFER_DY;
      const rz = tz - OFFER_DZ;

      allParticles.push({
        rest: [rx, ry, rz],
        touch: [tx, ty, tz],
        partType, // 0: Red Flower Petal, 1: Green Stem/Leaf
        revealOrder,
        size,
        colorT,
        random: rand()
      });
    }

    // A. CENTRAL CURLED BUD CORE (Zero Dark Hole! Fully packed central petals)
    console.log('  -> Building central tightly curled rose bud...');
    for (let i = 0; i < 4000; i++) {
      const theta = rand() * Math.PI * 10.0;
      const frac = theta / (Math.PI * 10.0);
      const r = 0.002 + frac * 0.042;
      const h = frac * 0.050 - 0.015;

      // Internal solid fill
      const rFill = r * Math.sqrt(rand());
      const rx = Math.cos(theta) * rFill;
      const rz = Math.sin(theta) * rFill;
      const ry = h + (rand() - 0.5) * 0.010;

      // Velvet crimson core color
      const colorT = 0.10 + 0.35 * (rFill / 0.042);
      addRoseP(rx, ry, rz, 0.0, 0.02 + 0.04 * frac, 1.35 + 0.45 * rand(), colorT);
    }

    // B. MULTIPLE OVERLAPPING CONCENTRIC PETAL LAYERS
    console.log('  -> Building 5 overlapping petal layers with curved contours...');
    const petalLayers = [
      { count: 3500, petals: 5, radius: 0.065, height: 0.010, cup: 0.025, order: 0.06, colorBase: 0.40 },
      { count: 4500, petals: 6, radius: 0.090, height: 0.000, cup: 0.035, order: 0.09, colorBase: 0.55 },
      { count: 5500, petals: 7, radius: 0.112, height: -0.010, cup: 0.045, order: 0.12, colorBase: 0.70 },
      { count: 6500, petals: 8, radius: 0.130, height: -0.020, cup: 0.052, order: 0.15, colorBase: 0.85 },
      // Outermost Layer: Extends rightmost outer petal to exactly +0.130 (x = -0.145 + 0.130 = -0.015)
      { count: 7500, petals: 8, radius: 0.130, height: -0.028, cup: 0.058, order: 0.17, colorBase: 0.95 }
    ];

    petalLayers.forEach((layer) => {
      for (let i = 0; i < layer.count; i++) {
        const angle = rand() * Math.PI * 2.0;
        const wave = Math.sin(angle * layer.petals);
        const r = layer.radius * (0.82 + 0.22 * wave) * (0.40 + 0.60 * Math.sqrt(rand()));
        const rx = Math.cos(angle) * r;
        const rz = Math.sin(angle) * r;
        const cupY = Math.pow(r / layer.radius, 2.0) * layer.cup;
        const ry = layer.height + cupY + (rand() - 0.5) * 0.012;

        const colorT = layer.colorBase + (rand() - 0.5) * 0.12;
        addRoseP(rx, ry, rz, 0.0, layer.order + rand() * 0.025, 1.45 + 0.55 * rand(), colorT);
      }
    });

    // C. GREEN CALYX & SEPALS (Beneath the bloom, curving upward)
    console.log('  -> Building green calyx and sepals...');
    for (let i = 0; i < 1500; i++) {
      const sepalIdx = Math.floor(rand() * 5);
      const baseAngle = (sepalIdx / 5.0) * Math.PI * 2.0;
      const t = rand();
      const angle = baseAngle + (rand() - 0.5) * 0.35;
      const r = 0.015 + t * 0.065;
      const rx = Math.cos(angle) * r;
      const rz = Math.sin(angle) * r;
      const ry = -0.035 + t * 0.040 + (rand() - 0.5) * 0.008;

      addRoseP(rx, ry, rz, 1.0, 0.18 + t * 0.02, 1.30, 0.65 + rand() * 0.30);
    }

    // D. BOTANICAL GREEN STEM (Descends cleanly through the man's grip)
    console.log('  -> Building green stem through man grip...');
    const STEM_RADIUS = 0.011;
    for (let i = 0; i < 3500; i++) {
      const t = rand();
      // Stem descends from y = -0.04 down to y = -0.42 (world y ~ 1.505 down to 1.125)
      const ly = -0.040 - t * 0.380;
      const angle = rand() * Math.PI * 2.0;
      const r = STEM_RADIUS * (0.85 + 0.15 * Math.sqrt(rand()));
      const rx = Math.cos(angle) * r;
      const rz = Math.sin(angle) * r;

      addRoseP(rx, ly, rz, 1.0, 0.19 + t * 0.04, 1.25, 0.45 + rand() * 0.35);
    }

    // E. BOTANICAL GREEN LEAVES WITH VEINS
    console.log('  -> Building green leaves with veins...');
    // Leaf 1: branches out to left at ly = -0.185 (world y ~ 1.36)
    for (let i = 0; i < 2400; i++) {
      const u = rand(); // along leaf axis (length ~ 0.09)
      const v = (rand() - 0.5) * 2.0; // across leaf width
      const width = Math.sin(u * Math.PI) * 0.042;
      const lx = -0.010 - u * 0.085;
      const ly = -0.185 - u * 0.025 + Math.sin(u * 4.0) * 0.008;
      const lz = 0.005 + v * width;
      const isVein = Math.abs(v) < 0.18;
      addRoseP(lx, ly, lz, 1.0, 0.20 + u * 0.02, isVein ? 1.45 : 1.25, isVein ? 0.95 : (0.50 + rand() * 0.30));
    }

    // Leaf 2: branches out to right at ly = -0.220 (world y ~ 1.325)
    for (let i = 0; i < 2400; i++) {
      const u = rand();
      const v = (rand() - 0.5) * 2.0;
      const width = Math.sin(u * Math.PI) * 0.038;
      const lx = 0.010 + u * 0.075;
      const ly = -0.220 - u * 0.020 + Math.sin(u * 4.0) * 0.006;
      const lz = -0.005 + v * width;
      const isVein = Math.abs(v) < 0.18;
      addRoseP(lx, ly, lz, 1.0, 0.21 + u * 0.02, isVein ? 1.45 : 1.25, isVein ? 0.95 : (0.50 + rand() * 0.30));
    }

    // =========================================================================
    // 2. THE MAN'S ROSE-GRIPPING HAND (partType = 3.5, dusty blush pink)
    // Stem passes vertically through his palm and wrapped fingers at [-0.145, 1.250, 0.020]
    // =========================================================================
    console.log('Building Man Gripping Hand around the stem...');
    const GRIP_Y = 1.250;
    const gripCenter = [ROSE_CX, GRIP_Y, ROSE_CZ];

    // Palm and wrist supporting back/left of stem
    for (let i = 0; i < 1800; i++) {
      const u = rand();
      const v = rand();
      const w = rand();
      const px = gripCenter[0] - 0.015 - u * 0.055;
      const py = gripCenter[1] - 0.035 + v * 0.065;
      const pz = gripCenter[2] - 0.020 + (w - 0.5) * 0.030;

      const tx = px;
      const ty = py;
      const tz = pz;
      const rx = tx - OFFER_DX;
      const ry = ty - OFFER_DY;
      const rz = tz - OFFER_DZ;

      allParticles.push({
        rest: [rx, ry, rz],
        touch: [tx, ty, tz],
        partType: 3.5,
        revealOrder: 0.22 + rand() * 0.04,
        size: 1.25 + 0.35 * rand(),
        colorT: 0.50 + 0.40 * rand(),
        random: rand()
      });
    }

    // 4 curled fingers wrapping around front of green stem
    const manFingerHeights = [+0.022, +0.004, -0.014, -0.032];
    manFingerHeights.forEach((dy, fIdx) => {
      const count = 550;
      const r = STEM_RADIUS + 0.007;
      for (let i = 0; i < count; i++) {
        const phi = -0.30 * Math.PI + rand() * 1.45 * Math.PI; // wraps from behind to front
        const fx = gripCenter[0] + Math.cos(phi) * r;
        const fy = gripCenter[1] + dy + (rand() - 0.5) * 0.006;
        const fz = gripCenter[2] + Math.sin(phi) * r;

        const tx = fx;
        const ty = fy;
        const tz = fz;
        const rx = tx - OFFER_DX;
        const ry = ty - OFFER_DY;
        const rz = tz - OFFER_DZ;

        allParticles.push({
          rest: [rx, ry, rz],
          touch: [tx, ty, tz],
          partType: 3.5,
          revealOrder: 0.24 + (fIdx / 4.0) * 0.04 + rand() * 0.02,
          size: 1.25 + 0.35 * rand(),
          colorT: 0.55 + 0.40 * rand(),
          random: rand()
        });
      }
    });

    // Thumb bracing stem from left
    for (let i = 0; i < 600; i++) {
      const t = rand();
      const tx = gripCenter[0] - 0.012 - t * 0.015;
      const ty = gripCenter[1] - 0.020 + t * 0.035;
      const tz = gripCenter[2] + 0.012 - t * 0.012;

      const rx = tx - OFFER_DX;
      const ry = ty - OFFER_DY;
      const rz = tz - OFFER_DZ;

      allParticles.push({
        rest: [rx, ry, rz],
        touch: [tx, ty, tz],
        partType: 3.5,
        revealOrder: 0.25 + rand() * 0.03,
        size: 1.25,
        colorT: 0.60,
        random: rand()
      });
    }

    // =========================================================================
    // 3. THE WOMAN'S REBUILD 5-FINGER HAND (partType = 4.5, dusty blush pink)
    // Index finger gently contacts outer petal at CONTACT_POINT [-0.015, 1.545, 0.020]
    // Thumb, Middle, Ring, Pinky naturally relaxed and curved below!
    // =========================================================================
    console.log('Building Woman Anatomically Correct 5-Finger Hand...');
    const CONTACT_POINT = [-0.015, 1.545, 0.020];

    // Helper to sample cylindrical finger segment with joint curvature
    function addFingerSegment(p1Touch, p2Touch, r1, r2, count, order, colorBase) {
      const dirTouch = [p2Touch[0] - p1Touch[0], p2Touch[1] - p1Touch[1], p2Touch[2] - p1Touch[2]];
      const len = Math.hypot(dirTouch[0], dirTouch[1], dirTouch[2]) || 1;
      const tn = [dirTouch[0] / len, dirTouch[1] / len, dirTouch[2] / len];

      let up = [0, 1, 0];
      if (Math.abs(tn[1]) > 0.90) up = [0, 0, 1];
      const nx = tn[1] * up[2] - tn[2] * up[1];
      const ny = tn[2] * up[0] - tn[0] * up[2];
      const nz = tn[0] * up[1] - tn[1] * up[0];
      const nLen = Math.hypot(nx, ny, nz) || 1;
      const n = [nx / nLen, ny / nLen, nz / nLen];
      const bx = tn[1] * n[2] - tn[2] * n[1];
      const by = tn[2] * n[0] - tn[0] * n[2];
      const bz = tn[0] * n[1] - tn[1] * n[0];

      for (let i = 0; i < count; i++) {
        const t = rand();
        const phi = rand() * Math.PI * 2.0;
        const rad = (r1 + (r2 - r1) * t) * (0.80 + 0.20 * Math.sqrt(rand()));

        const disp = [
          (n[0] * Math.cos(phi) + bx * Math.sin(phi)) * rad,
          (n[1] * Math.cos(phi) + by * Math.sin(phi)) * rad,
          (n[2] * Math.cos(phi) + bz * Math.sin(phi)) * rad
        ];

        const tx = p1Touch[0] + dirTouch[0] * t + disp[0];
        const ty = p1Touch[1] + dirTouch[1] * t + disp[1];
        const tz = p1Touch[2] + dirTouch[2] * t + disp[2];

        // Rest pose transform: rotate down around shoulder (wPivX, wPivY)
        const dx = tx - wPivX;
        const dy = ty - wPivY;
        const armDist = Math.hypot(dx, dy);
        const armT = Math.min(1.0, Math.max(0.0, armDist / 0.52));

        const rot = 0.88 * armT;
        const cosR = Math.cos(rot);
        const sinR = Math.sin(rot);
        const rdx = dx * cosR - dy * sinR;
        const rdy = dx * sinR + dy * cosR;

        const rx = wPivX + rdx;
        const ry = wPivY + rdy;
        const rz = tz + 0.04 * armT;

        allParticles.push({
          rest: [rx, ry, rz],
          touch: [tx, ty, tz],
          partType: 4.5, // Woman hand
          revealOrder: order + t * 0.015,
          size: 1.20 + 0.30 * rand(),
          colorT: colorBase + (rand() - 0.5) * 0.15,
          random: rand()
        });
      }
    }

    // A. Woman Palm and Wrist
    const wristTouch = [0.080, 1.570, 0.020];
    const knuckleCenter = [0.035, 1.555, 0.018];
    for (let i = 0; i < 1600; i++) {
      const u = rand();
      const v = (rand() - 0.5) * 2.0;
      const w = (rand() - 0.5) * 2.0;

      const px = wristTouch[0] + (knuckleCenter[0] - wristTouch[0]) * u;
      const py = wristTouch[1] + (knuckleCenter[1] - wristTouch[1]) * u + v * 0.016;
      const pz = wristTouch[2] + (knuckleCenter[2] - wristTouch[2]) * u + w * 0.012;

      const tx = px;
      const ty = py;
      const tz = pz;

      const dx = tx - wPivX;
      const dy = ty - wPivY;
      const armDist = Math.hypot(dx, dy);
      const armT = Math.min(1.0, Math.max(0.0, armDist / 0.52));

      const rot = 0.88 * armT;
      const cosR = Math.cos(rot);
      const sinR = Math.sin(rot);
      const rdx = dx * cosR - dy * sinR;
      const rdy = dx * sinR + dy * cosR;

      allParticles.push({
        rest: [wPivX + rdx, wPivY + rdy, tz + 0.04 * armT],
        touch: [tx, ty, tz],
        partType: 4.5,
        revealOrder: 0.72 + u * 0.03,
        size: 1.25,
        colorT: 0.60 + rand() * 0.30,
        random: rand()
      });
    }

    // B. THUMB
    const thumbMCP = [0.065, 1.555, 0.030];
    const thumbIP = [0.050, 1.540, 0.028];
    const thumbTip = [0.040, 1.525, 0.026];
    addFingerSegment(thumbMCP, thumbIP, 0.0055, 0.0045, 300, 0.74, 0.65);
    addFingerSegment(thumbIP, thumbTip, 0.0045, 0.0035, 300, 0.75, 0.70);

    // C. INDEX FINGER (The Contact Finger — gently reaches to CONTACT_POINT [-0.015, 1.545, 0.020])
    const indexMCP = [0.035, 1.565, 0.022];
    const indexPIP = [0.012, 1.556, 0.021];
    const indexDIP = [-0.004, 1.549, 0.020];
    const indexTip = [-0.015, 1.545, 0.020]; // Exact contact!
    addFingerSegment(indexMCP, indexPIP, 0.0050, 0.0042, 450, 0.76, 0.70);
    addFingerSegment(indexPIP, indexDIP, 0.0042, 0.0036, 450, 0.78, 0.75);
    addFingerSegment(indexDIP, indexTip, 0.0036, 0.0028, 450, 0.80, 0.85);

    // D. MIDDLE FINGER (Relaxed and curved downward)
    const midMCP = [0.035, 1.555, 0.015];
    const midPIP = [0.016, 1.540, 0.012];
    const midTip = [0.002, 1.526, 0.009];
    addFingerSegment(midMCP, midPIP, 0.0050, 0.0040, 400, 0.77, 0.65);
    addFingerSegment(midPIP, midTip, 0.0040, 0.0030, 400, 0.79, 0.70);

    // E. RING FINGER (Curved downward)
    const ringMCP = [0.035, 1.547, 0.008];
    const ringPIP = [0.018, 1.530, 0.005];
    const ringTip = [0.007, 1.514, 0.002];
    addFingerSegment(ringMCP, ringPIP, 0.0045, 0.0035, 350, 0.78, 0.65);
    addFingerSegment(ringPIP, ringTip, 0.0035, 0.0028, 350, 0.80, 0.70);

    // F. PINKY FINGER (Curved downward)
    const pinkyMCP = [0.035, 1.538, 0.001];
    const pinkyPIP = [0.020, 1.522, -0.002];
    const pinkyTip = [0.012, 1.506, -0.005];
    addFingerSegment(pinkyMCP, pinkyPIP, 0.0040, 0.0032, 300, 0.79, 0.65);
    addFingerSegment(pinkyPIP, pinkyTip, 0.0032, 0.0025, 300, 0.81, 0.70);

    // =========================================================================
    // 4. COMPILE AND WRITE love_story.bin
    // =========================================================================
    const count = allParticles.length;
    console.log(`Compiling final dataset of ${count} particles...`);

    const posInitial = new Float32Array(count * 3);
    const posRest = new Float32Array(count * 3);
    const posTouch = new Float32Array(count * 3);
    const partTypes = new Float32Array(count);
    const revealOrders = new Float32Array(count);
    const sizes = new Float32Array(count);
    const colorTs = new Float32Array(count);
    const randomSeeds = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const p = allParticles[i];
      const i3 = i * 3;

      posTouch[i3 + 0] = p.touch[0];
      posTouch[i3 + 1] = p.touch[1];
      posTouch[i3 + 2] = p.touch[2];

      posRest[i3 + 0] = p.rest[0];
      posRest[i3 + 1] = p.rest[1];
      posRest[i3 + 2] = p.rest[2];

      // Cosmic stardust initial cloud
      const angle = rand() * Math.PI * 2.0;
      const radius = 1.0 + rand() * 2.6;
      posInitial[i3 + 0] = p.rest[0] + Math.cos(angle) * radius;
      posInitial[i3 + 1] = p.rest[1] + (rand() - 0.45) * 3.0;
      posInitial[i3 + 2] = p.rest[2] + Math.sin(angle) * radius * 0.7;

      partTypes[i] = p.partType;
      revealOrders[i] = p.revealOrder;
      sizes[i] = p.size;
      colorTs[i] = p.colorT;
      randomSeeds[i] = p.random;
    }

    const totalBytes = 8 + count * 4 * (3 + 3 + 3 + 1 + 1 + 1 + 1 + 1);
    const buffer = Buffer.alloc(totalBytes);
    buffer.write('LOVE', 0, 4, 'ascii');
    buffer.writeUInt32LE(count, 4);

    let bOffset = 8;
    function copyFloatArray(arr) {
      Buffer.from(arr.buffer).copy(buffer, bOffset);
      bOffset += arr.byteLength;
    }

    copyFloatArray(posInitial);
    copyFloatArray(posRest);
    copyFloatArray(posTouch);
    copyFloatArray(partTypes);
    copyFloatArray(revealOrders);
    copyFloatArray(sizes);
    copyFloatArray(colorTs);
    copyFloatArray(randomSeeds);

    const outPath = path.resolve('public/love_story.bin');
    fs.writeFileSync(outPath, buffer);
    console.log(`SUCCESS: Written ${outPath} (${(totalBytes / 1024 / 1024).toFixed(2)} MB, ${count} particles)`);
    console.log('Master Contact Point:', CONTACT_POINT);

    ws.close();
    chromeProc.kill();
    process.exit(0);
  } catch (err) {
    console.error('Error generating perfect proposal scene:', err);
    chromeProc.kill();
    process.exit(1);
  }
}, 800);
