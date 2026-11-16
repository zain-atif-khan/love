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
const port = 9399;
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

    const img2Path = 'C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/.user_uploaded/media_1794790246516_e780bb5a.jpg';
    const b64_2 = fs.readFileSync(img2Path).toString('base64');

    console.log('Sampling particles from master reference in headless browser...');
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

          const img2 = await loadImg("${b64_2}"); // Master Reference (1024x682)

          const w2 = img2.width, h2 = img2.height;
          const c2 = document.createElement('canvas');
          c2.width = w2; c2.height = h2;
          const ctx2 = c2.getContext('2d');
          ctx2.drawImage(img2, 0, 0);
          const d2 = ctx2.getImageData(0, 0, w2, h2).data;

          const scale = 260.0;
          const originX = 512.0;
          const originY = 633.0;

          const OFFER_DX = 0.28;
          const OFFER_DY = 0.24;
          const OFFER_DZ = -0.04;

          let seed = 987654321;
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

          // -------------------------------------------------------------
          // 1. ROSE FLOWER HEAD (RED ONLY, partType = 0.0)
          // -------------------------------------------------------------
          let roseBloomCount = 0;
          for (let y = 190; y <= 248; y++) {
            for (let x = 440; x <= 510; x++) {
              const idx = (y * w2 + x) * 4;
              const r = d2[idx], g = d2[idx+1], b = d2[idx+2];
              const bri = (r + g + b) / 3;

              const isRedPetal = (r > 40 && r > g * 1.30 && r > b * 1.30) ||
                                 (r > 70 && (g < 50 || b < 55));

              if (!isRedPetal) continue;

              let samples = 2;
              if (bri > 130) samples = 3;

              for (let s = 0; s < samples; s++) {
                const jx = (s === 0) ? 0 : (rand() - 0.5) * 0.75;
                const jy = (s === 0) ? 0 : (rand() - 0.5) * 0.75;
                const px = x + jx;
                const py = y + jy;

                const centerRoseX = 475.0, centerRoseY = 225.0;
                const distR = Math.hypot(px - centerRoseX, py - centerRoseY);
                const pz = 0.020 + 0.035 * Math.cos(Math.min(Math.PI * 0.5, distR / 35.0)) + (rand() - 0.5) * 0.012;

                const touch = toWorld(px, py, pz);
                const rest = [touch[0] - OFFER_DX, touch[1] - OFFER_DY, touch[2] - OFFER_DZ];

                const colorT = Math.min(1.0, Math.max(0.0, (r - 40) / 190.0));
                allParticles.push({
                  rest, touch,
                  partType: 0.0, // RED PETAL
                  revealOrder: 0.02 + 0.16 * (distR / 45.0),
                  size: 1.30 + 0.40 * rand(),
                  colorT,
                  random: rand()
                });
                roseBloomCount++;
              }
            }
          }

          // Gentle solid inner bud infill (450 particles)
          for (let i = 0; i < 450; i++) {
            const angle = rand() * Math.PI * 2.0;
            const r = Math.sqrt(rand()) * 16.0;
            const px = 475.0 + Math.cos(angle) * r;
            const py = 225.0 + Math.sin(angle) * r;
            const pz = 0.022 + (rand() - 0.5) * 0.015;

            const touch = toWorld(px, py, pz);
            const rest = [touch[0] - OFFER_DX, touch[1] - OFFER_DY, touch[2] - OFFER_DZ];

            allParticles.push({
              rest, touch,
              partType: 0.0,
              revealOrder: 0.01 + rand() * 0.04,
              size: 1.25 + 0.30 * rand(),
              colorT: 0.15 + 0.35 * rand(),
              random: rand()
            });
            roseBloomCount++;
          }

          // -------------------------------------------------------------
          // 2. ROSE STEM, CALYX & LEAVES (GREEN ONLY, partType = 1.0)
          // -------------------------------------------------------------
          let stemLeafCount = 0;
          for (let y = 246; y <= 325; y++) {
            for (let x = 440; x <= 505; x++) {
              const idx = (y * w2 + x) * 4;
              const r = d2[idx], g = d2[idx+1], b = d2[idx+2];
              const bri = (r + g + b) / 3;

              if (bri < 25) continue;

              const isCalyx = (x >= 463 && x <= 486 && y >= 246 && y <= 260);
              const isStemAboveHand = (x >= 470 && x <= 474 && y >= 248 && y <= 278);
              const isStemInsideHand = (x >= 470 && x <= 474 && y > 278 && y <= 315);
              const isStemBelowHand = (x >= 470 && x <= 474 && y > 315 && y <= 325);
              const isLeftLeaf = (x >= 440 && x <= 468 && y >= 250 && y <= 280 && (x + y * 0.4 < 555));
              const isRightLeaf = (x >= 476 && x <= 505 && y >= 250 && y <= 276);

              if (isCalyx || isStemAboveHand || isStemInsideHand || isStemBelowHand || isLeftLeaf || isRightLeaf) {
                let samples = 2;
                if (bri > 120) samples = 3;

                for (let s = 0; s < samples; s++) {
                  const jx = (s === 0) ? 0 : (rand() - 0.5) * 0.70;
                  const jy = (s === 0) ? 0 : (rand() - 0.5) * 0.70;
                  const px = x + jx;
                  const py = y + jy;

                  let pz = 0.020 + (rand() - 0.5) * 0.012;
                  if (isStemInsideHand) {
                    pz = -0.015 + (rand() - 0.5) * 0.008;
                  }

                  const touch = toWorld(px, py, pz);
                  const rest = [touch[0] - OFFER_DX, touch[1] - OFFER_DY, touch[2] - OFFER_DZ];

                  const colorT = 0.40 + 0.55 * (bri / 220.0);
                  allParticles.push({
                    rest, touch,
                    partType: 1.0, // GREEN STEM & LEAF
                    revealOrder: 0.18 + 0.06 * ((y - 246) / 80.0),
                    size: 1.25 + 0.30 * rand(),
                    colorT,
                    random: rand()
                  });
                  stemLeafCount++;
                }
              }
            }
          }

          // -------------------------------------------------------------
          // 3. MAN AND HIS ROSE-GRIPPING HAND (partType = 3.0 / 3.5)
          // -------------------------------------------------------------
          let manCount = 0;
          for (let y = 0; y < h2; y++) {
            for (let x = 0; x < w2; x++) {
              if (x >= 490) continue;

              if (x >= 440 && x <= 512 && y >= 190 && y <= 248) continue;
              if (x >= 440 && x <= 505 && y >= 249 && y <= 280) {
                const isCalyx = (x >= 463 && x <= 486 && y <= 260);
                const isLeftLeaf = (x >= 440 && x <= 468 && (x + y * 0.4 < 555));
                const isRightLeaf = (x >= 476 && x <= 505 && y <= 276);
                if (isCalyx || isLeftLeaf || isRightLeaf) continue;
              }

              const idx = (y * w2 + x) * 4;
              const r = d2[idx], g = d2[idx+1], b = d2[idx+2];
              const bri = (r + g + b) / 3;

              if (bri < 15) continue;

              const isGripHand = (x >= 452 && x <= 488 && y >= 275 && y <= 325);
              const isOfferingArm = (x >= 330 && x <= 488 && y >= 245 && y <= 360 && (y - 0.65 * x > 10 || x > 375));

              let samples = 1;
              if (bri > 120) samples = 2;
              else if (bri < 30 && rand() > 0.65) continue;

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
                  colorT: Math.min(1.0, Math.max(0.0, (bri - 20) / 190.0)),
                  random: rand()
                });
                manCount++;
              }
            }
          }

          // -------------------------------------------------------------
          // 4. WOMAN BODY & FLOWING BALLGOWN (partType = 4.0)
          // -------------------------------------------------------------
          let womanBodyCount = 0;
          for (let y = 0; y < h2; y++) {
            for (let x = 490; x < w2; x++) {
              if (x >= 490 && x <= 590 && y >= 185 && y <= 255) continue;
              if (x <= 512 && y >= 190 && y <= 248) continue;

              const idx = (y * w2 + x) * 4;
              const r = d2[idx], g = d2[idx+1], b = d2[idx+2];
              const bri = (r + g + b) / 3;

              if (bri < 15) continue;

              let samples = 1;
              if (bri > 140) samples = 2;
              else if (bri < 30 && rand() > 0.65) continue;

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
                  revealOrder: 0.58 + 0.38 * ((py - 55) / 580.0),
                  size: 1.25 + 0.35 * rand(),
                  colorT: Math.min(1.0, Math.max(0.0, (bri - 20) / 190.0)),
                  random: rand()
                });
                womanBodyCount++;
              }
            }
          }

          // -------------------------------------------------------------
          // 5. WOMAN REACHING ARM & 5-FINGER HAND (partType = 4.5)
          // Preserves exact master anatomy with flawless reach-interpolate
          // -------------------------------------------------------------
          let womanArmCount = 0;
          for (let y = 185; y <= 255; y++) {
            for (let x = 490; x <= 590; x++) {
              if (x <= 506 && y >= 195 && y <= 245) continue;
              const idx = (y * w2 + x) * 4;
              const r = d2[idx], g = d2[idx+1], b = d2[idx+2];
              const bri = (r + g + b) / 3;

              if (bri < 22) continue;
              if (r > 120 && g < 40 && b < 45) continue;

              let samples = 2;
              if (x <= 545) samples = 3; // Dense 5-finger articulation

              for (let s = 0; s < samples; s++) {
                const jx = (s === 0) ? 0 : (rand() - 0.5) * 0.70;
                const jy = (s === 0) ? 0 : (rand() - 0.5) * 0.70;
                const px = x + jx;
                const py = y + jy;

                const pz = 0.020 + (rand() - 0.5) * 0.025;
                const touch = toWorld(px, py, pz);

                // Morph from Approach (gap) to Contact (touching outer petal)
                // From shoulder (x = 590) to fingertips (x = 507)
                const armT = Math.min(1.0, Math.max(0.0, (590.0 - px) / 83.0));
                // In Approach pose (rest), pull hand back along arm axis by +0.045 in X (visible 12px gap)
                const restX = touch[0] + 0.046 * armT;
                const restY = touch[1] + 0.006 * armT;
                const restZ = touch[2];
                const rest = [restX, restY, restZ];

                const revealOrder = 0.65 + 0.12 * ((590.0 - px) / 83.0);
                const colorT = Math.min(1.0, Math.max(0.0, (bri - 20) / 190.0));

                allParticles.push({
                  rest, touch,
                  partType: 4.5,
                  revealOrder,
                  size: 1.25 + 0.35 * rand(),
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
    console.log('Master Polished Sampling Complete! Stats:', {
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
