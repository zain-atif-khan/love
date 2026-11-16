import { spawn } from 'child_process';
import http from 'http';
import fs from 'fs';
import path from 'path';

const outDir = 'C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be';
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
const port = 9360;
const userDataDir = path.resolve('scratch/chrome-profile-v8');

const chromeProc = spawn(chromePath, [
  `--remote-debugging-port=${port}`,
  '--headless=new',
  '--disable-gpu',
  '--no-sandbox',
  `--user-data-dir=${userDataDir}`,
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

(async () => {
  try {
    const wsUrl = await waitForWS();
    const ws = new WebSocket(wsUrl);

    let id = 1;
    const callbacks = new Map();

    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && callbacks.has(msg.id)) {
        const { resolve, reject } = callbacks.get(msg.id);
        callbacks.delete(msg.id);
        if (msg.error) reject(msg.error);
        else resolve(msg.result);
      }
    };

    function send(method, params = {}) {
      return new Promise((resolve, reject) => {
        const msgId = id++;
        callbacks.set(msgId, { resolve, reject });
        ws.send(JSON.stringify({ id: msgId, method, params }));
      });
    }

    await new Promise(r => ws.onopen = r);

    await send('Page.enable');
    await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride', {
      width: 1920,
      height: 1080,
      deviceScaleFactor: 1,
      mobile: false
    });

    console.log('Navigating to http://localhost:5173/');
    await send('Page.navigate', { url: 'http://localhost:5173/' });
    await new Promise(r => setTimeout(r, 3500));

    let ready = false;
    for (let i = 0; i < 60; i++) {
      const res = await send('Runtime.evaluate', {
        expression: 'Boolean(window.__LOVE_STORY_TL__ && window.__LOVE_STORY_UPDATE_UNIFORMS__)',
        returnByValue: true
      });
      if (res.result && res.result.value) {
        ready = true;
        break;
      }
      await new Promise(r => setTimeout(r, 500));
    }

    // 1. Contact Moment & Freeze Wave (t = 24.30s)
    await send('Runtime.evaluate', {
      expression: `
        window.__LOVE_STORY_TL__.pause();
        window.__LOVE_STORY_TL__.seek(24.30, false);
        if (window.__LOVE_STORY_UPDATE_UNIFORMS__) {
          window.__LOVE_STORY_UPDATE_UNIFORMS__();
        }
        if (window.__LOVE_STORY_RENDER__) {
          window.__LOVE_STORY_RENDER__();
        }
      `
    });
    await new Promise(r => setTimeout(r, 400));
    const contactShot = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(outDir, 'verification_contact_moment_wave.png'), Buffer.from(contactShot.data, 'base64'));
    console.log('Saved verification_contact_moment_wave.png');

    // 2. Dissolution into Stardust Vortex (t = 27.20s)
    await send('Runtime.evaluate', {
      expression: `
        window.__LOVE_STORY_TL__.pause();
        window.__LOVE_STORY_TL__.seek(27.20, false);
        if (window.__LOVE_STORY_UPDATE_UNIFORMS__) {
          window.__LOVE_STORY_UPDATE_UNIFORMS__();
        }
        if (window.__LOVE_STORY_RENDER__) {
          window.__LOVE_STORY_RENDER__();
        }
      `
    });
    await new Promise(r => setTimeout(r, 400));
    const dissolveShot = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(outDir, 'verification_dissolution_vortex.png'), Buffer.from(dissolveShot.data, 'base64'));
    console.log('Saved verification_dissolution_vortex.png');

    chromeProc.kill();
    process.exit(0);
  } catch (err) {
    console.error('Error:', err);
    chromeProc.kill();
    process.exit(1);
  }
})();
