import { spawn } from 'child_process';
import http from 'http';
import fs from 'fs';
import path from 'path';

const SRC_IMG = 'C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/.user_uploaded/media_1798137173303_d9f307f7.jpg';
const OUT_IMG = 'C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/proposal_rose_preview_fix.png';
const b64 = fs.readFileSync(SRC_IMG).toString('base64');

const HTML = `<!DOCTYPE html>
<html><body><script>
window.makePreview = () => new Promise((resolve) => {
  const img = new Image();
  img.onload = () => {
    const w = img.width, h = img.height;
    const cvs = document.createElement('canvas');
    cvs.width = w; cvs.height = h;
    const ctx = cvs.getContext('2d');
    ctx.drawImage(img, 0, 0);

    // 1. Remove the loose floating ghost particles in the middle gap (between rose and woman's hand)
    // In media_1798137173303_d9f307f7.jpg, that cluster sits in x: [0.365*w, 0.455*w], y: [0.22*h, 0.50*h]
    ctx.fillStyle = '#000000';
    ctx.fillRect(Math.round(w * 0.365), Math.round(h * 0.22), Math.round(w * 0.092), Math.round(h * 0.28));

    // 2. ONLY add particles to complete the right-side leaf so it matches the exact size & shape of the left leaf
    // (stem, left leaf, and his hand remain 100% untouched!)
    const baseX = w * 0.336;
    const baseY = h * 0.452;
    const tipX = w * 0.361;
    const tipY = h * 0.440;
    for (let i = 0; i < 180; i++) {
      const u = Math.random();
      const v = (Math.random() * 2 - 1);
      const width = Math.sin(u * Math.PI) * (h * 0.0082);
      const px = baseX + (tipX - baseX) * u + v * width * 0.25;
      const py = baseY + (tipY - baseY) * u + v * width;
      ctx.fillStyle = i % 3 === 0 ? '#ff1828' : '#d80614';
      ctx.beginPath();
      ctx.arc(px, py, 1.05, 0, Math.PI * 2);
      ctx.fill();
    }

    resolve(cvs.toDataURL('image/png'));
  };
  img.src = 'data:image/jpeg;base64,${b64}';
});
</script></body></html>`;

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/html' });
  res.end(HTML);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/`;
const chromePath = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
].find((p) => fs.existsSync(p));

const cdpPort = 9399;
const profileDir = path.resolve('scratch/chrome-profile-preview');
fs.mkdirSync(profileDir, { recursive: true });
const chrome = spawn(chromePath, ['--headless=new', `--remote-debugging-port=${cdpPort}`, `--user-data-dir=${profileDir}`, url], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws;
try {
  let wsUrl;
  for (let i = 0; i < 40; i++) {
    await sleep(200);
    try {
      const list = await fetch(`http://127.0.0.1:${cdpPort}/json`).then((r) => r.json());
      if (list[0]?.webSocketDebuggerUrl) { wsUrl = list[0].webSocketDebuggerUrl; break; }
    } catch {}
  }
  ws = new WebSocket(wsUrl);
  await new Promise((r) => (ws.onopen = r));
  let idSeq = 1;
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = idSeq++;
    const onMsg = (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id === id) { ws.removeEventListener('message', onMsg); m.error ? reject(new Error(m.error.message)) : resolve(m.result); }
    };
    ws.addEventListener('message', onMsg);
    ws.send(JSON.stringify({ id, method, params }));
  });
  await send('Runtime.enable');
  await sleep(500);
  const res = await send('Runtime.evaluate', { expression: 'window.makePreview()', awaitPromise: true, returnByValue: true });
  const dataUrl = res.result.value;
  fs.writeFileSync(OUT_IMG, Buffer.from(dataUrl.replace(/^data:image\/png;base64,/, ''), 'base64'));
  console.log('Saved preview:', OUT_IMG);
} finally {
  if (ws) ws.close();
  chrome.kill('SIGKILL');
  server.close();
}
