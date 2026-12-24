import { spawn } from 'child_process';
import http from 'http';
import fs from 'fs';
import path from 'path';

const REF_IMG = 'C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/.user_uploaded/media_1798137965122_a9bf0bcb.jpg';
const PTS_PATH = path.resolve('src/scene/bouquet143.points');
const PHRASES_PATH = path.resolve('src/scene/bouquetPhrases.json');
const PTS_BACKUP = path.resolve('scratch/bouquet143.backup.points');
const PHRASES_BACKUP = path.resolve('scratch/bouquetPhrases.backup.json');

if (!fs.existsSync(PTS_BACKUP)) fs.copyFileSync(PTS_PATH, PTS_BACKUP);
if (!fs.existsSync(PHRASES_BACKUP)) fs.copyFileSync(PHRASES_PATH, PHRASES_BACKUP);

const imgB64 = fs.readFileSync(REF_IMG).toString('base64');

const HTML = `<!DOCTYPE html>
<html><body><script>
window.sampleExactBouquet = () => new Promise((resolve) => {
  const img = new Image();
  img.onload = () => {
    const cvs = document.createElement('canvas');
    cvs.width = 1200;
    cvs.height = 1300;
    const ctx = cvs.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, 1200, 1300);
    // Preserve aspect ratio centered in 1200x1300 reference frame
    const scale = Math.min(1200 / img.width, 1300 / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    const dx = (1200 - dw) * 0.5;
    const dy = (1300 - dh) * 0.5;
    ctx.drawImage(img, dx, dy, dw, dh);

    const data = ctx.getImageData(0, 0, 1200, 1300).data;
    const pts = [];
    // Sample every 2px grid (x += 2, y += 2) with bright caption/face super-sampling (1px step on caption & face words!)
    for (let y = 2; y < 1298; y += 2) {
      for (let x = 2; x < 1198; x += 2) {
        const idx = (y * 1200 + x) * 4;
        const r = data[idx], g = data[idx + 1], b = data[idx + 2];
        const lum = r * 0.299 + g * 0.587 + b * 0.114;
        if (lum < 18 && r < 26) continue;

        let group = 'stems';
        let part = 'body';
        const nx = x / 1200, ny = y / 1300;
        const isBrightText = r > 150 && g > 105 && b > 105;

        if (ny >= 0.80) {
          group = 'caption';
          part = ny >= 0.90 ? 'dedication' : 'heading';
        } else if (ny >= 0.55 && g > r * 1.1 && g > b * 1.1 && nx >= 0.14 && nx <= 0.86) {
          group = 'stems';
          part = 'stem';
        } else if (ny >= 0.57 && ny < 0.78 && r > g * 1.35) {
          group = 'bow';
          part = 'ribbon';
        } else if (g > r * 1.15 && ny >= 0.44 && ny < 0.68) {
          group = 'leaves';
          part = 'blade';
        } else if (ny < 0.28 && nx > 0.28 && nx < 0.72) {
          group = 'crown';
          part = (isBrightText && ny > 0.12 && ny < 0.21 && nx > 0.39 && nx < 0.61) ? 'face' : 'petal';
        } else if (ny < 0.47 && nx <= 0.36) {
          group = 'left';
          part = (isBrightText && ny > 0.28 && ny < 0.36 && nx > 0.19 && nx < 0.35) ? 'face' : 'petal';
        } else if (ny < 0.47 && nx >= 0.64) {
          group = 'right';
          part = (isBrightText && ny > 0.28 && ny < 0.36 && nx > 0.65 && nx < 0.81) ? 'face' : 'petal';
        } else if (ny >= 0.25 && ny < 0.47 && nx > 0.36 && nx < 0.64) {
          group = 'center';
          part = (isBrightText && ny > 0.30 && ny < 0.39 && nx > 0.41 && nx < 0.59) ? 'face' : 'petal';
        } else if (ny >= 0.39 && ny < 0.60 && nx < 0.50) {
          group = 'front left';
          part = (isBrightText && ny > 0.42 && ny < 0.51 && nx > 0.28 && nx < 0.44) ? 'face' : 'petal';
        } else if (ny >= 0.39 && ny < 0.60 && nx >= 0.50) {
          group = 'front right';
          part = (isBrightText && ny > 0.43 && ny < 0.51 && nx > 0.54 && nx < 0.76) ? 'face' : 'petal';
        }

        const z = group === 'caption' ? 0 : group === 'crown' ? 1 : group === 'center' ? 4 : group.startsWith('front') ? 5 : 2;
        pts.push({ x, y, z, r, g, b, group, part });
      }
    }

    // Extra dense 1px pass over the "143 languages. One feeling. Only you." caption so typography shines crisp & bright!
    for (let y = 1040; y < 1296; y += 1) {
      for (let x = 220; x < 980; x += 1) {
        if ((x + y) % 2 === 0) continue; // complement the 2px pass cleanly
        const idx = (y * 1200 + x) * 4;
        const r = data[idx], g = data[idx + 1], b = data[idx + 2];
        const lum = r * 0.299 + g * 0.587 + b * 0.114;
        if (lum < 35) continue;
        pts.push({
          x, y, z: 0,
          r, g, b,
          group: 'caption',
          part: y >= 1170 ? 'dedication' : 'heading',
        });
      }
    }
    resolve({ totalSampled: pts.length, pts });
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

const cdpPort = 9401;
const profileDir = path.resolve('scratch/chrome-profile-exact-bouquet');
fs.mkdirSync(profileDir, { recursive: true });
const chrome = spawn(chromePath, ['--headless=new', `--remote-debugging-port=${cdpPort}`, `--user-data-dir=${profileDir}`, url], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws, sampled;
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
  await sleep(700);
  const res = await send('Runtime.evaluate', { expression: 'window.sampleExactBouquet()', awaitPromise: true, returnByValue: true });
  sampled = res.result.value;
} finally {
  if (ws) ws.close();
  chrome.kill('SIGKILL');
  server.close();
}

let pts = sampled.pts;
// Keep within ~145,000 crisp points so weight matches original 1.2 MB asset
const MAX_PTS = 145000;
if (pts.length > MAX_PTS) {
  const step = pts.length / MAX_PTS;
  const kept = [];
  for (let i = 0; i < MAX_PTS; i++) kept.push(pts[Math.floor(i * step)]);
  pts = kept;
}

// Group points cleanly by [group, part] for bouquetPhrases.json
const buckets = new Map();
for (const p of pts) {
  const key = `${p.group}|${p.part}`;
  if (!buckets.has(key)) buckets.set(key, []);
  buckets.get(key).push(p);
}

const ordered = [];
const ranges = [];
for (const [key, list] of buckets.entries()) {
  const [group, part] = key.split('|');
  for (const p of list) ordered.push(p);
  // Split into natural chunks of ~1200 points so flight waves ripple organically
  const chunkSize = 1200;
  const lengths = [];
  for (let i = 0; i < list.length; i += chunkSize) {
    lengths.push(Math.min(chunkSize, list.length - i));
  }
  ranges.push([group, part, lengths]);
}

// Pack 8-byte binary points (uint16 x*32, uint16 y*32, uint8 z, uint8 r, g, b)
const buf = Buffer.alloc(ordered.length * 8);
let seed = 143;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

for (let i = 0; i < ordered.length; i++) {
  const p = ordered[i];
  const off = i * 8;
  // Subpixel jitter < 0.45px breaks up 2px grid regularity while remaining exact
  const px = Math.min(1199.9, Math.max(0, p.x + (rand() - 0.5) * 0.75));
  const py = Math.min(1299.9, Math.max(0, p.y + (rand() - 0.5) * 0.75));
  buf.writeUInt16LE(Math.round(px * 32), off);
  buf.writeUInt16LE(Math.round(py * 32), off + 2);
  buf.writeUInt8(p.z & 255, off + 4);
  // Vivid reference colors (gentle boost on greens/reds/pinks so additive shader renders rich & bright)
  const boost = p.group === 'caption' ? 1.18 : p.group === 'leaves' || p.group === 'stems' ? 1.30 : p.group === 'bow' ? 1.25 : 1.18;
  buf.writeUInt8(Math.min(255, Math.round(p.r * boost)), off + 5);
  buf.writeUInt8(Math.min(255, Math.round(p.g * boost)), off + 6);
  buf.writeUInt8(Math.min(255, Math.round(p.b * boost)), off + 7);
}

fs.writeFileSync(PTS_PATH, buf);
fs.writeFileSync(PHRASES_PATH, JSON.stringify(ranges));
console.log('Generated exact bouquet143.points:', {
  totalSampled: sampled.totalSampled,
  packedPoints: ordered.length,
  bytes: buf.byteLength,
  groups: ranges.length,
});
