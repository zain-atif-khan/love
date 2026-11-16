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
const port = 9390;
const ARTIFACT_DIR = 'C:\\Users\\SIRI\\.gemini\\antigravity\\brain\\a582f0be-f267-4a2a-aa47-d180b23252be';
const userDataDir = path.join(ARTIFACT_DIR, 'scratch', 'chrome_crop_' + Date.now());

const chromeProc = spawn(chromePath, [
  `--remote-debugging-port=${port}`,
  `--user-data-dir=${userDataDir}`,
  '--headless=new',
  '--disable-gpu',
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

    const masterPath = 'C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/.user_uploaded/media_1794856355814_a6e7ea1a.jpg';
    const b64 = fs.readFileSync(masterPath).toString('base64');

    const res = await send('Runtime.evaluate', {
      expression: `
        new Promise(async (resolve) => {
          function loadImg(b64) {
            return new Promise(r => {
              const img = new Image();
              img.onload = () => r(img);
              img.src = 'data:image/jpeg;base64,' + b64;
            });
          }

          const img = await loadImg("${b64}");
          const w = img.width, h = img.height;

          // Crop rose and hands: x: 410..600, y: 170..340
          const cvs = document.createElement('canvas');
          const cropX = 410, cropY = 170, cropW = 200, cropH = 170;
          cvs.width = cropW * 3;
          cvs.height = cropH * 3;
          const ctx = cvs.getContext('2d');
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(img, cropX, cropY, cropW, cropH, 0, 0, cvs.width, cvs.height);

          resolve({
            w, h,
            cropped: cvs.toDataURL('image/png')
          });
        })
      `,
      awaitPromise: true,
      returnByValue: true
    });

    const croppedBase64 = res.result.value.cropped.replace(/^data:image\/png;base64,/, '');
    const outPath = 'C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/ref_macro_hands_rose_zoomed.png';
    fs.writeFileSync(outPath, Buffer.from(croppedBase64, 'base64'));
    console.log('SUCCESS: Saved ref_macro_hands_rose_zoomed.png, dimensions:', res.result.value.w, 'x', res.result.value.h);

    chromeProc.kill();
    process.exit(0);
  } catch (err) {
    console.error('Error:', err);
    chromeProc.kill();
    process.exit(1);
  }
}, 300);
