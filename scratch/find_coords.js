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
const port = 9391;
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

          const w = img2.width;
          const h = img2.height;

          const c2 = document.createElement('canvas');
          c2.width = w; c2.height = h;
          const ctx2 = c2.getContext('2d');
          ctx2.drawImage(img2, 0, 0);
          const d2 = ctx2.getImageData(0, 0, w, h).data;

          const c1 = document.createElement('canvas');
          c1.width = w; c1.height = h;
          const ctx1 = c1.getContext('2d');
          ctx1.drawImage(img1, 0, 0);
          const d1 = ctx1.getImageData(0, 0, w, h).data;

          // Rose flower bounds (Red pixels: R > 100, R > 1.4*G, R > 1.4*B)
          let roseMinX = w, roseMaxX = 0, roseMinY = h, roseMaxY = 0;
          let rosePixels = 0;

          // Stem and leaves bounds (Green pixels: G > 40, G > 1.1*R, G > 1.1*B or R < 100 && G > 50)
          let stemMinX = w, stemMaxX = 0, stemMinY = h, stemMaxY = 0;
          let stemPixels = 0;

          // Man hand bounds (Around x=460-490, y=230-280)
          // Woman hand bounds in img2: x=500-545, y=180-220
          // Woman hand bounds in img1: x=500-550, y=180-220

          for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
              const idx = (y * w + x) * 4;
              const r = d2[idx], g = d2[idx+1], b = d2[idx+2];

              // Check Rose Head in area 440..510, 170..240
              if (x >= 440 && x <= 510 && y >= 170 && y <= 240) {
                if (r > 80 && r > g * 1.5 && r > b * 1.5) {
                  roseMinX = Math.min(roseMinX, x);
                  roseMaxX = Math.max(roseMaxX, x);
                  roseMinY = Math.min(roseMinY, y);
                  roseMaxY = Math.max(roseMaxY, y);
                  rosePixels++;
                }
              }

              // Check Stem and leaves in area 440..510, 200..320
              if (x >= 440 && x <= 510 && y >= 200 && y <= 320) {
                // If green or calyx
                if (g > 45 && g > r * 0.9 && g > b * 1.1 && r < 120) {
                  stemMinX = Math.min(stemMinX, x);
                  stemMaxX = Math.max(stemMaxX, x);
                  stemMinY = Math.min(stemMinY, y);
                  stemMaxY = Math.max(stemMaxY, y);
                  stemPixels++;
                }
              }
            }
          }

          // Let's inspect the woman's reaching arm/hand in img1 vs img2
          let arm1Pixels = 0, arm1MinX = w, arm1MaxX = 0, arm1MinY = h, arm1MaxY = 0;
          let arm2Pixels = 0, arm2MinX = w, arm2MaxX = 0, arm2MinY = h, arm2MaxY = 0;

          for (let y = 170; y <= 240; y++) {
            for (let x = 480; x <= 620; x++) {
              const idx = (y * w + x) * 4;
              const bri1 = (d1[idx] + d1[idx+1] + d1[idx+2]) / 3;
              const bri2 = (d2[idx] + d2[idx+1] + d2[idx+2]) / 3;

              if (bri1 > 30) {
                arm1MinX = Math.min(arm1MinX, x); arm1MaxX = Math.max(arm1MaxX, x);
                arm1MinY = Math.min(arm1MinY, y); arm1MaxY = Math.max(arm1MaxY, y);
                arm1Pixels++;
              }
              if (bri2 > 30) {
                arm2MinX = Math.min(arm2MinX, x); arm2MaxX = Math.max(arm2MaxX, x);
                arm2MinY = Math.min(arm2MinY, y); arm2MaxY = Math.max(arm2MaxY, y);
                arm2Pixels++;
              }
            }
          }

          resolve({
            width: w, height: h,
            rose: { minX: roseMinX, maxX: roseMaxX, minY: roseMinY, maxY: roseMaxY, count: rosePixels },
            stem: { minX: stemMinX, maxX: stemMaxX, minY: stemMinY, maxY: stemMaxY, count: stemPixels },
            armApproach_img1: { minX: arm1MinX, maxX: arm1MaxX, minY: arm1MinY, maxY: arm1MaxY, count: arm1Pixels },
            armContact_img2: { minX: arm2MinX, maxX: arm2MaxX, minY: arm2MinY, maxY: arm2MaxY, count: arm2Pixels }
          });
        })
      `,
      awaitPromise: true,
      returnByValue: true
    });

    console.log('Analysis:', JSON.stringify(res.result.value, null, 2));
    chromeProc.kill();
    process.exit(0);
  } catch (err) {
    console.error(err);
    chromeProc.kill();
    process.exit(1);
  }
}, 500);
