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
const port = 9360;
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

    const refPath = 'C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/.user_uploaded/media_1794685300246_ae3bf91a.jpg';
    const b64 = fs.readFileSync(refPath).toString('base64');

    console.log('Extracting human figures from master reference image...');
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

                // STRICTLY EXCLUDE OLD 45PX ROSE AND STEM AREA
                // We will replace it with the rich master reference rose!
                const isRoseRed = (r > 75 && (r > 1.35 * g || r > 1.35 * b));
                const inRoseBox = (x >= 452 && x <= 512 && y >= 210 && y <= 276);
                if (inRoseBox && isRoseRed) continue;

                // Calibrated sampling for dense particle definition
                let numSamples = 1;
                if (bri > 150) numSamples = 2;
                else if (bri < 26 && rand() > 0.55) continue;

                for (let s = 0; s < numSamples; s++) {
                  const jx = (s === 0) ? 0 : (rand() - 0.5) * 0.75;
                  const jy = (s === 0) ? 0 : (rand() - 0.5) * 0.75;
                  const px = x + jx;
                  const py = y + jy;

                  const worldX = (px - originX) / scale;
                  const worldY = (originY - py) / scale;

                  let partType = 5.0; // Default ambient
                  let z = (rand() - 0.5) * 0.14;
                  let revealOrder = 0.5;

                  // 1. Woman Reaching Arm & Hand (px: 504..635, py: 195..260)
                  if (px >= 504 && px <= 635 && py >= 195 && py <= 260 && (px < 565 || py < 242)) {
                    partType = 4.5;
                    z = (rand() - 0.5) * 0.08;
                    revealOrder = 0.65 + 0.14 * ((635.0 - px) / 131.0);
                  }
                  // 2. Man Hand holding stem (px: 445..495, py: 282..335)
                  else if (px >= 445 && px <= 495 && py >= 282 && py <= 335) {
                    partType = 2.0;
                    z = (rand() - 0.5) * 0.08;
                    revealOrder = 0.20 + 0.12 * ((py - 282) / 53.0);
                  }
                  // 3. Man Right Arm extending (px: 325..470, py: 255..380)
                  else if (px >= 325 && px <= 470 && py >= 255 && py <= 380 && (py - 0.65 * px > 15 || px > 375)) {
                    partType = 3.5;
                    z = (rand() - 0.5) * 0.12;
                    revealOrder = 0.34 + 0.12 * ((px - 325) / 145.0);
                  }
                  // 4. Kneeling Man Body (px < 485)
                  else if (px < 485) {
                    partType = 3.0;
                    z = (rand() - 0.5) * 0.18;
                    revealOrder = 0.36 + 0.22 * ((py - 170) / 460.0);
                  }
                  // 5. Standing Woman Body & Flowing Ballgown (px >= 485)
                  else if (px >= 485) {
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
                  const baseSize = (bri > 150) ? 1.85 : 1.45;
                  const size = baseSize * (0.85 + 0.35 * rand());

                  particles.push({
                    touchX: worldX,
                    touchY: worldY,
                    touchZ: z,
                    partType,
                    revealOrder: Math.min(0.95, Math.max(0.01, revealOrder)),
                    size,
                    colorT,
                    randSeed: rand(),
                    rawX: px,
                    rawY: py
                  });
                }
              }
            }
            resolve(particles);
          };
          img.src = 'data:image/jpeg;base64,${b64}';
        })
      `,
      awaitPromise: true,
      returnByValue: true
    });

    const humanParticles = res.result.value;
    console.log(`Extracted ${humanParticles.length} realistic human particles from master reference.`);

    // Pivots for skeletal rotation
    const mPivX = (335 - 512) / 260.0;
    const mPivY = (633 - 280) / 260.0;
    const wPivX = (625 - 512) / 260.0;
    const wPivY = (633 - 205) / 260.0;

    // Contact point on woman's index fingertip:
    // In reference image: rawX ~ 504..508, rawY ~ 226..232
    // worldX = (506 - 512) / 260 = -0.023, worldY = (633 - 229) / 260 = 1.554
    const CONTACT_POINT = [-0.018, 1.550, 0.024];

    // Man's hand gripping stem:
    // In reference image: rawX ~ 472, rawY ~ 305
    // worldX = (472 - 512) / 260 = -0.154, worldY = (633 - 305) / 260 = 1.262
    const MAN_HAND_POS = [-0.154, 1.262, 0.020];

    // Offering translation delta
    const OFFER_DX = 0.28;
    const OFFER_DY = 0.24;
    const OFFER_DZ = -0.04;

    const allParticles = [];

    // 1. Process Human Particles
    let seed = 777123;
    function rand() {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    }

    for (const p of humanParticles) {
      const tx = p.touchX;
      const ty = p.touchY;
      const tz = p.touchZ;

      let rx = tx;
      let ry = ty;
      let rz = tz;

      if (p.partType === 2.0) {
        // Man hand holding stem: un-offered rest pose held closer to chest
        rx = tx - OFFER_DX;
        ry = ty - OFFER_DY;
        rz = tz - OFFER_DZ;
      } else if (p.partType === 3.5) {
        // Man right arm: blends from shoulder (fixed) to hand (offset)
        const armDist = Math.hypot(tx - mPivX, ty - mPivY);
        const armT = Math.min(1.0, Math.max(0.0, armDist / 0.55));
        rx = tx - OFFER_DX * armT;
        ry = ty - OFFER_DY * armT;
        rz = tz - OFFER_DZ * armT;
      } else if (p.partType === 4.5) {
        // Woman reaching arm & hand: smoothly rotates downward to rest along her gown in rest pose
        const dx = tx - wPivX;
        const dy = ty - wPivY;
        const armDist = Math.hypot(dx, dy);
        const armT = Math.min(1.0, Math.max(0.0, armDist / 0.52));

        const rot = 0.88 * armT; // ~50 deg downward rotation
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

    // 2. Add Master Rose from public/master_rose.bin
    console.log('Loading and placing Master Reference Rose...');
    const masterRoseBuf = fs.readFileSync('public/master_rose.bin');
    const masterCount = masterRoseBuf.readUInt32LE(0);

    let offset = 4;
    offset += masterCount * 3 * 4; // skip posInitial
    const mrPosTarget = new Float32Array(masterRoseBuf.buffer, masterRoseBuf.byteOffset + offset, masterCount * 3);
    offset += masterCount * 3 * 4; // posTarget
    const mrColorRGB = new Float32Array(masterRoseBuf.buffer, masterRoseBuf.byteOffset + offset, masterCount * 3);
    offset += masterCount * 3 * 4; // colorRGB
    const mrDrawOrders = new Float32Array(masterRoseBuf.buffer, masterRoseBuf.byteOffset + offset, masterCount);
    offset += masterCount * 4;
    const mrSizes = new Float32Array(masterRoseBuf.buffer, masterRoseBuf.byteOffset + offset, masterCount);
    offset += masterCount * 4;
    offset += masterCount * 4; // skip randomSeeds
    const mrIsFlower = new Float32Array(masterRoseBuf.buffer, masterRoseBuf.byteOffset + offset, masterCount);

    // Scale and position the rose so:
    // Rightmost outer petal touches CONTACT_POINT [-0.018, 1.550, 0.024]
    // Stem passes through MAN_HAND_POS [-0.154, 1.262, 0.020]
    // In master_rose.bin:
    // flower bounds: X [-1.178, 1.187], flower Y [ -0.913, 1.400 ] (center ~ 0.25)
    // stem bounds: Y [ -1.452, 0.800 ]
    const ROSE_SCALE = 0.115;
    // Rightmost petal in master_rose is at X ~ +1.187.
    // Scaled: 1.187 * 0.115 = +0.136
    // Center X should be CONTACT_POINT[0] - 0.136 = -0.018 - 0.136 = -0.154!
    // Flower center Y in master_rose is at Y ~ +0.25.
    // Scaled center: 0.25 * 0.115 = +0.029.
    // Center Y should be CONTACT_POINT[1] - 0.029 = 1.550 - 0.029 = 1.521!
    const ROSE_TOUCH_CENTER = [-0.154, 1.521, 0.020];
    const ROSE_REST_CENTER = [
      ROSE_TOUCH_CENTER[0] - OFFER_DX,
      ROSE_TOUCH_CENTER[1] - OFFER_DY,
      ROSE_TOUCH_CENTER[2] - OFFER_DZ
    ];

    console.log('Sampling 28,000 dense master rose particles...');
    const roseStep = Math.max(1, Math.floor(masterCount / 28000));
    let roseAdded = 0;

    for (let i = 0; i < masterCount; i += roseStep) {
      const lx = mrPosTarget[i * 3 + 0] * ROSE_SCALE;
      const ly = mrPosTarget[i * 3 + 1] * ROSE_SCALE;
      const lz = mrPosTarget[i * 3 + 2] * ROSE_SCALE;

      const touchX = ROSE_TOUCH_CENTER[0] + lx;
      const touchY = ROSE_TOUCH_CENTER[1] + ly;
      const touchZ = ROSE_TOUCH_CENTER[2] + lz;

      const restX = ROSE_REST_CENTER[0] + lx;
      const restY = ROSE_REST_CENTER[1] + ly;
      const restZ = ROSE_REST_CENTER[2] + lz;

      const isFl = mrIsFlower[i] > 0.5;
      const partType = isFl ? 0.0 : 1.0;
      const drawOrd = mrDrawOrders[i] * 0.18; // Forms first (0.00 to 0.18)

      const cr = mrColorRGB[i * 3 + 0];
      const cg = mrColorRGB[i * 3 + 1];
      const colorVal = isFl ? Math.min(1.0, cr * 1.15) : Math.min(1.0, cg * 1.20);

      allParticles.push({
        rest: [restX, restY, restZ],
        touch: [touchX, touchY, touchZ],
        partType,
        revealOrder: drawOrd,
        size: mrSizes[i] * 1.15,
        colorT: colorVal,
        random: rand()
      });
      roseAdded++;
    }
    console.log(`Added ${roseAdded} master rose particles.`);

    // 3. Compile Master Dataset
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

      // Cosmic stardust initial cloud
      const angle = rand() * Math.PI * 2.0;
      const radius = 1.0 + rand() * 2.6;
      posInitial[i3 + 0] = p.rest[0] + Math.cos(angle) * radius;
      posInitial[i3 + 1] = p.rest[1] + (rand() - 0.45) * 3.0;
      posInitial[i3 + 2] = p.rest[2] + Math.sin(angle) * radius * 0.7;

      posRest[i3 + 0] = p.rest[0];
      posRest[i3 + 1] = p.rest[1];
      posRest[i3 + 2] = p.rest[2];

      posTouch[i3 + 0] = p.touch[0];
      posTouch[i3 + 1] = p.touch[1];
      posTouch[i3 + 2] = p.touch[2];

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
    console.error('Error generating master proposal dataset:', err);
    chromeProc.kill();
    process.exit(1);
  }
}, 1000);
