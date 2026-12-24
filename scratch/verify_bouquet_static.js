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

const cdpPort = 9388;
const profileDir = path.resolve('scratch/chrome-profile-verify-bouquet');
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

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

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
  ws.addEventListener('message', (ev) => {
    const m = JSON.parse(ev.data);
    if (m.method === 'Runtime.consoleAPICalled') {
      console.log('BROWSER LOG:', m.params.type, m.params.args.map((a) => a.value ?? a.description).join(' '));
    }
    if (m.method === 'Runtime.exceptionThrown') {
      console.error('BROWSER ERR:', m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text);
    }
  });
  await sleep(1800);

  await send('Runtime.evaluate', {
    expression: `window.__SET_STAGE__('PROPOSAL')`,
  });
  await sleep(2200);
  const proposalPerf = await send('Runtime.evaluate', {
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
  console.log('Measured Proposal Flower FPS (121k points, SwiftShader):', proposalPerf.result?.value);

  // Jump to EXTENDED_ENDING, scroll directly to roseSection to start countdown immediately
  await send('Runtime.evaluate', {
    expression: `window.__SET_STAGE__('EXTENDED_ENDING')`,
  });
  await sleep(900);

  await send('Runtime.evaluate', {
    expression: `(() => {
      const sections = Array.from(document.querySelectorAll('section'));
      const rose = sections[3]; // Section 4 (MasterRose)
      const track = rose?.closest('[class*="overflow-y"]');
      if (track && rose) track.scrollTop = rose.offsetTop;
      return { trackScrollHeight: track?.scrollHeight, roseTop: rose?.offsetTop, scrollTop: track?.scrollTop };
    })()`,
    returnByValue: true,
  });
  console.log('Triggered MasterRose countdown; waiting 17.5s for automatic unpin...');
  await sleep(17500);

  // Now scroll cleanly into Section 9.5 (bouquet-143) inside the true scrollTrackRef!
  const info = await send('Runtime.evaluate', {
    expression: `(() => {
      const el = document.querySelector('[data-section="bouquet-143"]');
      const track = el?.closest('[class*="overflow-y"]') || el?.parentElement?.parentElement;
      if (track && el) {
        const rect = el.getBoundingClientRect();
        const trackRect = track.getBoundingClientRect();
        track.scrollTop += (rect.top - trackRect.top) + 40;
      }
      if (window.__SET_BOUQUET_143__) {
        window.__SET_BOUQUET_143__({ formation: 1.0, highlight: 0, dissolve: 0, caption: true });
      }
      return {
        hook: Boolean(window.__SET_BOUQUET_143__),
        scrollTop: track?.scrollTop,
        bouquetTopAfter: el?.getBoundingClientRect().top,
      };
    })()`,
    returnByValue: true,
  });
  console.log('Scrolled to bouquet-143:', info.result?.value);
  await sleep(2000);

  // Measure actual FPS over 1.5s while 3D bouquet is active
  const perfRes = await send('Runtime.evaluate', {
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
  console.log('Measured WebGL performance (SwiftShader headless):', perfRes.result?.value);

  // Full-screen completed bouquet screenshot
  const fullShot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(ARTIFACT_DIR, 'bouquet_static_full.png'), Buffer.from(fullShot.data, 'base64'));
  console.log('Saved bouquet_static_full.png');

  // Close-up clip of central rose + "I love you"
  const closeupShot = await send('Page.captureScreenshot', {
    format: 'png',
    clip: { x: 420, y: 10, width: 440, height: 340, scale: 1 },
  });
  fs.writeFileSync(path.join(ARTIFACT_DIR, 'bouquet_closeup_central.png'), Buffer.from(closeupShot.data, 'base64'));
  console.log('Saved bouquet_closeup_central.png');

  // Close-up clip of left rose + lower-left rose + leaves showing curved smaller text clusters
  const sideCloseup = await send('Page.captureScreenshot', {
    format: 'png',
    clip: { x: 320, y: 150, width: 420, height: 380, scale: 1 },
  });
  fs.writeFileSync(path.join(ARTIFACT_DIR, 'bouquet_closeup_side_rose.png'), Buffer.from(sideCloseup.data, 'base64'));
  console.log('Saved bouquet_closeup_side_rose.png');

  // Early "I love you" formation mid-air stage (formation: 0.14)
  await send('Runtime.evaluate', {
    expression: `window.__SET_BOUQUET_143__({ formation: 0.14, highlight: 0, dissolve: 0, caption: false })`,
  });
  await sleep(1300);
  const introShot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(ARTIFACT_DIR, 'bouquet_stage_intro_iloveyou.png'), Buffer.from(introShot.data, 'base64'));
  console.log('Saved bouquet_stage_intro_iloveyou.png');

  // Mid formation: Central rose formed + surrounding upper roses forming (formation: 0.44)
  await send('Runtime.evaluate', {
    expression: `window.__SET_BOUQUET_143__({ formation: 0.44, highlight: 0, dissolve: 0, caption: false })`,
  });
  await sleep(900);
  const midShot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(ARTIFACT_DIR, 'bouquet_stage_mid_central.png'), Buffer.from(midShot.data, 'base64'));
  console.log('Saved bouquet_stage_mid_central.png');

  // Verify forward & reverse scroll between Section 9 (Voice), Section 9.5 (Bouquet), and Section 10 (Final Proposal)
  const scrollVerify = await send('Runtime.evaluate', {
    expression: `(() => {
      const bq = document.querySelector('[data-section="bouquet-143"]');
      const voice = document.querySelector('[data-section="voice-confession"]');
      const proposal = document.querySelector('[data-section="final-proposal"]');
      const track = bq?.closest('[class*="overflow-y"]') || bq?.parentElement?.parentElement;
      if (!track || !bq) return { error: 'missing elements' };
      const getTop = (el) => el ? Math.round(el.getBoundingClientRect().top) : null;

      // Forward to Final Proposal
      if (proposal) track.scrollTop += (proposal.getBoundingClientRect().top - track.getBoundingClientRect().top);
      const afterForward = { scrollTop: Math.round(track.scrollTop), bouquetTop: getTop(bq), proposalTop: getTop(proposal) };

      // Reverse back to Bouquet
      track.scrollTop += (bq.getBoundingClientRect().top - track.getBoundingClientRect().top) + 40;
      const afterReverseBouquet = { scrollTop: Math.round(track.scrollTop), bouquetTop: getTop(bq) };

      // Reverse further to Voice Confession
      if (voice) track.scrollTop += (voice.getBoundingClientRect().top - track.getBoundingClientRect().top);
      const afterReverseVoice = { scrollTop: Math.round(track.scrollTop), voiceTop: getTop(voice), bouquetTop: getTop(bq) };

      return { afterForward, afterReverseBouquet, afterReverseVoice };
    })()`,
    returnByValue: true,
  });
  console.log('Scroll sequence verification (9 <-> 9.5 <-> 10):', scrollVerify.result?.value);

  // Check mobile landscape viewport (844x390)
  await send('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 2, mobile: true });
  await send('Runtime.evaluate', {
    expression: `(() => {
      const el = document.querySelector('[data-section="bouquet-143"]');
      const track = el?.closest('[class*="overflow-y"]') || el?.parentElement?.parentElement;
      if (track && el) {
        const rect = el.getBoundingClientRect();
        const trackRect = track.getBoundingClientRect();
        track.scrollTop += (rect.top - trackRect.top) + 40;
      }
      window.__SET_BOUQUET_143__({ formation: 1.0, highlight: 0, dissolve: 0, caption: true });
    })()`,
  });
  await sleep(1200);
  const mobShot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(ARTIFACT_DIR, 'bouquet_static_mobile_landscape.png'), Buffer.from(mobShot.data, 'base64'));
  console.log('Saved bouquet_static_mobile_landscape.png');
} finally {
  if (ws) ws.close();
  chrome.kill('SIGKILL');
  server.close();
}
