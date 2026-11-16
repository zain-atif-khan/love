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
const port = 9397;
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

    const b1 = fs.readFileSync('C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/.user_uploaded/media_1794789679513_525db30f.jpg').toString('base64');
    const b2 = fs.readFileSync('C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/.user_uploaded/media_1794790246516_e780bb5a.jpg').toString('base64');

    const res = await send('Runtime.evaluate', {
      expression: `
        new Promise(async resolve => {
          function load(b) {
            return new Promise(r => { const img = new Image(); img.onload = () => r(img); img.src = 'data:image/jpeg;base64,' + b; });
          }
          const img1 = await load("${b1}");
          const img2 = await load("${b2}");

          // img1: 1024 x 574
          // img2: 1024 x 682
          // Let's find the scale and offset to map img1 onto img2!
          // We can find matching features:
          // e.g. The man's head, shoe, woman's head, gown bottom.

          const c1 = document.createElement('canvas');
          c1.width = img1.width; c1.height = img1.height;
          const ctx1 = c1.getContext('2d');
          ctx1.drawImage(img1, 0, 0);
          const d1 = ctx1.getImageData(0, 0, img1.width, img1.height).data;

          const c2 = document.createElement('canvas');
          c2.width = img2.width; c2.height = img2.height;
          const ctx2 = c2.getContext('2d');
          ctx2.drawImage(img2, 0, 0);
          const d2 = ctx2.getImageData(0, 0, img2.width, img2.height).data;

          // Find center of mass of man's head in img1 vs img2 (x: 250..380, y: 30..150)
          function com(data, w, h, x0, y0, x1, y1) {
            let sumX = 0, sumY = 0, total = 0;
            for (let y = y0; y <= y1; y++) {
              for (let x = x0; x <= x1; x++) {
                const idx = (y * w + x) * 4;
                const bri = (data[idx] + data[idx+1] + data[idx+2]) / 3;
                if (bri > 40) {
                  sumX += x * bri;
                  sumY += y * bri;
                  total += bri;
                }
              }
            }
            return total > 0 ? { x: sumX / total, y: sumY / total } : null;
          }

          const manHead1 = com(d1, img1.width, img1.height, 260, 100, 380, 220);
          const manHead2 = com(d2, img2.width, img2.height, 260, 160, 380, 280);

          const womanHead1 = com(d1, img1.width, img1.height, 560, 40, 680, 160);
          const womanHead2 = com(d2, img2.width, img2.height, 560, 90, 680, 210);

          const roseCenter1 = com(d1, img1.width, img1.height, 440, 170, 500, 240);
          const roseCenter2 = com(d2, img2.width, img2.height, 440, 200, 500, 260);

          resolve({
            manHead1, manHead2,
            womanHead1, womanHead2,
            roseCenter1, roseCenter2
          });
        })
      `,
      awaitPromise: true,
      returnByValue: true
    });

    console.log('Feature Alignment:', JSON.stringify(res.result.value, null, 2));
    chromeProc.kill();
    process.exit(0);
  } catch (err) {
    console.error(err);
    chromeProc.kill();
    process.exit(1);
  }
}, 500);
