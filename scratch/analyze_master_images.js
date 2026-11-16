import { spawn } from 'child_process';
import http from 'http';
import fs from 'fs';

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
const chromeProc = spawn(chromePath, [
  `--remote-debugging-port=${port}`,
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
      ws.send(JSON.stringify({ id: i, method, params }));
    });

    const img1Path = 'C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/.user_uploaded/media_1794789679513_525db30f.jpg';
    const img2Path = 'C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/.user_uploaded/media_1794790246516_e780bb5a.jpg';

    const b64_1 = fs.readFileSync(img1Path).toString('base64');
    const b64_2 = fs.readFileSync(img2Path).toString('base64');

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

          const img1 = await loadImg("${b64_1}");
          const img2 = await loadImg("${b64_2}");

          const w = img1.width;
          const h = img1.height;

          const c1 = document.createElement('canvas');
          c1.width = w; c1.height = h;
          const ctx1 = c1.getContext('2d');
          ctx1.drawImage(img1, 0, 0);
          const d1 = ctx1.getImageData(0, 0, w, h).data;

          const c2 = document.createElement('canvas');
          c2.width = w; c2.height = h;
          const ctx2 = c2.getContext('2d');
          ctx2.drawImage(img2, 0, 0);
          const d2 = ctx2.getImageData(0, 0, w, h).data;

          // Find where the two images differ!
          let diffCount = 0;
          let minDiffX = w, maxDiffX = 0, minDiffY = h, maxDiffY = 0;
          let rosePixels = [];
          let womanArmDiffPixels = [];

          for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
              const idx = (y * w + x) * 4;
              const r1 = d1[idx], g1 = d1[idx+1], b1 = d1[idx+2];
              const r2 = d2[idx], g2 = d2[idx+1], b2 = d2[idx+2];

              const diff = Math.abs(r1 - r2) + Math.abs(g1 - g2) + Math.abs(b1 - b2);
              if (diff > 30) {
                diffCount++;
                if (x < minDiffX) minDiffX = x;
                if (x > maxDiffX) maxDiffX = x;
                if (y < minDiffY) minDiffY = y;
                if (y > maxDiffY) maxDiffY = y;
              }

              // Check rose in img2 (Contact image)
              // In rose region:
              if (x >= 440 && x <= 515 && y >= 200 && y <= 350) {
                // If red dominant:
                if (r2 > 60 && r2 > g2 * 1.5 && r2 > b2 * 1.5) {
                  rosePixels.push({ x, y, r: r2, g: g2, b: b2 });
                }
              }
            }
          }

          resolve({
            dimensions: { w, h },
            diffCount,
            diffBoundingBox: { minDiffX, maxDiffX, minDiffY, maxDiffY },
            rosePixelsCount: rosePixels.length
          });
        })
      `,
      awaitPromise: true,
      returnByValue: true
    });

    console.log('Result:', JSON.stringify(res.result.value, null, 2));
    chromeProc.kill();
    process.exit(0);
  } catch (err) {
    console.error(err);
    chromeProc.kill();
    process.exit(1);
  }
}, 500);
