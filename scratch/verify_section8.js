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
console.log('Serving dist at', baseUrl);

const chromePath = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
].find((p) => fs.existsSync(p));

const cdpPort = 9391;
const profileDir = path.resolve('scratch/chrome-profile-verify-sec8');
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
  const errors = [];
  ws.addEventListener('message', (ev) => {
    const m = JSON.parse(ev.data);
    if (m.method === 'Runtime.exceptionThrown') {
      const err = m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text;
      errors.push(err);
      console.error('BROWSER ERR:', err);
    }
  });

  await sleep(1800);
  await send('Runtime.evaluate', { expression: `window.__SET_STAGE__('EXTENDED_ENDING')` });

  // Wait until Section 8 mounts
  let mounted = null;
  for (let i = 0; i < 40; i++) {
    await sleep(300);
    const check = await send('Runtime.evaluate', {
      expression: `Boolean(document.querySelector('[data-section="two-lives-one-story"]') && window.__SEEK_TWO_LIVES__)`,
      returnByValue: true,
    });
    if (check.result?.value) {
      mounted = true;
      break;
    }
  }
  console.log('Section 8 mounted:', mounted);
  if (!mounted) throw new Error('Section 8 did not mount');

  // Align viewport directly to Section 8
  const alignInfo = await send('Runtime.evaluate', {
    expression: `(() => {
      const sec = document.querySelector('[data-section="two-lives-one-story"]');
      const track = sec?.closest('[class*="overflow-y"]');
      if (track && sec) track.scrollTop = sec.offsetTop;
      return { found: Boolean(sec), hasSeek: Boolean(window.__SEEK_TWO_LIVES__), top: sec?.getBoundingClientRect().top };
    })()`,
    returnByValue: true,
  });
  console.log('Entered Section 8:', alignInfo.result?.value);
  await sleep(600);

  const shots = [
    { file: 'sec8_1_intro.png', t: 2.0 },
    { file: 'sec8_2_intro_dissolve.png', t: 3.7 },
    { file: 'sec8_3_names.png', t: 11.5 },
    { file: 'sec8_4_streams.png', t: 16.2 },
    { file: 'sec8_5_heart_initials.png', t: 26.8 },
    { file: 'sec8_6_heartbeat.png', t: 27.38 },
    { file: 'sec8_7_closing_desktop.png', t: 40.5 },
  ];

  for (const s of shots) {
    await send('Runtime.evaluate', {
      expression: `window.__SEEK_TWO_LIVES__(${s.t})`,
      awaitPromise: true,
    });
    await sleep(320);
    const shot = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(ARTIFACT_DIR, s.file), Buffer.from(shot.data, 'base64'));
    console.log('Saved', s.file, 'at t=' + s.t);
  }

  // Measure FPS during active heart/monogram render
  const fpsRes = await send('Runtime.evaluate', {
    expression: `new Promise(resolve => {
      let frames = 0;
      const t0 = performance.now();
      function step() {
        frames++;
        if (performance.now() - t0 >= 1500) {
          resolve({ fps: Math.round((frames * 1000) / (performance.now() - t0)), frames });
        } else requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    })`,
    awaitPromise: true,
    returnByValue: true,
  });
  console.log('Section 8 SwiftShader FPS:', fpsRes.result?.value);

  // Mobile landscape closing check (844x390)
  await send('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 2, mobile: true });
  await send('Runtime.evaluate', {
    expression: `(() => {
      const sec = document.querySelector('[data-section="two-lives-one-story"]');
      const track = sec?.closest('[class*="overflow-y"]');
      if (track && sec) track.scrollTop = sec.offsetTop;
      return window.__SEEK_TWO_LIVES__(40.5);
    })()`,
    awaitPromise: true,
  });
  await sleep(450);
  const mobShot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(ARTIFACT_DIR, 'sec8_8_closing_mobile_landscape.png'), Buffer.from(mobShot.data, 'base64'));
  console.log('Saved sec8_8_closing_mobile_landscape.png');

  // Verify Skip releases pin and reveals "Scroll to continue."
  const skipResult = await send('Runtime.evaluate', {
    expression: `(() => {
      const sec = document.querySelector('[data-section="two-lives-one-story"]');
      const btn = sec?.querySelector('button');
      if (btn) btn.click();
      const track = sec?.closest('[class*="overflow-y"]');
      return {
        phase: sec?.dataset.phase,
        progress: window.__TWO_LIVES_PROGRESS__,
        overflowY: track?.style.overflowY,
        cueVisible: sec ? !sec.querySelector('p:last-of-type')?.hidden : false,
      };
    })()`,
    returnByValue: true,
  });
  console.log('After Skip:', skipResult.result?.value);
  console.log('Runtime errors count:', errors.length);
} finally {
  if (ws) ws.close();
  chrome.kill('SIGKILL');
  server.close();
}
