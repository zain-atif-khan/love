import { spawn } from 'child_process';
import http from 'http';
import fs from 'fs';

const p = 9374;
const proc = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  `--remote-debugging-port=${p}`, '--headless=new', '--disable-gpu', '--no-sandbox', 'about:blank'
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

setTimeout(async () => {
  try {
    const list = await getJSON(`http://127.0.0.1:${p}/json/list`);
    const ws = new WebSocket(list[0].webSocketDebuggerUrl);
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

    const b64 = fs.readFileSync('C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/.user_uploaded/media_1794790246516_e780bb5a.jpg').toString('base64');

    const res = await send('Runtime.evaluate', {
      expression: `
        new Promise(resolve => {
          const img = new Image();
          img.onload = () => {
            const cvs = document.createElement('canvas');
            cvs.width = img.width; cvs.height = img.height;
            const ctx = cvs.getContext('2d');
            ctx.drawImage(img, 0, 0);
            const d = ctx.getImageData(0, 0, img.width, img.height).data;

            let rose = [];
            let stem = [];
            let finger = [];

            for (let y = 210; y <= 330; y++) {
              for (let x = 440; x <= 530; x++) {
                const idx = (y * img.width + x) * 4;
                const r = d[idx], g = d[idx+1], b = d[idx+2];
                const bri = (r+g+b)/3;
                if (bri < 15) continue;

                // Red rose petal
                const isRed = (r > 90 && r > 1.35*g && r > 1.35*b);
                if (x <= 504 && y <= 275 && isRed) {
                  rose.push({ x, y, r, g, b, bri });
                } else if (x <= 500 && y > 275 && y <= 330 && (isRed || (x >= 460 && x <= 490))) {
                  stem.push({ x, y, r, g, b, bri });
                } else if (x > 500 && y >= 220 && y <= 250) {
                  finger.push({ x, y, r, g, b, bri });
                }
              }
            }

            const rMaxX = Math.max(...rose.map(p => p.x));
            const rMinX = Math.min(...rose.map(p => p.x));
            const rMinY = Math.min(...rose.map(p => p.y));
            const rMaxY = Math.max(...rose.map(p => p.y));

            const fMinX = Math.min(...finger.map(p => p.x));
            const fMinY = Math.min(...finger.map(p => p.y));
            const fMaxY = Math.max(...finger.map(p => p.y));

            resolve({
              rose: { count: rose.length, rMinX, rMaxX, rMinY, rMaxY },
              finger: { count: finger.length, fMinX, fMinY, fMaxY },
              stem: { count: stem.length }
            });
          };
          img.src = 'data:image/jpeg;base64,' + '${b64}';
        })
      `,
      awaitPromise: true,
      returnByValue: true
    });
    console.log(res.result.value);
    ws.close();
    proc.kill();
    process.exit(0);
  } catch (err) {
    console.error(err);
    proc.kill();
    process.exit(1);
  }
}, 800);
