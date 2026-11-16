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
const port = 9398;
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

    const b2 = fs.readFileSync('C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/.user_uploaded/media_1794790246516_e780bb5a.jpg').toString('base64');

    const res = await send('Runtime.evaluate', {
      expression: `
        new Promise(async resolve => {
          function load(b) {
            return new Promise(r => { const img = new Image(); img.onload = () => r(img); img.src = 'data:image/jpeg;base64,' + b; });
          }
          const img = await load("${b2}");
          const w = img.width, h = img.height;
          const cvs = document.createElement('canvas');
          cvs.width = w; cvs.height = h;
          const ctx = cvs.getContext('2d');
          ctx.drawImage(img, 0, 0);
          const d = ctx.getImageData(0, 0, w, h).data;

          // Find rightmost point of red rose petal (x: 480..520, y: 210..250)
          let rightmostRoseX = 0, rightmostRoseY = 0;
          for (let y = 210; y <= 250; y++) {
            for (let x = 480; x <= 520; x++) {
              const idx = (y * w + x) * 4;
              const r = d[idx], g = d[idx+1], b = d[idx+2];
              if (r > 100 && r > g * 1.5 && r > b * 1.5) {
                if (x > rightmostRoseX) {
                  rightmostRoseX = x;
                  rightmostRoseY = y;
                }
              }
            }
          }

          // Find leftmost point of woman's index fingertip (x: 490..530, y: 210..245)
          let leftmostFingerX = 999, leftmostFingerY = 0;
          for (let y = 210; y <= 245; y++) {
            for (let x = 490; x <= 530; x++) {
              const idx = (y * w + x) * 4;
              const r = d[idx], g = d[idx+1], b = d[idx+2];
              // Woman hand is blush pink (r ~ 140..255, g ~ 90..180, b ~ 110..200, g and b are higher than in pure red rose)
              if (r > 60 && g > 40 && b > 50) {
                if (x < leftmostFingerX) {
                  leftmostFingerX = x;
                  leftmostFingerY = y;
                }
              }
            }
          }

          resolve({
            rightmostRose: { x: rightmostRoseX, y: rightmostRoseY },
            leftmostFinger: { x: leftmostFingerX, y: leftmostFingerY }
          });
        })
      `,
      awaitPromise: true,
      returnByValue: true
    });

    console.log('Contact Point Details:', JSON.stringify(res.result.value, null, 2));
    chromeProc.kill();
    process.exit(0);
  } catch (err) {
    console.error(err);
    chromeProc.kill();
    process.exit(1);
  }
}, 500);
