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
const port = 9387;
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

    const imgPath = 'C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/.user_uploaded/media_1794792664878_1a1433c6.jpg';
    const b64 = fs.readFileSync(imgPath).toString('base64');

    const res = await send('Runtime.evaluate', {
      expression: `
        new Promise(async resolve => {
          const img = new Image();
          img.onload = () => {
            const w = img.width, h = img.height;
            const cvs = document.createElement('canvas');
            cvs.width = w; cvs.height = h;
            const ctx = cvs.getContext('2d');
            ctx.drawImage(img, 0, 0);
            const d = ctx.getImageData(0, 0, w, h).data;

            // In area x: 440..510, y: 245..320
            // Find all pixels with bri > 30 and record their coordinates and RGB
            const stemLeafPixels = [];
            for (let y = 245; y <= 320; y++) {
              for (let x = 440; x <= 510; x++) {
                const idx = (y * w + x) * 4;
                const r = d[idx], g = d[idx+1], b = d[idx+2];
                const bri = (r + g + b) / 3;
                if (bri > 35) {
                  stemLeafPixels.push({ x, y, r, g, b, bri });
                }
              }
            }

            // Also check woman hand pixels: x: 495..580, y: 190..250
            const handPixels = [];
            for (let y = 190; y <= 250; y++) {
              for (let x = 495; x <= 580; x++) {
                const idx = (y * w + x) * 4;
                const r = d[idx], g = d[idx+1], b = d[idx+2];
                const bri = (r + g + b) / 3;
                if (bri > 35) {
                  handPixels.push({ x, y, r, g, b, bri });
                }
              }
            }

            resolve({
              stemLeafCount: stemLeafPixels.length,
              handPixelsCount: handPixels.length,
              stemLeafSample: stemLeafPixels.filter((_, i) => i % 50 === 0),
              handSample: handPixels.filter((_, i) => i % 50 === 0)
            });
          };
          img.src = 'data:image/jpeg;base64,${b64}';
        })
      `,
      awaitPromise: true,
      returnByValue: true
    });

    console.log('Inspection:', JSON.stringify(res.result.value, null, 2));
    chromeProc.kill();
    process.exit(0);
  } catch (err) {
    console.error(err);
    chromeProc.kill();
    process.exit(1);
  }
}, 500);
