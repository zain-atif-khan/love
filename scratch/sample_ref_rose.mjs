import { spawn } from 'child_process';
import http from 'http';
import fs from 'fs';
import path from 'path';

const REF_IMG = 'C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/.user_uploaded/media_1798113066436_0f6e5cf3.jpg';
const BACKUP_PATH = path.resolve('scratch/love_story.backup.bin');
const BIN_PATH = path.resolve('public/love_story.bin');

const imgB64 = fs.readFileSync(REF_IMG).toString('base64');

const HTML = `<!DOCTYPE html>
<html><body><script>
window.sampleRef = () => new Promise((resolve) => {
  const img = new Image();
  img.onload = () => {
    const cvs = document.createElement('canvas');
    cvs.width = img.width;
    cvs.height = img.height;
    const ctx = cvs.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const data = ctx.getImageData(0, 0, img.width, img.height).data;
    const reds = [];
    const greens = [];
    for (let y = 0; y < img.height; y++) {
      for (let x = 0; x < img.width; x++) {
        const idx = (y * img.width + x) * 4;
        const r = data[idx], g = data[idx + 1], b = data[idx + 2];
        // Flower head: strictly above sepals (y < 0.415 * H) and red
        if (y < img.height * 0.415 && r > 95 && r > g * 2.1 && r > b * 2.1) {
          reds.push([x / img.width, y / img.height, Math.min(1, (r - 95) / 160)]);
        }
        // Sepals, leaves & stem: green pixels above the bottom pink hand mist (y < 0.635 * H)
        else if (y < img.height * 0.635 && g > 65 && g > r * 1.25 && g > b * 1.25) {
          greens.push([x / img.width, y / img.height, Math.min(1, (g - 65) / 190)]);
        }
      }
    }
    resolve({ w: img.width, h: img.height, reds, greens });
  };
  img.src = 'data:image/jpeg;base64,${imgB64}';
});
</script></body></html>`;

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/html' });
  res.end(HTML);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/`;

const chromePath = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
].find((p) => fs.existsSync(p));

const cdpPort = 9398;
const profileDir = path.resolve('scratch/chrome-profile-sample-ref');
fs.mkdirSync(profileDir, { recursive: true });
const chrome = spawn(chromePath, ['--headless=new', `--remote-debugging-port=${cdpPort}`, `--user-data-dir=${profileDir}`, url], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws;
let sampled;
try {
  let wsUrl;
  for (let i = 0; i < 40; i++) {
    await sleep(200);
    try {
      const list = await fetch(`http://127.0.0.1:${cdpPort}/json`).then((r) => r.json());
      if (list[0]?.webSocketDebuggerUrl) { wsUrl = list[0].webSocketDebuggerUrl; break; }
    } catch {}
  }
  ws = new WebSocket(wsUrl);
  await new Promise((r) => (ws.onopen = r));
  let idSeq = 1;
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = idSeq++;
    const onMsg = (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id === id) { ws.removeEventListener('message', onMsg); m.error ? reject(new Error(m.error.message)) : resolve(m.result); }
    };
    ws.addEventListener('message', onMsg);
    ws.send(JSON.stringify({ id, method, params }));
  });
  await send('Runtime.enable');
  await sleep(600);
  const res = await send('Runtime.evaluate', { expression: 'window.sampleRef()', awaitPromise: true, returnByValue: true });
  sampled = res.result.value;
} finally {
  if (ws) ws.close();
  chrome.kill('SIGKILL');
  server.close();
}

console.log('Sampled reference pixels:', { w: sampled.w, h: sampled.h, reds: sampled.reds.length, greens: sampled.greens.length });

// Deterministic shuffle + map into exact existing rose bounds in love_story.bin
function mulberry32(seed) {
  let a = seed;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(14309);
const shuffle = (arr) => {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
  }
};
shuffle(sampled.reds);
shuffle(sampled.greens);

// Compute bounding box of the sampled reference rose
let minX = 1, maxX = 0, minY = 1, maxY = 0;
for (const [x, y] of sampled.reds) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; }
for (const [x, y] of sampled.greens) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; }
const refW = (maxX - minX) * (sampled.w / sampled.h);
const refH = maxY - minY;
const refCx = (minX + maxX) * 0.5;
const refCy = (minY + maxY) * 0.5;

const raw = fs.readFileSync(BACKUP_PATH);
const ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
const count = new Uint32Array(ab, 4, 1)[0];
let off = 8;
const posInitial = new Float32Array(ab, off, count * 3); off += count * 12;
const posRest = new Float32Array(ab, off, count * 3); off += count * 12;
const posTouch = new Float32Array(ab, off, count * 3); off += count * 12;
const partTypes = new Float32Array(ab, off, count); off += count * 4;
const revealOrders = new Float32Array(ab, off, count); off += count * 4;
const sizes = new Float32Array(ab, off, count); off += count * 4;
const colorTs = new Float32Array(ab, off, count);

const roseIndices = [];
for (let i = 0; i < count; i++) if (partTypes[i] <= 1.5) roseIndices.push(i);

const RED_COUNT = 1320;
const HAND_FILL_COUNT = 280;
const GREEN_COUNT = roseIndices.length - RED_COUNT - HAND_FILL_COUNT;

// Map reference rose to slightly smaller, natural size (height ~0.325) with stem seated directly inside man's hand grip
const TARGET_HEIGHT = 0.325;
const scale = TARGET_HEIGHT / refH;
const CX = -0.145;
const CY = 1.385;
const TILT = -0.34;
const cosT = Math.cos(TILT);
const sinT = Math.sin(TILT);

const REST_DX = -0.28, REST_DY = -0.26, REST_DZ = 0.03808177;
const INIT_DX = -0.29304928, INIT_DY = 0.06658370, INIT_DZ = 0.06198616;

for (let k = 0; k < roseIndices.length; k++) {
  const idx = roseIndices[k];
  const isRed = k < RED_COUNT;
  const isHandFill = !isRed && k < RED_COUNT + HAND_FILL_COUNT;

  let tx, ty, tz, pType, rev, sz, colT;
  if (isHandFill) {
    // Complete the missing palm & fingers wrapping naturally over the stem
    const hk = k - RED_COUNT;
    const f = hk / HAND_FILL_COUNT;
    if (f < 0.55) {
      // Palm & wrist bridge
      const u = rand();
      const v = rand() * 2 - 1;
      tx = -0.225 + u * 0.055;
      ty = 1.185 + u * 0.045 + v * 0.018;
      tz = (rand() - 0.5) * 0.02;
    } else {
      // Fingers wrapping in front of the stem
      const fingerIdx = hk % 3;
      const u = rand();
      tx = -0.195 + u * 0.042;
      ty = 1.225 - fingerIdx * 0.012 + Math.sin(u * Math.PI) * 0.008;
      tz = 0.022 + (rand() - 0.5) * 0.008;
    }
    pType = 2;
    rev = 0.35 + rand() * 0.25;
    sz = 0.90 + rand() * 0.30;
    colT = 0.35 + rand() * 0.45;
  } else {
    const src = isRed
      ? sampled.reds[k % sampled.reds.length]
      : sampled.greens[(k - RED_COUNT - HAND_FILL_COUNT) % sampled.greens.length];
    const lx = (src[0] - refCx) * (sampled.w / sampled.h) * scale;
    const ly = -(src[1] - refCy) * scale;
    const lz = (rand() - 0.5) * (isRed ? 0.045 : 0.014);

    tx = CX + (lx * cosT - ly * sinT);
    ty = CY + (lx * sinT + ly * cosT);
    tz = lz;
    pType = isRed ? 0 : 1;
    rev = isRed ? (0.15 + rand() * 0.72) : (0.05 + rand() * 0.55);
    sz = isRed ? (0.86 + rand() * 0.42) : (0.82 + rand() * 0.35);
    colT = src[2];
  }

  const b = idx * 3;
  posTouch[b] = tx; posTouch[b + 1] = ty; posTouch[b + 2] = tz;
  posRest[b] = tx + REST_DX; posRest[b + 1] = ty + REST_DY; posRest[b + 2] = tz + REST_DZ;
  posInitial[b] = tx + INIT_DX; posInitial[b + 1] = ty + INIT_DY; posInitial[b + 2] = tz + INIT_DZ;

  partTypes[idx] = pType;
  revealOrders[idx] = rev;
  sizes[idx] = sz;
  colorTs[idx] = colT;
}

fs.writeFileSync(BIN_PATH, Buffer.from(ab));
console.log('Wrote exact reference-sampled rose to public/love_story.bin:', { total: count, red: RED_COUNT, green: GREEN_COUNT });
