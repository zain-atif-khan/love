import { spawn } from 'child_process';
import http from 'http';
import fs from 'fs';
import path from 'path';

const DIST_DIR = path.resolve('dist');
const OUT_DIR = path.resolve('scratch');

const MIME = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.bin': 'application/octet-stream',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
};

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  let filePath = path.join(DIST_DIR, urlPath === '/' ? 'index.html' : urlPath);
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST_DIR, 'index.html');
  }
  const ext = path.extname(filePath);
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const serverPort = server.address().port;
const baseUrl = `http://127.0.0.1:${serverPort}/`;
console.log('Serving dist at', baseUrl);

const chromePath = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
].find(p => fs.existsSync(p));

const cdpPort = 9377;
const profileDir = path.resolve('scratch/chrome-profile-verify');
fs.mkdirSync(profileDir, { recursive: true });

const chrome = spawn(chromePath, [
  `--remote-debugging-port=${cdpPort}`,
  '--headless=new',
  '--enable-webgl',
  '--use-gl=angle',
  '--use-angle=swiftshader',
  '--enable-unsafe-swiftshader',
  '--ignore-gpu-blocklist',
  '--no-sandbox',
  `--user-data-dir=${profileDir}`,
  'about:blank'
]);

async function getJSON(url) {
  return new Promise((resolve, reject) => {
    http.get(url, res => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => { try { resolve(JSON.parse(data)); } catch (e) { reject(e); } });
    }).on('error', reject);
  });
}

let ws;
try {
  let wsUrl;
  for (let i = 0; i < 40; i++) {
    try {
      const list = await getJSON(`http://127.0.0.1:${cdpPort}/json/list`);
      const target = list.find(t => t.type === 'page') || list[0];
      if (target && target.webSocketDebuggerUrl) { wsUrl = target.webSocketDebuggerUrl; break; }
    } catch {}
    await new Promise(r => setTimeout(r, 250));
  }
  if (!wsUrl) throw new Error('Chrome CDP not ready');

  ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 1;
  const cbs = new Map();
  ws.onmessage = ev => {
    const m = JSON.parse(ev.data);
    if (m.id && cbs.has(m.id)) {
      const { resolve, reject } = cbs.get(m.id);
      cbs.delete(m.id);
      if (m.error) reject(m.error); else resolve(m.result);
    }
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const i = id++;
    cbs.set(i, { resolve, reject });
    ws.send(JSON.stringify({ id: i, method, params }));
  });

  await send('Page.enable');
  await send('Runtime.enable');
  ws.addEventListener('message', ev => {
    const m = JSON.parse(ev.data);
    if (m.method === 'Runtime.consoleAPICalled') {
      const txt = (m.params.args || []).map(a => a.value ?? a.description).join(' ');
      if (m.params.type === 'error' || m.params.type === 'warning') console.log('[BROWSER ' + m.params.type + ']', txt);
    }
    if (m.method === 'Runtime.exceptionThrown') {
      console.log('[BROWSER EXCEPTION]', m.params.exceptionDetails?.text, m.params.exceptionDetails?.exception?.description);
    }
  });
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: baseUrl });

  // Switch immediately to PROPOSAL once React mounts
  let ready = false;
  for (let i = 0; i < 80; i++) {
    await send('Runtime.evaluate', {
      expression: `if (window.__SET_STAGE__ && window.__CURRENT_STAGE__ !== 'PROPOSAL') window.__SET_STAGE__('PROPOSAL');`
    });
    const r = await send('Runtime.evaluate', {
      expression: `Boolean(window.__LOVE_STORY_TL__ && window.__LOVE_STORY_RENDER__)`,
      returnByValue: true
    });
    if (r?.result?.value) { ready = true; console.log('WebGL ready at poll', i); break; }
    await new Promise(r => setTimeout(r, 300));
  }
  if (!ready) throw new Error('Timed out waiting for LoveStoryExperience');

  const captures = [
    { name: 'webgl_1_rose_alone.png', t: 4.80, clip: null },
    { name: 'webgl_2_man_and_rose.png', t: 11.90, clip: null },
    { name: 'webgl_3_rest_both.png', t: 17.20, clip: null },
    { name: 'webgl_4_before_contact_full.png', t: 23.00, clip: null },
    { name: 'webgl_4_before_contact_zoom.png', t: 23.00, clip: { x: 480, y: 150, width: 320, height: 260, scale: 1 } },
    { name: 'webgl_5_exact_contact_zoom.png', t: 23.75, clip: { x: 480, y: 150, width: 320, height: 260, scale: 1 } },
    { name: 'webgl_6_two_waves_full.png', t: 24.55, clip: null },
  ];

  // Hide only the small sound unlock prompt pill leaf element for clean screenshots
  await send('Runtime.evaluate', {
    expression: `(() => {
      const sp = Array.from(document.querySelectorAll('div,button,span')).reverse().find(el => el.children.length === 0 && el.textContent && el.textContent.includes('Tap anywhere for sound'));
      if (sp && sp.parentElement && sp.parentElement.id !== 'root') sp.parentElement.style.display = 'none';
    })()`
  });

  for (const cap of captures) {
    const info = await send('Runtime.evaluate', {
      expression: `(() => {
        window.__LOVE_STORY_TL__.pause();
        window.__LOVE_STORY_TL__.seek(${cap.t}, false);
        window.__LOVE_STORY_UPDATE_UNIFORMS__();
        window.__LOVE_STORY_RENDER__();
        return JSON.stringify(window.__LOVE_STORY_STATE__);
      })()`,
      returnByValue: true
    });
    await new Promise(r => setTimeout(r, 250));
    const params = { format: 'png' };
    if (cap.clip) params.clip = cap.clip;
    const shot = await send('Page.captureScreenshot', params);
    fs.writeFileSync(path.join(OUT_DIR, cap.name), Buffer.from(shot.data, 'base64'));
    console.log(`Captured ${cap.name} (t=${cap.t}):`, info?.result?.value);
  }
} finally {
  if (ws) try { ws.close(); } catch {}
  try { chrome.kill(); } catch {}
  server.close();
}
