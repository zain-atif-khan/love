import React, { useEffect, useRef, useMemo } from 'react';
import * as THREE from 'three';
import { TWO_LIVES_CONFIG } from '../config/memoriesConfig';

// Deterministic normalized scroll timeline for Section 8 (progress in [0, 1])
const T = {
  openIn: 0.05,
  openHold: 0.13,
  openDissolve: 0.20,
  namesEnterStart: 0.20,
  namesFormed: 0.36,
  namesHoldEnd: 0.45,
  morphStart: 0.45,
  heartFormed: 0.62,
  initialsStart: 0.56,
  initialsFormed: 0.65,
  beat1Center: 0.695,
  beat2Center: 0.745,
  closingStart: 0.77,
  closingFull: 0.87,
  closingHoldEnd: 0.91,
  endFade: 1.0,
};

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(e0, e1, x) {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

function hexToRgbNorm(hex) {
  const clean = String(hex || '#f498b0').replace('#', '');
  const n = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  if (Number.isNaN(n)) return [0.957, 0.596, 0.690];
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

/**
 * Samples pixel coordinates from actual rendered text glyphs on an offscreen canvas.
 * Automatically scales font size so short and long names fit cleanly without clipping.
 */
function sampleGlyphPoints(text, maxWidthPx, baseFontPx, targetCount, centerXWorld, centerYWorld, worldScale) {
  const cvs = document.createElement('canvas');
  const cw = Math.max(320, Math.ceil(maxWidthPx * 1.15));
  const ch = Math.max(180, Math.ceil(baseFontPx * 2.4));
  cvs.width = cw;
  cvs.height = ch;
  const ctx = cvs.getContext('2d');
  if (!ctx) return [];

  let fontSize = baseFontPx;
  const family = '"Cormorant Garamond", Georgia, serif';
  ctx.font = `italic 400 ${fontSize}px ${family}`;
  const measured = ctx.measureText(text).width;
  if (measured > maxWidthPx * 0.92 && measured > 0) {
    fontSize = Math.max(22, Math.floor(fontSize * ((maxWidthPx * 0.92) / measured)));
    ctx.font = `italic 400 ${fontSize}px ${family}`;
  }

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cw / 2, ch / 2);

  const data = ctx.getImageData(0, 0, cw, ch).data;
  const candidates = [];
  for (let y = 0; y < ch; y += 2) {
    for (let x = 0; x < cw; x += 2) {
      const a = data[(y * cw + x) * 4 + 3];
      if (a > 105) {
        candidates.push([
          centerXWorld + (x - cw / 2) * worldScale,
          centerYWorld + (ch / 2 - y) * worldScale,
          (Math.random() - 0.5) * 0.08,
        ]);
      }
    }
  }

  if (candidates.length === 0) return [];
  const out = [];
  for (let i = 0; i < targetCount; i++) {
    const pick = candidates[Math.floor((i / targetCount) * candidates.length)];
    out.push([
      pick[0] + (Math.random() - 0.5) * 0.008,
      pick[1] + (Math.random() - 0.5) * 0.008,
      pick[2],
    ]);
  }
  return out;
}

/**
 * Samples a delicate 3D heart surface with higher density along its outer contour.
 */
function sampleHeartPoint(scale = 0.086, centerY = 0.36) {
  const t = Math.random() * Math.PI * 2;
  const edgeBias = Math.random() < 0.68 ? 0.90 + Math.random() * 0.12 : Math.pow(Math.random(), 0.45) * 0.92;
  const x = 16 * Math.pow(Math.sin(t), 3) * scale * edgeBias;
  const y = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * scale * edgeBias + centerY;
  const depth = Math.sin(t * 2.0) * 0.14 * edgeBias + (Math.random() - 0.5) * (0.28 * (1 - edgeBias * 0.5));
  return [x, y, depth];
}

export function TwoLivesOneStory({
  scrollContainerRef,
  config = TWO_LIVES_CONFIG,
  isMobile = false,
  isPortrait = false,
}) {
  const sectionRef = useRef(null);
  const canvasHostRef = useRef(null);
  const openingTextRef = useRef(null);
  const openingCanvasRef = useRef(null);
  const closingWrapRef = useRef(null);
  const closingCanvasRef = useRef(null);
  const closingWordRefs = useRef([]);
  const progressRef = useRef(0);
  const openParticlesRef = useRef(null);
  const closeParticlesRef = useRef(null);
  const maskSizeRef = useRef({ w: 0, h: 0 });

  const firstInitial = (config.firstInitial || config.firstName?.[0] || 'A').toUpperCase();
  const secondInitial = (config.secondInitial || config.secondName?.[0] || 'B').toUpperCase();
  const initialsLabel = `${firstInitial} & ${secondInitial}`;

  const closingLinesWords = useMemo(
    () => (config.closingLines || []).map((line) => line.split(/\s+/).filter(Boolean)),
    [config.closingLines]
  );
  const totalClosingWords = useMemo(
    () => closingLinesWords.reduce((sum, arr) => sum + arr.length, 0),
    [closingLinesWords]
  );

  useEffect(() => {
    const host = canvasHostRef.current;
    const section = sectionRef.current;
    const scroller = scrollContainerRef?.current;
    if (!host || !section || !scroller) return;

    const width = Math.max(1, host.clientWidth || window.innerWidth);
    const height = Math.max(1, host.clientHeight || window.innerHeight);
    const [cr, cg, cb] = hexToRgbNorm(config.particleColor);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#000000');

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 40);
    camera.position.set(0, 0.12, 5.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.setClearColor('#000000', 1);
    host.appendChild(renderer.domElement);

    // -------------------------------------------------------------
    // 1. Unified Stable Particle Pool: Left Name + Right Name -> Heart
    // -------------------------------------------------------------
    const HALF_COUNT = isMobile ? 2200 : 3400;
    const TOTAL = HALF_COUNT * 2;
    const worldScale = isMobile ? (isPortrait ? 0.0085 : 0.0105) : 0.0115;
    const nameOffsetX = isMobile ? (isPortrait ? 0.92 : 1.38) : 1.62;
    const maxNamePx = isMobile ? (isPortrait ? 190 : 250) : 320;
    const baseFontPx = isMobile ? (isPortrait ? 68 : 80) : 96;

    const leftTargets = sampleGlyphPoints(config.firstName, maxNamePx, baseFontPx, HALF_COUNT, -nameOffsetX, 0.18, worldScale);
    const rightTargets = sampleGlyphPoints(config.secondName, maxNamePx, baseFontPx, HALF_COUNT, nameOffsetX, 0.18, worldScale);

    const aStart = new Float32Array(TOTAL * 3);
    const aName = new Float32Array(TOTAL * 3);
    const aHeart = new Float32Array(TOTAL * 3);
    const aSide = new Float32Array(TOTAL); // -1 left, +1 right
    const aSeed = new Float32Array(TOTAL);
    const aSize = new Float32Array(TOTAL);

    const heartScale = isMobile ? (isPortrait ? 0.068 : 0.078) : 0.086;
    const heartCenterY = isMobile ? 0.42 : 0.40;

    for (let i = 0; i < TOTAL; i++) {
      const isLeft = i < HALF_COUNT;
      const side = isLeft ? -1.0 : 1.0;
      const localIdx = isLeft ? i : i - HALF_COUNT;
      const namePt = (isLeft ? leftTargets[localIdx] : rightTargets[localIdx]) || [side * nameOffsetX, 0.18, 0];
      const heartPt = sampleHeartPoint(heartScale, heartCenterY);

      // Organic curved starting positions off to the left / right sides
      const spreadY = (Math.random() - 0.5) * 3.6;
      const spreadZ = (Math.random() - 0.5) * 2.8;
      aStart[i * 3 + 0] = side * (4.4 + Math.random() * 2.2);
      aStart[i * 3 + 1] = spreadY + 0.2;
      aStart[i * 3 + 2] = spreadZ;

      aName[i * 3 + 0] = namePt[0];
      aName[i * 3 + 1] = namePt[1];
      aName[i * 3 + 2] = namePt[2];

      aHeart[i * 3 + 0] = heartPt[0];
      aHeart[i * 3 + 1] = heartPt[1];
      aHeart[i * 3 + 2] = heartPt[2];

      aSide[i] = side;
      aSeed[i] = Math.random();
      aSize[i] = 1.15 + Math.random() * 1.15;
    }

    const mainGeo = new THREE.BufferGeometry();
    mainGeo.setAttribute('position', new THREE.BufferAttribute(aName.slice(), 3));
    mainGeo.setAttribute('aStart', new THREE.BufferAttribute(aStart, 3));
    mainGeo.setAttribute('aName', new THREE.BufferAttribute(aName, 3));
    mainGeo.setAttribute('aHeart', new THREE.BufferAttribute(aHeart, 3));
    mainGeo.setAttribute('aSide', new THREE.BufferAttribute(aSide, 1));
    mainGeo.setAttribute('aSeed', new THREE.BufferAttribute(aSeed, 1));
    mainGeo.setAttribute('aSize', new THREE.BufferAttribute(aSize, 1));

    const mainMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uEnter: { value: 0 },
        uMorph: { value: 0 },
        uBeat: { value: 0 },
        uDisperse: { value: 0 },
        uOpacity: { value: 0 },
        uColor: { value: new THREE.Color(cr, cg, cb) },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uEnter;
        uniform float uMorph;
        uniform float uBeat;
        uniform float uDisperse;
        uniform float uPixelRatio;

        attribute vec3 aStart;
        attribute vec3 aName;
        attribute vec3 aHeart;
        attribute float aSide;
        attribute float aSeed;
        attribute float aSize;

        varying float vAlpha;
        varying float vBoost;

        void main() {
          // Stage 1: Curved entry from left/right sides into the two readable names
          float eLocal = clamp((uEnter - aSeed * 0.22) / 0.78, 0.0, 1.0);
          float eEase = eLocal * eLocal * (3.0 - 2.0 * eLocal);
          vec3 pEnter = mix(aStart, aName, eEase);
          // Graceful sweeping arc on entry
          float enterArc = sin(eEase * 3.14159);
          pEnter.y += enterArc * (0.45 + aSeed * 0.45) * (aSeed > 0.5 ? 1.0 : -0.6);
          pEnter.z += enterArc * aSide * 0.65;

          // Stage 2: Same exact particles dissolve from names and intertwine into the heart
          float mLocal = clamp((uMorph - aSeed * 0.16) / 0.84, 0.0, 1.0);
          float mEase = mLocal * mLocal * (3.0 - 2.0 * mLocal);
          vec3 p = mix(pEnter, aHeart, mEase);
          float swirlArc = sin(mEase * 3.14159);
          p.x += swirlArc * sin(mEase * 6.28318 + aSeed * 4.0) * 0.35 * aSide;
          p.y += swirlArc * (aSeed - 0.45) * 0.85;
          p.z += swirlArc * aSide * 0.95 * cos(mEase * 3.14159);

          // Stage 3: Soft heartbeat expansion centered on the heart
          vec3 hCenter = vec3(0.0, ${heartCenterY.toFixed(2)}, 0.0);
          p = hCenter + (p - hCenter) * (1.0 + uBeat * 0.085);

          // Subtle living drift
          p.y += sin(uTime * 0.9 + aSeed * 12.0) * 0.012;
          p.x += cos(uTime * 0.7 + aSeed * 10.0) * 0.008;

          // Stage 4: Final dispersion into darkness
          if (uDisperse > 0.001) {
            float dPow = uDisperse * uDisperse;
            vec3 dir = normalize(p - hCenter + vec3(0.001, 0.001, 0.001));
            p += dir * dPow * (1.2 + aSeed * 2.2);
            p.y += dPow * (0.4 + aSeed * 0.9);
          }

          vBoost = uBeat;
          vAlpha = eEase * (1.0 - smoothstep(0.08, 0.96, uDisperse));

          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(aSize * uPixelRatio * (1.0 + uBeat * 0.25) * (6.2 / max(0.8, -mv.z)), 1.0, 4.4);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uOpacity;
        varying float vAlpha;
        varying float vBoost;
        void main() {
          if (vAlpha <= 0.01) discard;
          vec2 c = gl_PointCoord - vec2(0.5);
          float d = length(c);
          if (d > 0.5) discard;
          float core = smoothstep(0.5, 0.06, d);
          vec3 col = mix(uColor, vec3(1.0, 0.92, 0.96), vBoost * 0.55);
          gl_FragColor = vec4(col, core * vAlpha * uOpacity * (0.68 + vBoost * 0.30));
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mainPoints = new THREE.Points(mainGeo, mainMat);
    scene.add(mainPoints);

    // -------------------------------------------------------------
    // 2. Personalized Initials Inside Heart (A & B)
    // -------------------------------------------------------------
    const INIT_COUNT = isMobile ? 900 : 1400;
    const initTargets = sampleGlyphPoints(
      initialsLabel,
      isMobile ? 220 : 300,
      isMobile ? 64 : 84,
      INIT_COUNT,
      0.0,
      heartCenterY,
      worldScale
    );
    const iPos = new Float32Array(INIT_COUNT * 3);
    const iSeed = new Float32Array(INIT_COUNT);
    for (let i = 0; i < INIT_COUNT; i++) {
      const pt = initTargets[i] || [0, heartCenterY, 0];
      iPos[i * 3 + 0] = pt[0];
      iPos[i * 3 + 1] = pt[1];
      iPos[i * 3 + 2] = pt[2] + 0.05;
      iSeed[i] = Math.random();
    }
    const initGeo = new THREE.BufferGeometry();
    initGeo.setAttribute('position', new THREE.BufferAttribute(iPos, 3));
    initGeo.setAttribute('aSeed', new THREE.BufferAttribute(iSeed, 1));
    const initMat = new THREE.ShaderMaterial({
      uniforms: {
        uOpacity: { value: 0 },
        uBeat: { value: 0 },
        uDisperse: { value: 0 },
        uColor: { value: new THREE.Color(cr, cg, cb) },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      },
      vertexShader: /* glsl */ `
        uniform float uBeat;
        uniform float uDisperse;
        uniform float uPixelRatio;
        attribute float aSeed;
        varying float vAlpha;
        void main() {
          vec3 p = position;
          vec3 c = vec3(0.0, ${heartCenterY.toFixed(2)}, 0.05);
          p = c + (p - c) * (1.0 + uBeat * 0.04);
          if (uDisperse > 0.001) {
            float d = uDisperse * uDisperse;
            p.x += (aSeed - 0.5) * d * 2.2;
            p.y += (0.4 + aSeed * 1.1) * d;
          }
          vAlpha = 1.0 - smoothstep(0.08, 0.94, uDisperse);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(2.1 * uPixelRatio * (5.8 / max(0.8, -mv.z)), 1.2, 4.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uOpacity;
        uniform float uBeat;
        varying float vAlpha;
        void main() {
          if (vAlpha <= 0.01) discard;
          vec2 c = gl_PointCoord - vec2(0.5);
          float d = length(c);
          if (d > 0.5) discard;
          float core = smoothstep(0.5, 0.06, d);
          vec3 col = mix(uColor, vec3(1.0, 0.94, 0.97), 0.38 + uBeat * 0.35);
          gl_FragColor = vec4(col, core * vAlpha * uOpacity);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const initPoints = new THREE.Points(initGeo, initMat);
    scene.add(initPoints);

    // -------------------------------------------------------------
    // 3. Two Delicate Heartbeat Wave Rings
    // -------------------------------------------------------------
    const WAVE_PTS = 160;
    const wPos = new Float32Array(WAVE_PTS * 3);
    for (let i = 0; i < WAVE_PTS; i++) {
      const t = (i / WAVE_PTS) * Math.PI * 2;
      wPos[i * 3 + 0] = 16 * Math.pow(Math.sin(t), 3) * heartScale;
      wPos[i * 3 + 1] = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * heartScale + heartCenterY;
      wPos[i * 3 + 2] = 0.02;
    }
    const waveGeo = new THREE.BufferGeometry();
    waveGeo.setAttribute('position', new THREE.BufferAttribute(wPos, 3));
    const waveMat = new THREE.PointsMaterial({
      color: new THREE.Color(cr, cg, cb),
      size: 0.032,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const wave1 = new THREE.Points(waveGeo, waveMat.clone());
    const wave2 = new THREE.Points(waveGeo, waveMat.clone());
    scene.add(wave1);
    scene.add(wave2);

    // -------------------------------------------------------------
    // 4. Actual Rendered-Letter Particle Masks (Opening & Closing text)
    // -------------------------------------------------------------
    const sampleDomTextMask = (containerEl, canvasEl) => {
      if (!containerEl || !canvasEl) return [];
      const vw = Math.max(1, window.innerWidth);
      const vh = Math.max(1, window.innerHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvasEl.width = vw * dpr;
      canvasEl.height = vh * dpr;
      const ctx = canvasEl.getContext('2d');
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const off = document.createElement('canvas');
      off.width = vw;
      off.height = vh;
      const octx = off.getContext('2d');
      if (!octx) return [];

      octx.fillStyle = config.particleColor || '#f498b0';
      octx.textAlign = 'center';
      octx.textBaseline = 'middle';

      const nodes = containerEl.querySelectorAll('[data-glyph-line]');
      nodes.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;
        const cs = window.getComputedStyle(el);
        octx.font = `${cs.fontStyle || 'italic'} ${cs.fontWeight || '400'} ${cs.fontSize || '36px'} ${cs.fontFamily || '"Cormorant Garamond", Georgia, serif'}`;
        if ('letterSpacing' in octx && cs.letterSpacing && cs.letterSpacing !== 'normal') {
          octx.letterSpacing = cs.letterSpacing;
        }
        octx.fillText(el.textContent || '', rect.left + rect.width / 2, rect.top + rect.height / 2);
      });

      const data = octx.getImageData(0, 0, vw, vh).data;
      const pts = [];
      const step = isMobile ? 3 : 2;
      for (let y = 0; y < vh; y += step) {
        for (let x = 0; x < vw; x += step) {
          const a = data[(y * vw + x) * 4 + 3];
          if (a > 95) {
            const ang = Math.random() * Math.PI * 2;
            const dist = 20 + Math.random() * 64;
            pts.push({
              x, y,
              dx: Math.cos(ang) * dist,
              dy: Math.sin(ang) * dist - (16 + Math.random() * 38),
              r: 0.65 + Math.random() * 0.85,
              baseA: (a / 255) * 0.90,
              delay: Math.random() * 0.22,
            });
          }
        }
      }
      maskSizeRef.current = { w: vw, h: vh };
      return pts;
    };

    const drawDissolveMask = (canvasEl, pts, dissolveT) => {
      if (!canvasEl || !pts) return;
      const ctx = canvasEl.getContext('2d');
      const { w: vw, h: vh } = maskSizeRef.current;
      if (!ctx || vw <= 0 || vh <= 0) return;
      ctx.clearRect(0, 0, vw, vh);
      if (dissolveT <= 0.005 || dissolveT >= 0.995) return;
      for (let i = 0; i < pts.length; i++) {
        const pt = pts[i];
        const lt = clamp01((dissolveT - pt.delay) / (1 - pt.delay));
        const a = pt.baseA * (1 - lt * lt);
        if (a <= 0.01) continue;
        ctx.fillStyle = `rgba(244, 152, 176, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(pt.x + pt.dx * lt, pt.y + pt.dy * lt, pt.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const rebuildMasks = () => {
      openParticlesRef.current = sampleDomTextMask(openingTextRef.current, openingCanvasRef.current);
      closeParticlesRef.current = sampleDomTextMask(closingWrapRef.current, closingCanvasRef.current);
    };
    const maskTimer = setTimeout(rebuildMasks, 300);

    // -------------------------------------------------------------
    // 5. Scroll Tracking (Deterministic & Reversible)
    // -------------------------------------------------------------
    const computeProgress = () => {
      const rect = section.getBoundingClientRect();
      const scrollable = Math.max(1, section.offsetHeight - scroller.clientHeight);
      const p = clamp01(-rect.top / scrollable);
      progressRef.current = p;
      window.__TWO_LIVES_PROGRESS__ = p;
    };

    const onScroll = () => computeProgress();
    const onResize = () => {
      const w = Math.max(1, host.clientWidth || window.innerWidth);
      const h = Math.max(1, host.clientHeight || window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      rebuildMasks();
      computeProgress();
    };

    scroller.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    computeProgress();

    // -------------------------------------------------------------
    // 6. Render Loop
    // -------------------------------------------------------------
    let rafId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    const pulseGaussian = (x, center, widthSigma) => {
      const d = (x - center) / widthSigma;
      return Math.exp(-d * d * 2.5);
    };

    const tick = () => {
      if (disposed) return;
      const elapsed = clock.getElapsedTime();
      const p = progressRef.current;

      // Opening message ("Two different lives.")
      const openIn = smoothstep(0.01, T.openIn, p);
      const openDis = smoothstep(T.openHold, T.openDissolve, p);
      if (openingTextRef.current) {
        openingTextRef.current.style.opacity = String(openIn * (1 - smoothstep(0.0, 0.35, openDis)));
      }
      drawDissolveMask(openingCanvasRef.current, openParticlesRef.current, openDis);

      // Name entry -> hold -> intertwining morph -> heart -> dispersion
      const enter = smoothstep(T.namesEnterStart, T.namesFormed, p);
      const morph = smoothstep(T.morphStart, T.heartFormed, p);
      const disperse = smoothstep(T.closingHoldEnd, T.endFade, p);

      // Exactly two deterministic heartbeats
      const b1 = pulseGaussian(p, T.beat1Center, 0.022);
      const b2 = pulseGaussian(p, T.beat2Center, 0.022);
      const beat = Math.min(1, b1 + b2);

      // Two delicate expanding heartbeat wave rings
      const w1t = clamp01((p - (T.beat1Center - 0.012)) / 0.065);
      wave1.scale.setScalar(1.0 + w1t * 0.72);
      wave1.position.y = heartCenterY * (1 - (1.0 + w1t * 0.72));
      wave1.material.opacity = w1t > 0 && w1t < 1 ? Math.sin(w1t * Math.PI) * 0.36 * (1 - disperse) : 0;

      const w2t = clamp01((p - (T.beat2Center - 0.012)) / 0.065);
      wave2.scale.setScalar(1.0 + w2t * 0.72);
      wave2.position.y = heartCenterY * (1 - (1.0 + w2t * 0.72));
      wave2.material.opacity = w2t > 0 && w2t < 1 ? Math.sin(w2t * Math.PI) * 0.36 * (1 - disperse) : 0;

      mainMat.uniforms.uTime.value = elapsed;
      mainMat.uniforms.uEnter.value = enter;
      mainMat.uniforms.uMorph.value = morph;
      mainMat.uniforms.uBeat.value = beat;
      mainMat.uniforms.uDisperse.value = disperse;
      mainMat.uniforms.uOpacity.value = enter > 0.001 ? 1.0 : 0.0;

      // Personalized initials inside the heart
      const initOp = smoothstep(T.initialsStart, T.initialsFormed, p);
      initMat.uniforms.uOpacity.value = initOp;
      initMat.uniforms.uBeat.value = beat;
      initMat.uniforms.uDisperse.value = disperse;

      // Closing message word-by-word reveal (all hidden initially — zero flash)
      const closeDis = smoothstep(T.closingHoldEnd, T.endFade - 0.02, p);
      const wordSpan = (T.closingFull - T.closingStart) / Math.max(1, totalClosingWords);
      closingWordRefs.current.forEach((el, idx) => {
        if (!el) return;
        const wStart = T.closingStart + idx * wordSpan;
        const wOp = smoothstep(wStart, wStart + wordSpan * 1.4, p) * (1 - smoothstep(0.0, 0.35, closeDis));
        el.style.opacity = wOp.toFixed(3);
        el.style.transform = `translate3d(0, ${((1 - Math.min(1, wOp / Math.max(0.01, 1 - closeDis))) * 6).toFixed(1)}px, 0)`;
      });
      drawDissolveMask(closingCanvasRef.current, closeParticlesRef.current, closeDis);

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(maskTimer);
      scroller.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);

      mainGeo.dispose(); mainMat.dispose();
      initGeo.dispose(); initMat.dispose();
      waveGeo.dispose(); waveMat.dispose();
      wave1.material.dispose(); wave2.material.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
      delete window.__TWO_LIVES_PROGRESS__;
    };
  }, [scrollContainerRef, config, initialsLabel, isMobile, isPortrait, totalClosingWords]);

  let flatWordIndex = 0;

  return (
    <section
      ref={sectionRef}
      data-section="two-lives-one-story"
      className="relative w-full bg-[#000000] select-none"
      style={{ height: '760vh' }}
    >
      <div className="sticky top-0 left-0 w-full h-screen bg-[#000000] overflow-hidden">
        {/* Three.js Particle Stage */}
        <div ref={canvasHostRef} className="absolute inset-0 w-full h-full pointer-events-none z-10" />

        {/* Particle Dissolution Canvases for Opening & Closing Text */}
        <canvas ref={openingCanvasRef} className="absolute inset-0 w-full h-full pointer-events-none z-30" />
        <canvas ref={closingCanvasRef} className="absolute inset-0 w-full h-full pointer-events-none z-30" />

        {/* Opening Message */}
        <div className="absolute inset-0 flex items-center justify-center px-6 text-center pointer-events-none z-20">
          <p
            ref={openingTextRef}
            data-glyph-line="opening"
            className="text-3xl sm:text-4xl md:text-5xl italic font-normal"
            style={{
              opacity: 0,
              color: config.particleColor || '#f498b0',
              fontFamily: "'Cormorant Garamond', Georgia, serif",
              letterSpacing: '0.04em',
              textShadow: '0 0 28px rgba(244, 152, 176, 0.35)',
            }}
          >
            {config.openingMessage}
          </p>
        </div>

        {/* Closing Message Below Heart (word-by-word reveal) */}
        <div
          ref={closingWrapRef}
          className="absolute inset-x-0 bottom-10 sm:bottom-14 md:bottom-16 flex flex-col items-center justify-end gap-2 px-6 text-center pointer-events-none z-20"
          style={{
            color: config.particleColor || '#f498b0',
            fontFamily: "'Cormorant Garamond', Georgia, serif",
            letterSpacing: '0.04em',
            textShadow: '0 0 24px rgba(244, 152, 176, 0.35)',
          }}
        >
          {closingLinesWords.map((words, li) => (
            <p
              key={li}
              data-glyph-line={`closing-${li}`}
              className="text-xl sm:text-2xl md:text-3xl italic font-normal m-0 leading-relaxed"
            >
              {words.map((word, wi) => {
                const idx = flatWordIndex++;
                return (
                  <span
                    key={`${li}-${wi}`}
                    ref={(el) => (closingWordRefs.current[idx] = el)}
                    className="inline-block mr-[0.26em] last:mr-0"
                    style={{ opacity: 0, willChange: 'opacity, transform' }}
                  >
                    {word}
                  </span>
                );
              })}
            </p>
          ))}
        </div>
      </div>
    </section>
  );
}
