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
const port = 9380;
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

    console.log('Extracting exact reference particles from master image...');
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
            let seed = 20261116;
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

                const isRed = (r > 75 && (r > 1.35 * g || r > 1.35 * b));

                // 1. ROSE BLOSSOM PETALS (Strictly in the flower head)
                const isRoseFlower = (x >= 454 && x <= 504 && y >= 215 && y <= 274 && isRed);

                // 2. ROSE STEM & LITTLE LEAVES (Narrow stem under the flower down to man's hand)
                const isRoseStem = (x >= 468 && x <= 488 && y > 274 && y <= 308 && (isRed || bri > 35));

                let numSamples = 1;
                if (isRoseFlower) {
                  numSamples = (bri > 120) ? 5 : 3;
                } else if (isRoseStem) {
                  numSamples = 2;
                } else if (bri > 155) {
                  numSamples = 2;
                } else if (bri < 24 && rand() > 0.50) {
                  continue;
                }

                for (let s = 0; s < numSamples; s++) {
                  const jx = (s === 0) ? 0 : (rand() - 0.5) * 0.85;
                  const jy = (s === 0) ? 0 : (rand() - 0.5) * 0.85;
                  const px = x + jx;
                  const py = y + jy;

                  const worldX = (px - originX) / scale;
                  const worldY = (originY - py) / scale;

                  let partType = 5.0; // Default ambient
                  let z = (rand() - 0.5) * 0.12;
                  let revealOrder = 0.5;

                  if (isRoseFlower) {
                    partType = 0.0; // Rose flower
                    const rRose = Math.hypot((px - 484) / scale, (py - 247) / scale);
                    const zSpan = Math.sqrt(Math.max(0.0001, 0.075 * 0.075 - rRose * rRose));
                    z = (rand() - 0.5) * 2.0 * zSpan;
                    revealOrder = 0.02 + 0.14 * Math.min(1.0, rRose / 0.075);
                  } else if (isRoseStem) {
                    partType = 1.0; // Rose stem & leaves
                    z = (rand() - 0.5) * 0.05;
                    revealOrder = 0.14 + 0.08 * ((py - 274) / 34.0);
                  }
                  // Woman Reaching Right Arm & Hand (Fingertip touches rose at px ~ 504, py ~ 228..234)
                  else if (px >= 504 && px <= 635 && py >= 195 && py <= 260 && (px < 565 || py < 242)) {
                    partType = 4.5;
                    z = (rand() - 0.5) * 0.075;
                    revealOrder = 0.65 + 0.14 * ((635.0 - px) / 131.0);
                  }
                  // Man Hand gripping stem (px: 445..495, py: 282..335)
                  else if (px >= 445 && px <= 495 && py >= 282 && py <= 335) {
                    partType = 2.0;
                    z = (rand() - 0.5) * 0.08;
                    revealOrder = 0.20 + 0.12 * ((py - 282) / 53.0);
                  }
                  // Man Right Arm extending (px: 325..470, py: 255..380)
                  else if (px >= 325 && px <= 470 && py >= 255 && py <= 380 && (py - 0.65 * px > 15 || px > 375)) {
                    partType = 3.5;
                    z = (rand() - 0.5) * 0.12;
                    revealOrder = 0.34 + 0.12 * ((px - 325) / 145.0);
                  }
                  // Kneeling Man Body (head, hair, suit, legs, feet) (px < 485)
                  else if (px < 485) {
                    partType = 3.0;
                    z = (rand() - 0.5) * 0.18;
                    revealOrder = 0.36 + 0.22 * ((py - 170) / 460.0);
                  }
                  // Standing Woman Body & Flowing Ballgown (px >= 485)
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
                  let baseSize = 1.45;
                  if (isRoseFlower) baseSize = 1.75;
                  else if (isRoseStem) baseSize = 1.50;
                  else if (bri > 150) baseSize = 1.65;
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
          img.src = 'data:image/jpeg;base64,' + '${b64}';
        })
      `,
      awaitPromise: true,
      returnByValue: true
    });

    const particles = res.result.value;
    console.log(`Extracted ${particles.length} exact particles from master reference image.`);

    const mPivX = (335 - 512) / 260.0;
    const mPivY = (633 - 280) / 260.0;
    const wPivX = (625 - 512) / 260.0;
    const wPivY = (633 - 205) / 260.0;

    const CONTACT_POINT = [-0.0308, 1.5423, 0.020];

    const OFFER_DX = 0.28;
    const OFFER_DY = 0.24;
    const OFFER_DZ = -0.04;

    const count = particles.length;
    const posInitial = new Float32Array(count * 3);
    const posRest = new Float32Array(count * 3);
    const posTouch = new Float32Array(count * 3);
    const partTypes = new Float32Array(count);
    const revealOrders = new Float32Array(count);
    const sizes = new Float32Array(count);
    const colorTs = new Float32Array(count);
    const randomSeeds = new Float32Array(count);

    let seed = 999123;
    function rand() {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    }

    for (let i = 0; i < count; i++) {
      const p = particles[i];
      const tx = p.touchX;
      const ty = p.touchY;
      const tz = p.touchZ;

      posTouch[i * 3 + 0] = tx;
      posTouch[i * 3 + 1] = ty;
      posTouch[i * 3 + 2] = tz;

      let rx = tx;
      let ry = ty;
      let rz = tz;

      if (p.partType === 0.0 || p.partType === 1.0 || p.partType === 2.0) {
        rx = tx - OFFER_DX;
        ry = ty - OFFER_DY;
        rz = tz - OFFER_DZ;
      } else if (p.partType === 3.5) {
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

      posRest[i * 3 + 0] = rx;
      posRest[i * 3 + 1] = ry;
      posRest[i * 3 + 2] = rz;

      const angle = rand() * Math.PI * 2.0;
      const radius = 1.0 + rand() * 2.6;
      posInitial[i * 3 + 0] = rx + Math.cos(angle) * radius;
      posInitial[i * 3 + 1] = ry + (rand() - 0.45) * 3.0;
      posInitial[i * 3 + 2] = rz + Math.sin(angle) * radius * 0.7;

      partTypes[i] = p.partType;
      revealOrders[i] = p.revealOrder;
      sizes[i] = p.size;
      colorTs[i] = p.colorT;
      randomSeeds[i] = p.randSeed;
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
    console.error('Error generating exact reference dataset:', err);
    chromeProc.kill();
    process.exit(1);
  }
}, 800);
