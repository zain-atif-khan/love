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
const port = 9352;
const userDataDir = path.resolve('scratch/chrome-profile-v7');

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

    // Seek to Before-Touch at t = 22.80s
    await send('Runtime.evaluate', {
      expression: `
        window.__LOVE_STORY_TL__.pause();
        window.__LOVE_STORY_TL__.seek(22.80, false);
        if (window.__LOVE_STORY_UPDATE_UNIFORMS__) {
          window.__LOVE_STORY_UPDATE_UNIFORMS__();
        }
        if (window.__LOVE_STORY_RENDER__) {
          window.__LOVE_STORY_RENDER__();
        }
      `
    });

    // 1. Woman Hand Macro: Move camera to look closely at the woman's 5 fingers reaching for rose
    await send('Runtime.evaluate', {
      expression: `
        const canvas = window.__LOVE_STORY_CANVAS__;
        const r3f = canvas.__r3f;
        if (r3f && r3f.root && r3f.root.store) {
          const state = r3f.root.store.getState();
          const cam = state.camera;
          // Look directly at rose & woman hand: x: 0.05, y: 1.53, z: 0.95
          cam.position.set(0.05, 1.53, 0.95);
          cam.lookAt(0.05, 1.53, 0.0);
          cam.updateProjectionMatrix();
          state.gl.render(state.scene, cam);
        }
      `
    });
    await new Promise(r => setTimeout(r, 300));
    const handMacro = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(outDir, 'macro_woman_hand_5fingers_gap.png'), Buffer.from(handMacro.data, 'base64'));
    console.log('Saved macro_woman_hand_5fingers_gap.png');

    // 2. Man Hand & Rose Macro: Look directly at man hand holding rose stem
    await send('Runtime.evaluate', {
      expression: `
        const canvas = window.__LOVE_STORY_CANVAS__;
        const r3f = canvas.__r3f;
        if (r3f && r3f.root && r3f.root.store) {
          const state = r3f.root.store.getState();
          const cam = state.camera;
          cam.position.set(-0.12, 1.35, 1.10);
          cam.lookAt(-0.12, 1.35, 0.0);
          cam.updateProjectionMatrix();
          state.gl.render(state.scene, cam);
        }
      `
    });
    await new Promise(r => setTimeout(r, 300));
    const manHandMacro = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(outDir, 'macro_man_hand_rose_stem.png'), Buffer.from(manHandMacro.data, 'base64'));
    console.log('Saved macro_man_hand_rose_stem.png');

    chromeProc.kill();
    process.exit(0);
  } catch (err) {
    console.error('Error:', err);
    chromeProc.kill();
    process.exit(1);
  }
})();
