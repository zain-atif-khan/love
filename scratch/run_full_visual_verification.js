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
const port = 9396;
const ARTIFACT_DIR = 'C:\\Users\\SIRI\\.gemini\\antigravity\\brain\\a582f0be-f267-4a2a-aa47-d180b23252be';
const userDataDir = path.join(ARTIFACT_DIR, 'scratch', 'chrome_prof_verify_' + Date.now());

const chromeProc = spawn(chromePath, [
  `--remote-debugging-port=${port}`,
  `--user-data-dir=${userDataDir}`,
  '--headless=new',
  '--window-size=1280,800',
  '--disable-web-security',
  '--enable-webgl',
  '--use-gl=angle',
  '--use-angle=d3d11',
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
      ws.send(JSON.stringify({ id, method, params }));
    });

    console.log('Connected to Chrome DevTools Protocol.');
    await send('Runtime.enable');
    await send('Page.enable');

    async function evaluate(expression) {
      const res = await send('Runtime.evaluate', {
        expression,
        returnByValue: true,
        awaitPromise: true,
      });
      if (res.exceptionDetails) {
        throw new Error(JSON.stringify(res.exceptionDetails));
      }
      return res.result?.value;
    }

    async function captureScreenshot(filename, clip = null) {
      await evaluate(`(() => {
        if (window.__LOVE_STORY_RENDER__) window.__LOVE_STORY_RENDER__();
      })()`);
      await new Promise(r => setTimeout(r, 300));

      const shotParams = { format: 'png' };
      if (clip) shotParams.clip = clip;

      const shotRes = await send('Page.captureScreenshot', shotParams);
      const buf = Buffer.from(shotRes.data, 'base64');
      const fullPath = path.join(ARTIFACT_DIR, filename);
      fs.writeFileSync(fullPath, buf);
      console.log(`Saved screenshot: ${filename} (${buf.length} bytes)`);
    }

    // Explicitly navigate to http://localhost:5173/
    console.log('Navigating to http://localhost:5173/...');
    await send('Page.navigate', { url: 'http://localhost:5173/' });

    // Wait for App to mount
    console.log('Waiting for App to mount...');
    for (let i = 0; i < 40; i++) {
      await new Promise(r => setTimeout(r, 300));
      const ok = await evaluate(`typeof window.__SET_STAGE__ === 'function'`);
      if (ok) break;
    }

    // Switch to PROPOSAL stage
    console.log('Switching to PROPOSAL stage...');
    await evaluate(`window.__SET_STAGE__('PROPOSAL')`);

    for (let i = 0; i < 40; i++) {
      await new Promise(r => setTimeout(r, 300));
      const hasTl = await evaluate(`Boolean(window.__LOVE_STORY_TL__ && window.__LOVE_STORY_STATE__)`);
      if (hasTl) break;
    }

    await evaluate(`window.__LOVE_STORY_TL__.pause()`);

    // -------------------------------------------------------------
    // SHOT 1: Contact Moment (The exact reference composition)
    // manOffer = 1.0, womanReach = 1.0
    // -------------------------------------------------------------
    console.log('\n--- Capturing Master Reference Contact Composition ---');
    await evaluate(`(() => {
      const s = window.__LOVE_STORY_STATE__;
      s.reveal = 1.0;
      s.manOffer = 1.0;
      s.womanReach = 1.0;
      s.wave = 0.0;
      s.freeze = 1.0;
      s.dissolve = 0.0;
      s.alpha = 1.0;
      window.__LOVE_STORY_UPDATE_UNIFORMS__();
    })()`);
    await new Promise(r => setTimeout(r, 400));

    // Full screen shot
    await captureScreenshot('verified_contact_masterpiece_full.png');

    // Zoomed macro shot of rose and both hands:
    await captureScreenshot('verified_contact_hands_rose_zoomed.png', {
      x: 480, y: 160, width: 320, height: 260, scale: 2
    });

    // Super zoomed shot of woman's 5 fingers touching the outer petal
    await captureScreenshot('verified_woman_5_fingers_touch.png', {
      x: 560, y: 190, width: 200, height: 160, scale: 2
    });

    // -------------------------------------------------------------
    // SHOT 2: Approach Pose (Before Contact)
    // manOffer = 1.0, womanReach = 0.0
    // Shows visible gap between woman's hand and rose
    // -------------------------------------------------------------
    console.log('\n--- Capturing Approach Pose with Gap ---');
    await evaluate(`(() => {
      const s = window.__LOVE_STORY_STATE__;
      s.reveal = 1.0;
      s.manOffer = 1.0;
      s.womanReach = 0.0;
      s.wave = 0.0;
      s.freeze = 1.0;
      s.dissolve = 0.0;
      s.alpha = 1.0;
      window.__LOVE_STORY_UPDATE_UNIFORMS__();
    })()`);
    await new Promise(r => setTimeout(r, 400));

    await captureScreenshot('verified_approach_with_gap_zoomed.png', {
      x: 480, y: 160, width: 320, height: 260, scale: 2
    });

    console.log('\n=== ALL SCREENSHOTS SUCCESSFULLY CAPTURED ===');
    chromeProc.kill();
    process.exit(0);
  } catch (err) {
    console.error('Error during verification:', err);
    chromeProc.kill();
    process.exit(1);
  }
}, 400);
