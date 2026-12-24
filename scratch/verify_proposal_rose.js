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

const cdpPort = 9397;
const profileDir = path.resolve('scratch/chrome-profile-verify-proposal-rose');
fs.mkdirSync(profileDir, { recursive: true });

const chrome = spawn(
  chromePath,
  [
    '--headless=new',
    `--remote-debugging-port=${cdpPort}`,
    `--user-data-dir=${profileDir}`,
    '--window-size=1280,820',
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
      if (page?.webSocketDebuggerUrl) {
        wsUrl = page.webSocketDebuggerUrl;
        break;
      }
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
  await sleep(1600);

  await send('Runtime.evaluate', { expression: `window.__SET_STAGE__('PROPOSAL')` });
  await sleep(2200);

  // Seek to before-contact (woman's hand approaching) and contact pose
  await send('Runtime.evaluate', {
    expression: `(() => {
      if (window.__LOVE_STORY_TL__) {
        window.__LOVE_STORY_TL__.pause(21.4);
      }
      if (window.__LOVE_STORY_RENDER__) window.__LOVE_STORY_RENDER__();
    })()`,
  });
  await sleep(500);
  const fullShot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(ARTIFACT_DIR, 'proposal_rose_full_before_contact.png'), Buffer.from(fullShot.data, 'base64'));
  console.log('Saved proposal_rose_full_before_contact.png');

  const closeupBefore = await send('Page.captureScreenshot', {
    format: 'png',
    clip: { x: 470, y: 150, width: 320, height: 280, scale: 1 },
  });
  fs.writeFileSync(path.join(ARTIFACT_DIR, 'proposal_rose_closeup_before_contact.png'), Buffer.from(closeupBefore.data, 'base64'));
  console.log('Saved proposal_rose_closeup_before_contact.png');

  // Seek to contact pose
  await send('Runtime.evaluate', {
    expression: `(() => {
      if (window.__LOVE_STORY_TL__) {
        window.__LOVE_STORY_TL__.pause(23.8);
      }
      if (window.__LOVE_STORY_RENDER__) window.__LOVE_STORY_RENDER__();
    })()`,
  });
  await sleep(500);
  const fullContact = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(ARTIFACT_DIR, 'proposal_rose_full_contact.png'), Buffer.from(fullContact.data, 'base64'));
  console.log('Saved proposal_rose_full_contact.png');
} finally {
  if (ws) ws.close();
  chrome.kill('SIGKILL');
  server.close();
}
