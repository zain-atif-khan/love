import { spawn } from 'child_process';
import http from 'http';
import fs from 'fs';

const p = 9368;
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

    const b1 = fs.readFileSync('C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/.user_uploaded/media_1794789679513_525db30f.jpg').toString('base64');
    const b2 = fs.readFileSync('C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/.user_uploaded/media_1794789212345_009233b8.jpg').toString('base64');

    const res = await send('Runtime.evaluate', {
      expression: `
        new Promise(async resolve => {
          const loadImg = (b64) => new Promise(r => {
            const img = new Image();
            img.onload = () => r(img);
            img.src = 'data:image/jpeg;base64,' + b64;
          });
          const img1 = await loadImg('${b1}');
          const img2 = await loadImg('${b2}');

          const getFeatures = (img) => {
            const cvs = document.createElement('canvas');
            cvs.width = img.width; cvs.height = img.height;
            const ctx = cvs.getContext('2d');
            ctx.drawImage(img, 0, 0);
            const d = ctx.getImageData(0, 0, img.width, img.height).data;
            let roseX = 0, roseY = 0, rCount = 0;
            let manX = 0, manY = 999;
            let womanX = 0, womanY = 999;
            let floorY = 0;
            let stemX = 0, stemY = 0, sCount = 0;

            for (let y = 0; y < img.height; y++) {
              for (let x = 0; x < img.width; x++) {
                const idx = (y * img.width + x) * 4;
                const r = d[idx], g = d[idx+1], b = d[idx+2];
                const bri = (r+g+b)/3;
                if (bri > 30 && y > floorY) floorY = y;
                // Red rose petals
                if (r > 120 && r > 1.6*g && r > 1.6*b && x > 420 && x < 540 && y > 150 && y < 350) {
                  roseX += x; roseY += y; rCount++;
                }
                // Green stem / leaves
                if (g > 60 && g > 1.15*r && g > 1.15*b && x > 420 && x < 540 && y > 150 && y < 350) {
                  stemX += x; stemY += y; sCount++;
                }
                // Man head
                if (bri > 80 && x > 250 && x < 400 && y < manY) { manY = y; manX = x; }
                // Woman head
                if (bri > 80 && x > 550 && x < 750 && y < womanY) { womanY = y; womanX = x; }
              }
            }
            return {
              w: img.width, h: img.height,
              rose: rCount ? { x: (roseX/rCount).toFixed(1), y: (roseY/rCount).toFixed(1), count: rCount } : null,
              stem: sCount ? { x: (stemX/sCount).toFixed(1), y: (stemY/sCount).toFixed(1), count: sCount } : null,
              manHead: { x: manX, y: manY },
              womanHead: { x: womanX, y: womanY },
              floorY
            };
          };
          resolve({ f1: getFeatures(img1), f2: getFeatures(img2) });
        })
      `,
      awaitPromise: true,
      returnByValue: true
    });
    console.log(JSON.stringify(res.result.value, null, 2));
    ws.close();
    proc.kill();
    process.exit(0);
  } catch (e) {
    console.error(e);
    proc.kill();
    process.exit(1);
  }
}, 800);
