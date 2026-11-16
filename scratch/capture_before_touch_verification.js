import { spawn } from 'child_process';
import http from 'http';
import fs from 'fs';
import path from 'path';

const outDir = 'C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be';
if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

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
const port = 9345;
const userDataDir = path.resolve('scratch/chrome-profile-v6');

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

    await new Promise(r => setTimeout(r, 2000));

    // Switch stage immediately to PROPOSAL
    await send('Runtime.evaluate', {
      expression: 'if (window.__SET_STAGE__) window.__SET_STAGE__("PROPOSAL");'
    });

    let ready = false;
    for (let i = 0; i < 60; i++) {
      await send('Runtime.evaluate', {
        expression: 'if (window.__SET_STAGE__) window.__SET_STAGE__("PROPOSAL");'
      });
      const res = await send('Runtime.evaluate', {
        expression: 'Boolean(window.__LOVE_STORY_TL__ && window.__LOVE_STORY_UPDATE_UNIFORMS__)',
        returnByValue: true
      });
      if (res.result && res.result.value) {
        console.log(`Ready at check ${i}!`);
        ready = true;
        break;
      }
      await new Promise(r => setTimeout(r, 500));
    }
    if (!ready) {
      throw new Error('Timeout waiting for LoveStoryExperience');
    }

    // Capture the Before-Touch Frame at t = 22.80s
    // (manOffer = 1.0, womanReach = 1.0, contact = 0.0, reveal = 1.0)
    console.log('Seeking to Before-Touch frame (t = 22.80s)...');
    const stateEval = await send('Runtime.evaluate', {
      expression: `
        window.__LOVE_STORY_TL__.pause();
        window.__LOVE_STORY_TL__.seek(22.80, false);
        if (window.__LOVE_STORY_UPDATE_UNIFORMS__) {
          window.__LOVE_STORY_UPDATE_UNIFORMS__();
        }
        if (window.__LOVE_STORY_RENDER__) {
          window.__LOVE_STORY_RENDER__();
        }
        JSON.stringify({
          t: 22.80,
          reveal: window.__LOVE_STORY_UNIFORMS__.uRevealProgress.value,
          manOffer: window.__LOVE_STORY_UNIFORMS__.uManOfferProgress.value,
          womanReach: window.__LOVE_STORY_UNIFORMS__.uWomanReachProgress.value,
          contact: window.__LOVE_STORY_UNIFORMS__.uContactProgress ? window.__LOVE_STORY_UNIFORMS__.uContactProgress.value : 0,
          freeze: window.__LOVE_STORY_UNIFORMS__.uFreeze.value,
          dissolve: window.__LOVE_STORY_UNIFORMS__.uDissolveProgress.value
        });
      `,
      returnByValue: true
    });
    console.log('State at Before-Touch:', stateEval.result.value);

    // Wait a brief moment for render buffer
    await new Promise(r => setTimeout(r, 500));

    // 1. Full view
    const fullShot = await send('Page.captureScreenshot', { format: 'png' });
    const fullPath = path.join(outDir, 'before_touch_master_full.png');
    fs.writeFileSync(fullPath, Buffer.from(fullShot.data, 'base64'));
    console.log(`Saved full view: ${fullPath}`);

    // 2. Woman's lower dress & floor stardust clip
    // Clip rectangle around center-right lower half: x: 800, y: 450, w: 900, h: 580
    const dressShot = await send('Page.captureScreenshot', {
      format: 'png',
      clip: { x: 800, y: 420, width: 900, height: 620, scale: 1 }
    });
    const dressPath = path.join(outDir, 'before_touch_gown_floor.png');
    fs.writeFileSync(dressPath, Buffer.from(dressShot.data, 'base64'));
    console.log(`Saved gown & floor view: ${dressPath}`);

    // 3. Hands & Rose macro clip
    // Clip rectangle around center: x: 750, y: 340, w: 450, h: 320
    const handsShot = await send('Page.captureScreenshot', {
      format: 'png',
      clip: { x: 750, y: 340, width: 450, height: 320, scale: 1 }
    });
    const handsPath = path.join(outDir, 'before_touch_hands_rose_gap.png');
    fs.writeFileSync(handsPath, Buffer.from(handsShot.data, 'base64'));
    console.log(`Saved hands & rose view: ${handsPath}`);

    console.log('ALL SCREENSHOTS CAPTURED SUCCESSFULLY!');
    chromeProc.kill();
    process.exit(0);
  } catch (err) {
    console.error('Error:', err);
    chromeProc.kill();
    process.exit(1);
  }
})();
