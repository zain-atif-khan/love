import { spawn } from 'child_process';
import http from 'http';
import fs from 'fs';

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
const port = 9386;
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

    const masterPath = 'C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/.user_uploaded/media_1794792664878_1a1433c6.jpg';
    const b64 = fs.readFileSync(masterPath).toString('base64');

    console.log('Extracting exact reference particles in headless browser...');
    const res = await send('Runtime.evaluate', {
      expression: `
        new Promise(async (resolve) => {
          function loadImg(b64) {
            return new Promise(r => {
              const img = new Image();
              img.onload = () => r(img);
              img.src = 'data:image/jpeg;base64,' + b64;
            });
          }

          const img = await loadImg("${b64}");
          const w = img.width, h = img.height;
          const cvs = document.createElement('canvas');
          cvs.width = w; cvs.height = h;
          const ctx = cvs.getContext('2d');
          ctx.drawImage(img, 0, 0);
          const d = ctx.getImageData(0, 0, w, h).data;

          const scale = 260.0;
          const originX = 512.0;
          const originY = 633.0;

          const OFFER_DX = 0.28;
          const OFFER_DY = 0.24;
          const OFFER_DZ = -0.04;

          let seed = 777111333;
          function rand() {
            seed = (seed * 16807) % 2147483647;
            return (seed - 1) / 2147483646;
          }

          const allParticles = [];

          function toWorld(px, py, pz) {
            return [
              (px - originX) / scale,
              (originY - py) / scale,
              pz
            ];
          }

          // =========================================================================
          // 1. ROSE FLOWER HEAD (FULL PETALS, NO CUT OUTS, RED ONLY, partType = 0.0)
          // =========================================================================
          let roseBloomCount = 0;
          const cxRose = 474.0, cyRose = 224.0;

          for (let y = 188; y <= 252; y++) {
            for (let x = 434; x <= 514; x++) {
              const idx = (y * w + x) * 4;
              const r = d[idx], g = d[idx+1], b = d[idx+2];
              const bri = (r + g + b) / 3;

              const distR = Math.hypot(x - cxRose, y - cyRose);
              if (distR > 40.0) continue;

              const isFlowerPixel = (r > 25 && r > g * 1.12 && r > b * 1.12) ||
                                    (distR < 26.0 && bri > 20);

              if (!isFlowerPixel) continue;

              let samples = 2;
              if (bri > 100) samples = 3;

              for (let s = 0; s < samples; s++) {
                const jx = (s === 0) ? 0 : (rand() - 0.5) * 0.65;
                const jy = (s === 0) ? 0 : (rand() - 0.5) * 0.65;
                const px = x + jx;
                const py = y + jy;

                const pR = Math.hypot(px - cxRose, py - cyRose);
                const pz = 0.020 + 0.038 * Math.cos(Math.min(Math.PI * 0.5, pR / 38.0)) + (rand() - 0.5) * 0.012;

                const touch = toWorld(px, py, pz);
                const rest = [touch[0] - OFFER_DX, touch[1] - OFFER_DY, touch[2] - OFFER_DZ];

                const colorT = Math.min(1.0, Math.max(0.0, (r - 35) / 190.0));

                allParticles.push({
                  rest, touch,
                  partType: 0.0, // RED PETAL
                  revealOrder: 0.02 + 0.16 * (pR / 40.0),
                  size: 1.30 + 0.35 * rand(),
                  colorT,
                  random: rand()
                });
                roseBloomCount++;
              }
            }
          }

          // Fully packed inner bud core (zero dark hole)
          for (let i = 0; i < 500; i++) {
            const angle = rand() * Math.PI * 2.0;
            const r = Math.sqrt(rand()) * 18.0;
            const px = cxRose + Math.cos(angle) * r;
            const py = cyRose + Math.sin(angle) * r;
            const pz = 0.022 + (rand() - 0.5) * 0.015;

            const touch = toWorld(px, py, pz);
            const rest = [touch[0] - OFFER_DX, touch[1] - OFFER_DY, touch[2] - OFFER_DZ];

            allParticles.push({
              rest, touch,
              partType: 0.0,
              revealOrder: 0.01 + rand() * 0.04,
              size: 1.25 + 0.25 * rand(),
              colorT: 0.15 + 0.35 * rand(),
              random: rand()
            });
            roseBloomCount++;
          }

          // =========================================================================
          // 2. ROSE STEM, CALYX & LEAVES (GREEN ONLY, partType = 1.0)
          // NO stem inside the man's fist (y: 279..315) so zero green bleeds into hand!
          // =========================================================================
          let stemLeafCount = 0;
          for (let y = 246; y <= 325; y++) {
            for (let x = 440; x <= 505; x++) {
              const idx = (y * w + x) * 4;
              const r = d[idx], g = d[idx+1], b = d[idx+2];
              const bri = (r + g + b) / 3;

              if (bri < 22) continue;

              // Calyx below bloom: y: 246..258, x: 466..482
              const isCalyx = (x >= 466 && x <= 482 && y >= 246 && y <= 258);
              // Slender Stem ABOVE hand: x: 471..474, y: 248..278
              const isStemAboveHand = (x >= 471 && x <= 474 && y >= 248 && y <= 278);
              // Slender Stem tip EMERGING BELOW hand: x: 471..474, y: 316..322
              const isStemBelowHand = (x >= 471 && x <= 474 && y >= 316 && y <= 322);
              // Left Leaf: y: 254..276, x: 442..469
              const isLeftLeaf = (x >= 442 && x <= 469 && y >= 254 && y <= 276 && (x + y * 0.38 < 548));
              // Right Leaf: y: 253..274, x: 476..503
              const isRightLeaf = (x >= 476 && x <= 503 && y >= 253 && y <= 274);

              if (isCalyx || isStemAboveHand || isStemBelowHand || isLeftLeaf || isRightLeaf) {
                let samples = 2;
                if (bri > 110) samples = 3;

                for (let s = 0; s < samples; s++) {
                  const jx = (s === 0) ? 0 : (rand() - 0.5) * 0.60;
                  const jy = (s === 0) ? 0 : (rand() - 0.5) * 0.60;
                  const px = x + jx;
                  const py = y + jy;

                  const pz = 0.020 + (rand() - 0.5) * 0.012;
                  const touch = toWorld(px, py, pz);
                  const rest = [touch[0] - OFFER_DX, touch[1] - OFFER_DY, touch[2] - OFFER_DZ];

                  const colorT = 0.35 + 0.60 * (bri / 220.0);
                  allParticles.push({
                    rest, touch,
                    partType: 1.0, // GREEN STEM & LEAF
                    revealOrder: 0.18 + 0.06 * ((py - 246) / 80.0),
                    size: 1.25 + 0.30 * rand(),
                    colorT,
                    random: rand()
                  });
                  stemLeafCount++;
                }
              }
            }
          }

          // =========================================================================
          // 3. KNEELING MAN & ROSE-GRIPPING HAND (partType = 3.0 / 3.5)
          // =========================================================================
          let manCount = 0;
          for (let y = 0; y < h; y++) {
            for (let x = 0; x < 490; x++) {
              if (x >= 434 && x <= 514 && y >= 188 && y <= 252) continue; // Rose bloom
              if (x >= 440 && x <= 505 && y >= 246 && y <= 325) {
                const isCalyx = (x >= 466 && x <= 482 && y <= 258);
                const isStemAbove = (x >= 471 && x <= 474 && y <= 278);
                const isLeftLeaf = (x >= 442 && x <= 469 && y <= 276 && (x + y * 0.38 < 548));
                const isRightLeaf = (x >= 476 && x <= 503 && y <= 274);
                if (isCalyx || isStemAbove || isLeftLeaf || isRightLeaf) continue;
              }

              const idx = (y * w + x) * 4;
              const r = d[idx], g = d[idx+1], b = d[idx+2];
              const bri = (r + g + b) / 3;

              if (bri < 12) continue;

              const isGripHand = (x >= 452 && x <= 486 && y >= 275 && y <= 325);
              const isOfferingArm = (x >= 330 && x <= 486 && y >= 245 && y <= 360 && (y - 0.65 * x > 10 || x > 375));

              let samples = 1;
              if (bri > 120) samples = 2;

              for (let s = 0; s < samples; s++) {
                const jx = (s === 0) ? 0 : (rand() - 0.5) * 0.75;
                const jy = (s === 0) ? 0 : (rand() - 0.5) * 0.75;
                const px = x + jx;
                const py = y + jy;

                let pz = (rand() - 0.5) * 0.16;
                if (isGripHand) {
                  pz = 0.020 + rand() * 0.015;
                }

                const touch = toWorld(px, py, pz);

                let rest = touch;
                let partType = 3.0;
                let revealOrder = 0.36 + 0.22 * ((py - 160) / 470.0);

                if (isOfferingArm) {
                  partType = 3.5;
                  const armDist = Math.hypot(px - 335, py - 280);
                  const armT = Math.min(1.0, Math.max(0.0, armDist / 140.0));
                  rest = [touch[0] - OFFER_DX * armT, touch[1] - OFFER_DY * armT, touch[2] - OFFER_DZ * armT];
                  revealOrder = 0.22 + 0.14 * armT;
                }

                allParticles.push({
                  rest, touch,
                  partType,
                  revealOrder,
                  size: 1.25 + 0.35 * rand(),
                  colorT: Math.min(1.0, Math.max(0.0, (bri - 15) / 195.0)),
                  random: rand()
                });
                manCount++;
              }
            }
          }

          // =========================================================================
          // 4. STANDING WOMAN BODY & FULL FLOWING BALLGOWN TRAIN (partType = 4.0)
          // =========================================================================
          let womanBodyCount = 0;
          for (let y = 0; y < h; y++) {
            for (let x = 490; x < w; x++) {
              if (x >= 490 && x <= 590 && y >= 185 && y <= 255) continue;
              if (x <= 514 && y >= 188 && y <= 252) continue;

              const idx = (y * w + x) * 4;
              const r = d[idx], g = d[idx+1], b = d[idx+2];
              const bri = (r + g + b) / 3;

              if (bri < 10) continue; // Keep full sparkling dress train and floor stardust

              let samples = 1;
              if (bri > 130) samples = 2;

              for (let s = 0; s < samples; s++) {
                const jx = (s === 0) ? 0 : (rand() - 0.5) * 0.75;
                const jy = (s === 0) ? 0 : (rand() - 0.5) * 0.75;
                const px = x + jx;
                const py = y + jy;

                const pz = (rand() - 0.5) * 0.16;
                const touch = toWorld(px, py, pz);

                allParticles.push({
                  rest: touch,
                  touch,
                  partType: 4.0,
                  revealOrder: 0.58 + 0.38 * ((py - 55) / 585.0),
                  size: 1.25 + 0.35 * rand(),
                  colorT: Math.min(1.0, Math.max(0.0, (bri - 15) / 195.0)),
                  random: rand()
                });
                womanBodyCount++;
              }
            }
          }

          // =========================================================================
          // 5. WOMAN REACHING ARM & REAL 5-FINGER HAND (partType = 4.5)
          // Exact pixel center sampling: ZERO jitter so finger gaps stay 100% crisp!
          // =========================================================================
          let womanArmCount = 0;
          for (let y = 185; y <= 255; y++) {
            for (let x = 490; x <= 590; x++) {
              if (x <= 506 && y >= 195 && y <= 245) continue; // Rose petal boundary
              const idx = (y * w + x) * 4;
              const r = d[idx], g = d[idx+1], b = d[idx+2];
              const bri = (r + g + b) / 3;

              if (bri < 18) continue;
              if (r > 120 && g < 40 && b < 45) continue; // Exclude red

              // Forearm (x > 545) vs Hand & 5 Fingers (x <= 545)
              let samples = 1;
              if (x > 545 && bri > 100) samples = 2; // Forearm density

              for (let s = 0; s < samples; s++) {
                // Exact pixel centers on hand (x <= 545) to preserve gaps between fingers!
                const jx = (x <= 545) ? 0 : ((s === 0) ? 0 : (rand() - 0.5) * 0.60);
                const jy = (x <= 545) ? 0 : ((s === 0) ? 0 : (rand() - 0.5) * 0.60);
                const px = x + jx;
                const py = y + jy;

                const pz = 0.020 + (rand() - 0.5) * 0.018;
                const touch = toWorld(px, py, pz);

                // Arm reach morph:
                // From shoulder (x = 590) to fingertips (x = 507)
                const armT = Math.min(1.0, Math.max(0.0, (590.0 - px) / 83.0));
                // In Approach pose (rest), pull hand back along arm axis by +0.046 in X (~12px gap)
                const restX = touch[0] + 0.046 * armT;
                const restY = touch[1] + 0.006 * armT;
                const restZ = touch[2];
                const rest = [restX, restY, restZ];

                const revealOrder = 0.65 + 0.12 * ((590.0 - px) / 83.0);
                const colorT = Math.min(1.0, Math.max(0.0, (bri - 18) / 190.0));

                allParticles.push({
                  rest, touch,
                  partType: 4.5, // Woman 5-finger hand and arm
                  revealOrder,
                  size: (x <= 545) ? 1.05 : (1.20 + 0.30 * rand()),
                  colorT,
                  random: rand()
                });
                womanArmCount++;
              }
            }
          }

          resolve({
            total: allParticles.length,
            roseBloomCount,
            stemLeafCount,
            manCount,
            womanBodyCount,
            womanArmCount,
            particles: allParticles
          });
        })
      `,
      awaitPromise: true,
      returnByValue: true
    });

    chromeProc.kill();

    const data = res.result.value;
    console.log('Master Polished Extraction Complete! Stats:', {
      total: data.total,
      roseBloomCount: data.roseBloomCount,
      stemLeafCount: data.stemLeafCount,
      manCount: data.manCount,
      womanBodyCount: data.womanBodyCount,
      womanArmCount: data.womanArmCount
    });

    const particles = data.particles;
    const count = particles.length;

    const totalBytes = 8 + count * (3 + 3 + 3 + 1 + 1 + 1 + 1 + 1) * 4;
    const buf = Buffer.alloc(totalBytes);

    buf.write('LOVE', 0, 4, 'ascii');
    buf.writeUInt32LE(count, 4);

    let offset = 8;
    const posInitial = new Float32Array(buf.buffer, buf.byteOffset + offset, count * 3);
    offset += count * 3 * 4;

    const posRest = new Float32Array(buf.buffer, buf.byteOffset + offset, count * 3);
    offset += count * 3 * 4;

    const posTouch = new Float32Array(buf.buffer, buf.byteOffset + offset, count * 3);
    offset += count * 3 * 4;

    const partTypes = new Float32Array(buf.buffer, buf.byteOffset + offset, count);
    offset += count * 4;

    const revealOrders = new Float32Array(buf.buffer, buf.byteOffset + offset, count);
    offset += count * 4;

    const sizes = new Float32Array(buf.buffer, buf.byteOffset + offset, count);
    offset += count * 4;

    const colorTs = new Float32Array(buf.buffer, buf.byteOffset + offset, count);
    offset += count * 4;

    const randomSeeds = new Float32Array(buf.buffer, buf.byteOffset + offset, count);

    let seed = 12345;
    function rand() {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    }

    for (let i = 0; i < count; i++) {
      const p = particles[i];

      const rTheta = rand() * Math.PI * 2.0;
      const rPhi = (rand() - 0.5) * Math.PI;
      const rDist = 2.0 + rand() * 1.8;
      posInitial[i * 3 + 0] = p.rest[0] + Math.cos(rTheta) * Math.cos(rPhi) * rDist;
      posInitial[i * 3 + 1] = p.rest[1] + Math.sin(rPhi) * rDist * 0.7;
      posInitial[i * 3 + 2] = p.rest[2] + Math.sin(rTheta) * Math.cos(rPhi) * rDist;

      posRest[i * 3 + 0] = p.rest[0];
      posRest[i * 3 + 1] = p.rest[1];
      posRest[i * 3 + 2] = p.rest[2];

      posTouch[i * 3 + 0] = p.touch[0];
      posTouch[i * 3 + 1] = p.touch[1];
      posTouch[i * 3 + 2] = p.touch[2];

      partTypes[i] = p.partType;
      revealOrders[i] = p.revealOrder;
      sizes[i] = p.size;
      colorTs[i] = p.colorT;
      randomSeeds[i] = p.random;
    }

    const outPath = 'C:/Users/SIRI/OneDrive/Documents/flower/public/love_story.bin';
    fs.writeFileSync(outPath, buf);
    console.log(`SUCCESS: Written ${outPath} (${(buf.length / 1024 / 1024).toFixed(2)} MB, ${count} particles)`);
    process.exit(0);
  } catch (err) {
    console.error(err);
    chromeProc.kill();
    process.exit(1);
  }
}, 500);
