import { spawn } from 'child_process';
import http from 'http';
import fs from 'fs';
import path from 'path';

const DIST_DIR = path.resolve('dist');
const ARTIFACT_DIR = 'C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be';

const MIME = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.bin': 'application/octet-stream',
  '.points': 'application/octet-stream',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
};

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  let filePath = path.join(DIST_DIR, urlPath === '/' ? 'index.html' : urlPath);
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST_DIR, 'index.html');
  }
  const ext = path.extname(filePath);
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

await new Promise((r) => server.listen(0, '127.0.0.1', r));
const baseUrl = `http://127.0.0.1:${server.address().port}/`;
const chromePath = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
].find((p) => fs.existsSync(p));

const cdpPort = 9403;
const profileDir = path.resolve('scratch/chrome-profile-verify-exact-bouquet');
fs.mkdirSync(profileDir, { recursive: true });

const chrome = spawn(
  chromePath,
  [
    '--headless=new',
    `--remote-debugging-port=${cdpPort}`,
    `--user-data-dir=${profileDir}`,
    '--window-size=1280,960',
    '--use-gl=angle',
    '--use-angle=swiftshader-webgl',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--autoplay-policy=no-user-gesture-required',
    baseUrl,
  ],
  { stdio: 'ignore' }
);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws;
try {
  let wsUrl;
  for (let i = 0; i < 40; i++) {
    await sleep(250);
    try {
      const list = await fetch(`http://127.0.0.1:${cdpPort}/json`).then((r) => r.json());
      const page = list.find((t) => t.type === 'page');
      if (page?.webSocketDebuggerUrl) { wsUrl = page.webSocketDebuggerUrl; break; }
    } catch {}
  }

  ws = new WebSocket(wsUrl);
  await new Promise((r) => (ws.onopen = r));
  let idSeq = 1;
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = idSeq++;
      const onMsg = (ev) => {
        const msg = JSON.parse(ev.data);
        if (msg.id === id) {
          ws.removeEventListener('message', onMsg);
          if (msg.error) reject(new Error(msg.error.message));
          else resolve(msg.result);
        }
      };
      ws.addEventListener('message', onMsg);
      ws.send(JSON.stringify({ id, method, params }));
    });

  await send('Runtime.enable');
  await send('Page.enable');
  const errors = [];
  ws.addEventListener('message', (ev) => {
    const m = JSON.parse(ev.data);
    if (m.method === 'Runtime.exceptionThrown') {
      errors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text);
    }
  });

  await sleep(1600);
  await send('Runtime.evaluate', { expression: `window.__SET_STAGE__('EXTENDED_ENDING')` });
  for (let i = 0; i < 40; i++) {
    await sleep(250);
    const ready = await send('Runtime.evaluate', {
      expression: `Boolean(document.querySelector('[data-section="bouquet-143"]'))`,
      returnByValue: true,
    });
    if (ready.result?.value) break;
  }

  // Trigger MasterRose countdown so scrollTrack unpins cleanly
  await send('Runtime.evaluate', {
    expression: `(() => {
      const sections = Array.from(document.querySelectorAll('section'));
      const rose = sections[3];
      const track = rose?.closest('[class*="overflow-y"]');
      if (track && rose) track.scrollTop = rose.offsetTop;
    })()`,
  });
  await sleep(19000);

  // Scroll cleanly into bouquet-143 and click Skip to inspect final completed frame
  await send('Runtime.evaluate', {
    expression: `(() => {
      const sec = document.querySelector('[data-section="bouquet-143"]');
      const track = sec?.closest('[class*="overflow-y"]');
      if (track && sec) {
        track.style.overflowY = 'auto';
        track.scrollTop += (sec.getBoundingClientRect().top - track.getBoundingClientRect().top) + 40;
      }
    })()`,
  });
  // Capture mid-formation top-to-bottom particle cascade (~5.5s in) before clicking Skip
  await sleep(5500);
  const midShot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(ARTIFACT_DIR, 'bouquet_mid_top_to_bottom.png'), Buffer.from(midShot.data, 'base64'));
  console.log('Saved bouquet_mid_top_to_bottom.png');

  await send('Runtime.evaluate', {
    expression: `document.querySelector('[data-section="bouquet-143"] button')?.click()`,
  });
  await sleep(800);

  const shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(ARTIFACT_DIR, 'bouquet_exact_final.png'), Buffer.from(shot.data, 'base64'));
  console.log('Saved bouquet_exact_final.png, errors:', errors.length);
} finally {
  if (ws) ws.close();
  chrome.kill('SIGKILL');
  server.close();
}
