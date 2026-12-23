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
const baseUrl = `http://127.0.0.1:${server.address().port}/`;

const chromePath = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
].find(p => fs.existsSync(p));

const cdpPort = 9388;
const profileDir = path.resolve('scratch/chrome-profile-scroll');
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

const getJSON = url => new Promise((resolve, reject) => {
  http.get(url, res => {
    let d = ''; res.on('data', c => d += c);
    res.on('end', () => { try { resolve(JSON.parse(d)); } catch (e) { reject(e); } });
  }).on('error', reject);
});

async function testViewport(ws, send, label, width, height, mobile) {
  console.log(`\n=== Testing ${label} (${width}x${height}, mobile=${mobile}) ===`);
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
  await send('Page.navigate', { url: baseUrl });

  let ready = false;
  for (let i = 0; i < 60; i++) {
    await send('Runtime.evaluate', {
      expression: `if (window.__SET_STAGE__ && window.__CURRENT_STAGE__ !== 'EXTENDED_ENDING') window.__SET_STAGE__('EXTENDED_ENDING');`
    });
    const r = await send('Runtime.evaluate', {
      expression: `Boolean(window.__EXTENDED_ENDING_SCROLL_TO__ && document.querySelector('img[alt="Handwritten Love Letter"]')?.complete)`,
      returnByValue: true
    });
    if (r?.result?.value) { ready = true; break; }
    await new Promise(r => setTimeout(r, 250));
  }
  if (!ready) throw new Error(`${label}: ExtendedEnding did not load`);

  // Hide sound unlock prompt leaf for clean captures
  await send('Runtime.evaluate', {
    expression: `(() => {
      const sp = Array.from(document.querySelectorAll('div,button,span')).reverse().find(el => el.children.length === 0 && el.textContent && el.textContent.includes('Tap anywhere for sound'));
      if (sp && sp.parentElement && sp.parentElement.id !== 'root') sp.parentElement.style.display = 'none';
    })()`
  });

  const getMetrics = async () => {
    const res = await send('Runtime.evaluate', {
      expression: `(() => {
        const track = document.querySelector('.overflow-y-scroll, .overflow-y-hidden');
        const sections = track.querySelectorAll('section');
        const letter = sections[1].getBoundingClientRect();
        const oneMore = sections[2].getBoundingClientRect();
        const rose = sections[3].getBoundingClientRect();
        const roseCanvas = sections[3].querySelector('canvas')?.getBoundingClientRect();
        const roseStyle = getComputedStyle(sections[3].firstElementChild);
        return JSON.stringify({
          scrollTop: Math.round(track.scrollTop),
          scrollHeight: Math.round(track.scrollHeight),
          clientHeight: Math.round(track.clientHeight),
          vh: window.innerHeight,
          letterTop: Math.round(letter.top),
          letterBottom: Math.round(letter.bottom),
          oneMoreTop: Math.round(oneMore.top),
          roseTop: Math.round(rose.top),
          roseBottom: Math.round(rose.bottom),
          roseCanvasTop: roseCanvas ? Math.round(roseCanvas.top) : null,
          roseCanvasPos: roseStyle.position,
          phase: window.__FINALE_PHASE__,
          isPinned: window.__IS_FINALE_PINNED__,
          roseFormation: Number((window.__ROSE_FORMATION__ || 0).toFixed(2)),
        });
      })()`,
      returnByValue: true
    });
    return JSON.parse(res.result.value);
  };

  const scrollByPx = async (toPx) => {
    await send('Runtime.evaluate', {
      expression: `(() => {
        const track = document.querySelector('.overflow-y-scroll, .overflow-y-hidden');
        track.scrollTop = ${toPx};
        track.dispatchEvent(new Event('scroll'));
      })()`
    });
    await new Promise(r => setTimeout(r, 150));
  };

  // 1. Initial metrics
  const m0 = await getMetrics();
  console.log('Initial:', m0);

  // 2. Step-scroll slowly through letter
  let triggeredBeforeLetterExited = false;
  const maxScroll = m0.scrollHeight - m0.clientHeight;
  for (let y = 0; y <= maxScroll; y += Math.round(height * 0.25)) {
    await scrollByPx(y);
    const m = await getMetrics();
    if (m.letterBottom > 0 && m.phase !== 'IDLE') {
      triggeredBeforeLetterExited = true;
      console.error('FAIL: Finale triggered while letter still visible!', m);
    }
    if (m.roseTop < m.letterBottom) {
      throw new Error(`FAIL: Rose overlaps letter! roseTop=${m.roseTop}, letterBottom=${m.letterBottom}`);
    }
    if (m.phase !== 'IDLE') {
      console.log('Finale triggered cleanly at:', m);
      break;
    }
  }
  if (triggeredBeforeLetterExited) throw new Error('Finale triggered before letter exited viewport!');

  // 3. Complete the timeline cleanly to ROSE_SETTLED
  await send('Runtime.evaluate', {
    expression: `(() => {
      if (window.__START_AUTOMATIC_FINALE__) window.__START_AUTOMATIC_FINALE__();
      if (window.__FINALE_TIMELINE__) window.__FINALE_TIMELINE__.progress(1);
    })()`
  });
  await new Promise(r => setTimeout(r, 350));
  const mSettled = await getMetrics();
  console.log('After ROSE_SETTLED:', mSettled);
  if (mSettled.isPinned) throw new Error('FAIL: Still pinned after ROSE_SETTLED!');
  if (mSettled.phase !== 'ROSE_SETTLED') throw new Error(`FAIL: Expected ROSE_SETTLED, got ${mSettled.phase}`);
  if (mSettled.roseCanvasPos !== 'absolute') throw new Error(`FAIL: Rose wrapper position is ${mSettled.roseCanvasPos}, expected absolute`);

  // Capture settled rose screenshot on desktop
  if (!mobile) {
    const s = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(OUT_DIR, 'scroll_verify_1_rose_settled.png'), Buffer.from(s.data, 'base64'));
  }

  // 4. REVERSE SCROLL UP from rose toward letter in increments
  const roseStartTop = mSettled.scrollTop;
  const reverseSteps = [0.4, 1.0, 1.6, 2.2];
  for (const mult of reverseSteps) {
    const target = Math.max(0, Math.round(roseStartTop - height * mult));
    await scrollByPx(target);
    const m = await getMetrics();
    console.log(`Reverse scroll -${mult}vh:`, {
      scrollTop: m.scrollTop,
      letterBottom: m.letterBottom,
      roseTop: m.roseTop,
      roseCanvasTop: m.roseCanvasTop,
      phase: m.phase,
    });
    if (m.roseTop < m.letterBottom) {
      throw new Error(`FAIL on reverse scroll: Rose overlaps letter! roseTop=${m.roseTop}, letterBottom=${m.letterBottom}`);
    }
    if (m.letterBottom > 0 && m.roseTop < m.vh) {
      throw new Error(`FAIL: Both letter (bottom=${m.letterBottom}) and rose (top=${m.roseTop}) visible together!`);
    }
    if (m.roseCanvasTop !== null && Math.abs(m.roseCanvasTop - m.roseTop) > 2) {
      throw new Error(`FAIL: Rose canvas (${m.roseCanvasTop}) detached from Rose Section (${m.roseTop})!`);
    }
    if (!mobile && mult === 1.6) {
      const s = await send('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(OUT_DIR, 'scroll_verify_2_reversed_to_letter.png'), Buffer.from(s.data, 'base64'));
    }
    if (!mobile && mult === 0.4) {
      const s = await send('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(OUT_DIR, 'scroll_verify_3_rose_sliding_down.png'), Buffer.from(s.data, 'base64'));
    }
  }

  // 5. FAST SCROLL BACK DOWN to rose -> must NOT duplicate animation
  await scrollByPx(maxScroll);
  const mReturn = await getMetrics();
  console.log('Re-scrolled down to rose:', mReturn);
  if (mReturn.phase !== 'ROSE_SETTLED' || mReturn.roseFormation !== 1) {
    throw new Error(`FAIL: Animation duplicated or reset on re-scroll: ${JSON.stringify(mReturn)}`);
  }

  console.log(`PASS: ${label} passed all forward, reverse, pin/unpin & separation checks!`);
}

let ws;
try {
  let wsUrl;
  for (let i = 0; i < 40; i++) {
    try {
      const list = await getJSON(`http://127.0.0.1:${cdpPort}/json/list`);
      const target = list.find(t => t.type === 'page') || list[0];
      if (target?.webSocketDebuggerUrl) { wsUrl = target.webSocketDebuggerUrl; break; }
    } catch {}
    await new Promise(r => setTimeout(r, 200));
  }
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

  await testViewport(ws, send, 'Desktop', 1280, 720, false);
  await testViewport(ws, send, 'Mobile Portrait', 390, 844, true);

  console.log('\nALL DESKTOP & MOBILE SCROLL/PINNING TESTS PASSED!');
} finally {
  if (ws) try { ws.close(); } catch {}
  try { chrome.kill(); } catch {}
  server.close();
}
