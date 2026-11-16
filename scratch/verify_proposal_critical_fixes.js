import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const ARTIFACT_DIR = 'C:\\Users\\SIRI\\.gemini\\antigravity\\brain\\a582f0be-f267-4a2a-aa47-d180b23252be';

async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function run() {
  console.log('=== STARTING CRITICAL PROPOSAL VISUAL VERIFICATION (TESTS A, B, C, D) ===');

  const userDataDir = path.join(ARTIFACT_DIR, 'scratch', 'chrome_prof_prop_' + Date.now());
  const chromeProc = spawn(CHROME_PATH, [
    '--headless=new',
    '--remote-debugging-port=9260',
    `--user-data-dir=${userDataDir}`,
    '--window-size=1280,800',
    '--disable-web-security',
    '--enable-webgl',
    '--use-gl=angle',
    '--use-angle=d3d11',
    '--no-sandbox',
    'http://localhost:5173/'
  ]);

  let webSocketDebuggerUrl = null;
  for (let i = 0; i < 20; i++) {
    await sleep(500);
    try {
      const res = await fetch('http://127.0.0.1:9260/json/list');
      const data = await res.json();
      if (data && data.length > 0) {
        const page = data.find(d => d.type === 'page');
        if (page && page.webSocketDebuggerUrl) {
          webSocketDebuggerUrl = page.webSocketDebuggerUrl;
          break;
        }
      }
    } catch (e) {}
  }

  if (!webSocketDebuggerUrl) {
    console.error('Failed to get WebSocket debugger URL');
    chromeProc.kill();
    process.exit(1);
  }

  console.log('Connected to CDP at:', webSocketDebuggerUrl);
  const ws = new WebSocket(webSocketDebuggerUrl);

  let messageId = 1;
  const callbacks = new Map();

  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && callbacks.has(msg.id)) {
      const cb = callbacks.get(msg.id);
      callbacks.delete(msg.id);
      if (msg.error) cb.reject(msg.error);
      else cb.resolve(msg.result);
    }
  };

  await new Promise(resolve => ws.onopen = resolve);

  function sendCommand(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = messageId++;
      callbacks.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  // Enable events to track console & runtime errors
  await sendCommand('Runtime.enable');
  await sendCommand('Page.enable');

  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.method === 'Runtime.consoleAPICalled') {
      const args = msg.params.args.map(a => a.value || a.description).join(' ');
      console.log('[BROWSER CONSOLE]', args);
    } else if (msg.method === 'Runtime.exceptionThrown') {
      console.error('[BROWSER EXCEPTION]', msg.params.exceptionDetails);
    }
    if (msg.id && callbacks.has(msg.id)) {
      const cb = callbacks.get(msg.id);
      callbacks.delete(msg.id);
      if (msg.error) cb.reject(msg.error);
      else cb.resolve(msg.result);
    }
  };

  async function evaluate(expression) {
    const res = await sendCommand('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (res.exceptionDetails) {
      throw new Error(JSON.stringify(res.exceptionDetails));
    }
    return res.result?.value;
  }

  async function captureScreenshot(filename, clip = null) {
    // Force a fresh render
    await evaluate(`(() => {
      if (window.__LOVE_STORY_RENDER__) window.__LOVE_STORY_RENDER__();
    })()`);
    await sleep(200);

    const shotParams = { format: 'png' };
    if (clip) shotParams.clip = clip;

    const shotRes = await sendCommand('Page.captureScreenshot', shotParams);
    const buf = Buffer.from(shotRes.data, 'base64');
    const fullPath = path.join(ARTIFACT_DIR, filename);
    fs.writeFileSync(fullPath, buf);
    console.log(`Saved screenshot: ${filename} (${buf.length} bytes)`);
  }

  // Navigate to http://localhost:5173/ and wait for load
  console.log('Navigating to http://localhost:5173/...');
  await sendCommand('Page.navigate', { url: 'http://localhost:5173/' });

  console.log('Waiting for App to mount...');
  let ready = false;
  for (let i = 0; i < 50; i++) {
    await sleep(300);
    try {
      const check = await evaluate(`typeof window.__SET_STAGE__ === 'function'`);
      if (check) {
        ready = true;
        break;
      }
    } catch (e) {}
  }

  if (!ready) {
    const docReady = await evaluate(`document.readyState`);
    const rootHtml = await evaluate(`document.getElementById('root')?.innerHTML`);
    console.error('App failed to mount! docReady:', docReady, 'rootHtml:', rootHtml);
    chromeProc.kill();
    process.exit(1);
  }

  // Switch to PROPOSAL stage
  console.log('Switching to PROPOSAL stage...');
  await evaluate(`(() => {
    window.__SET_STAGE__('PROPOSAL');
  })()`);

  // Wait for love story particles to load and timeline to initialize
  for (let i = 0; i < 30; i++) {
    await sleep(300);
    const hasTl = await evaluate(`Boolean(window.__LOVE_STORY_TL__ && window.__LOVE_STORY_STATE__)`);
    if (hasTl) break;
  }

  // Pause timeline for deterministic state inspections
  await evaluate(`(() => {
    window.__LOVE_STORY_TL__.pause();
  })()`);

  // ----------------------------------------------------------------------------------
  // TEST A: ROSE HELD BY THE MAN
  // Full open rose visible, correct size, complete stem and leaves gripped by man's hand
  // State: fully formed (reveal = 1.0), man offering rose (manOffer = 1.0), woman not reached yet (womanReach = 0.0)
  // ----------------------------------------------------------------------------------
  console.log('\n--- 1. VERIFYING TEST A: ROSE HELD BY THE MAN ---');
  await evaluate(`(() => {
    const s = window.__LOVE_STORY_STATE__;
    s.reveal = 1.0;
    s.manOffer = 1.0;
    s.womanReach = 0.0;
    s.wave = 0.0;
    s.freeze = 0.0;
    s.dissolve = 0.0;
    s.alpha = 1.0;
    window.__LOVE_STORY_UPDATE_UNIFORMS__();
  })()`);
  await sleep(400);

  const testAData = await evaluate(`(() => {
    const s = window.__LOVE_STORY_STATE__;
    const u = window.__LOVE_STORY_UNIFORMS__;
    return {
      reveal: s.reveal,
      manOffer: s.manOffer,
      womanReach: s.womanReach,
      wave: s.wave,
      uOfferUniform: u.uManOfferProgress.value,
      uWomanReachUniform: u.uWomanReachProgress.value,
    };
  })()`);
  const macroClip = { x: 420, y: 150, width: 440, height: 320, scale: 2 };

  console.log('Test A State:', testAData);
  await captureScreenshot('Test_A_rose_held_by_man.png');
  await captureScreenshot('Test_A_detail_rose_held_by_man.png', macroClip);

  // ----------------------------------------------------------------------------------
  // TEST B: REFERENCE IMAGE 1 — JUST BEFORE CONTACT
  // Woman's hand approaches the rose, small clearly visible gap before outer petal
  // State: womanReach = 0.85 (fingertip close to petal with distinct visible gap)
  // ----------------------------------------------------------------------------------
  console.log('\n--- 2. VERIFYING TEST B: REFERENCE IMAGE 1 (JUST BEFORE CONTACT) ---');
  await evaluate(`(() => {
    const s = window.__LOVE_STORY_STATE__;
    s.reveal = 1.0;
    s.manOffer = 1.0;
    s.womanReach = 0.85; // Just before contact (gap visible)
    s.wave = 0.0;
    s.freeze = 0.0;
    s.dissolve = 0.0;
    s.alpha = 1.0;
    window.__LOVE_STORY_UPDATE_UNIFORMS__();
  })()`);
  await sleep(400);

  const testBData = await evaluate(`(() => {
    const s = window.__LOVE_STORY_STATE__;
    return {
      reveal: s.reveal,
      manOffer: s.manOffer,
      womanReach: s.womanReach,
      wave: s.wave
    };
  })()`);
  console.log('Test B State:', testBData);
  await captureScreenshot('Test_B_woman_approaching.png');
  await captureScreenshot('Test_B_detail_hand_rose_gap.png', macroClip);

  // ----------------------------------------------------------------------------------
  // TEST C: REFERENCE IMAGE 2 — EXACT FINGERTIP CONTACT
  // Woman's index fingertip makes delicate, genuine contact with outer rose petal
  // State: womanReach = 1.0, freeze = 1.0, wave = 0.0 (moment of contact)
  // ----------------------------------------------------------------------------------
  console.log('\n--- 3. VERIFYING TEST C: REFERENCE IMAGE 2 (EXACT FINGERTIP CONTACT) ---');
  await evaluate(`(() => {
    const s = window.__LOVE_STORY_STATE__;
    s.reveal = 1.0;
    s.manOffer = 1.0;
    s.womanReach = 1.0; // Exact contact
    s.wave = 0.0;
    s.freeze = 1.0;
    s.dissolve = 0.0;
    s.alpha = 1.0;
    window.__LOVE_STORY_UPDATE_UNIFORMS__();
  })()`);
  await sleep(400);

  const testCData = await evaluate(`(() => {
    const s = window.__LOVE_STORY_STATE__;
    return {
      reveal: s.reveal,
      manOffer: s.manOffer,
      womanReach: s.womanReach,
      freeze: s.freeze,
      wave: s.wave
    };
  })()`);
  console.log('Test C State:', testCData);
  await captureScreenshot('Test_C_exact_fingertip_contact.png');
  await captureScreenshot('Test_C_detail_fingertip_contact.png', macroClip);

  // ----------------------------------------------------------------------------------
  // TEST D: TWO-WAVE EFFECT
  // Exactly two waves begin at contact, both spread through rose and characters
  // State: wave = 0.45 (Wave 1 and Wave 2 expanding outwards across rose, man and woman)
  // ----------------------------------------------------------------------------------
  console.log('\n--- 4. VERIFYING TEST D: TWO-WAVE EFFECT ---');
  await evaluate(`(() => {
    const s = window.__LOVE_STORY_STATE__;
    s.reveal = 1.0;
    s.manOffer = 1.0;
    s.womanReach = 1.0;
    s.wave = 0.45; // Both waves actively propagating
    s.freeze = 1.0;
    s.dissolve = 0.0;
    s.alpha = 1.0;
    window.__LOVE_STORY_UPDATE_UNIFORMS__();
  })()`);
  await sleep(400);

  const testDData = await evaluate(`(() => {
    const s = window.__LOVE_STORY_STATE__;
    return {
      reveal: s.reveal,
      manOffer: s.manOffer,
      womanReach: s.womanReach,
      wave: s.wave
    };
  })()`);
  console.log('Test D State:', testDData);
  await captureScreenshot('Test_D_two_wave_effect.png');

  console.log('\n========================================================================');
  console.log('ALL FOUR REQUIRED VISUAL TESTS (A, B, C, D) SUCCESSFULLY CAPTURED!');
  console.log('========================================================================');

  chromeProc.kill();
  process.exit(0);
}

run().catch(console.error);
