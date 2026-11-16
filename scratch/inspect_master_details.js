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
const port = 9388;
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
            function crop(x, y, cw, ch) {
              const c = document.createElement('canvas');
              c.width = cw; c.height = ch;
              const ctx = c.getContext('2d');
              ctx.drawImage(img, x, y, cw, ch, 0, 0, cw, ch);
              return c.toDataURL('image/png').split(',')[1];
            }

            resolve({
              roseAndHands: crop(420, 190, 180, 170),
              dressBottom: crop(500, 480, 420, 190),
              manKneel: crop(120, 480, 360, 190)
            });
          };
          img.src = 'data:image/jpeg;base64,${b64}';
        })
      `,
      awaitPromise: true,
      returnByValue: true
    });

    const data = res.result.value;
    fs.writeFileSync('C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/ref_macro_rose_hands.png', Buffer.from(data.roseAndHands, 'base64'));
    fs.writeFileSync('C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/ref_macro_dress_bottom.png', Buffer.from(data.dressBottom, 'base64'));
    fs.writeFileSync('C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/ref_macro_man_kneel.png', Buffer.from(data.manKneel, 'base64'));

    console.log('Saved macro detail crops.');
    chromeProc.kill();
    process.exit(0);
  } catch (err) {
    console.error(err);
    chromeProc.kill();
    process.exit(1);
  }
}, 500);
