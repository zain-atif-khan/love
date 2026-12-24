import * as THREE from 'three';

export const duration = 46; // Total cinematic duration in seconds

const TIMELINE = {
  introEnd: 3.0,          // 0–3s: opening message reveal + hold
  introDissolveEnd: 5.0,  // 3–5s: opening message glyph dissolution
  nameFormEnd: 10.0,      // 5–10s: left & right particle names assemble
  nameHoldEnd: 13.0,      // 10–13s: hold readable completed names (~3s)
  streamFormEnd: 18.0,    // 13–18s: names dissolve into two flowing curved streams
  heartFormEnd: 24.0,     // 18–24s: streams intertwine into seamless 3D heart
  initialsStart: 24.0,    // 24–27s: initials form inside heart
  initialsEnd: 27.0,
  beat1Start: 27.0,       // 27–30s: two gentle realistic heartbeats
  beat1End: 28.4,
  beat2Start: 28.5,
  beat2End: 30.0,
  closingLayoutEnd: 32.0, // 30–32s: heart scales down 15-20% & rises responsively
  closingMsgEnd: 38.0,    // 32–38s: closing lines reveal word-by-word
  finalHoldEnd: 43.0,     // 38–43s: completed heart + message hold (~5s)
  dissolveEnd: 46.0,      // 43–46s: initials, heart & closing text dissolve to black
};

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(e0, e1, x) {
  const t = clamp01((x - e0) / Math.max(1e-5, e1 - e0));
  return t * t * (3 - 2 * t);
}

function easeInOutCubic(t) {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function easeOutCubic(t) {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

function mulberry32(seed) {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hexToRgbNorm(hex) {
  const clean = String(hex || '#f498b0').replace('#', '');
  const n = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  if (Number.isNaN(n)) return [0.957, 0.596, 0.69];
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function getPhaseName(t) {
  if (t < TIMELINE.introEnd) return 'intro';
  if (t < TIMELINE.introDissolveEnd) return 'intro-dissolve';
  if (t < TIMELINE.nameFormEnd) return 'name-formation';
  if (t < TIMELINE.nameHoldEnd) return 'name-hold';
  if (t < TIMELINE.streamFormEnd) return 'stream-formation';
  if (t < TIMELINE.heartFormEnd) return 'heart-formation';
  if (t < TIMELINE.initialsEnd) return 'initials-formation';
  if (t < TIMELINE.beat1End) return 'heartbeat-one';
  if (t < TIMELINE.beat2End) return 'heartbeat-two';
  if (t < TIMELINE.closingLayoutEnd) return 'closing-layout';
  if (t < TIMELINE.closingMsgEnd) return 'closing-message';
  if (t < TIMELINE.finalHoldEnd) return 'final-hold';
  if (t < TIMELINE.dissolveEnd) return 'dissolve';
  return 'complete';
}

/**
 * Evaluates a realistic heartbeat double-peak pulse curve (lub-dub) in [0, 1].
 */
function heartbeatPulse(t, start, end) {
  if (t < start || t > end) return 0;
  const u = (t - start) / (end - start);
  const lub = Math.exp(-Math.pow((u - 0.24) / 0.11, 2));
  const dub = 0.62 * Math.exp(-Math.pow((u - 0.54) / 0.10, 2));
  return Math.min(1, lub + dub);
}

/**
 * Samples high-precision glyph pixel coordinates for names and monogram initials.
 */
function sampleGlyphPoints(text, targetCount, maxWidthWorld, baseHeightWorld, centerX, centerY, seed = 42) {
  const rand = mulberry32(seed);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const cw = 900;
  const ch = 260;
  canvas.width = cw;
  canvas.height = ch;

  let fontSize = 156;
  ctx.font = `italic 600 ${fontSize}px 'Cormorant Garamond', Georgia, serif`;
  let measured = ctx.measureText(text).width;
  const maxPx = cw * 0.86;
  if (measured > maxPx) {
    fontSize = Math.max(48, Math.floor(fontSize * (maxPx / measured)));
    ctx.font = `italic 600 ${fontSize}px 'Cormorant Garamond', Georgia, serif`;
    measured = ctx.measureText(text).width;
  }

  ctx.clearRect(0, 0, cw, ch);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cw * 0.5, ch * 0.52);

  const img = ctx.getImageData(0, 0, cw, ch).data;
  const pixels = [];
  let minX = cw, maxX = 0, minY = ch, maxY = 0;

  for (let y = 0; y < ch; y += 2) {
    for (let x = 0; x < cw; x += 2) {
      const a = img[(y * cw + x) * 4 + 3];
      if (a > 72) {
        pixels.push([x, y, a / 255]);
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  const out = new Float32Array(targetCount * 3);
  const alphaOut = new Float32Array(targetCount);
  if (pixels.length === 0) return { positions: out, strength: alphaOut };

  const boxW = Math.max(1, maxX - minX);
  const boxH = Math.max(1, maxY - minY);
  const midX = (minX + maxX) * 0.5;
  const midY = (minY + maxY) * 0.5;

  const scaleX = maxWidthWorld / boxW;
  const scaleY = baseHeightWorld / boxH;
  const scale = Math.min(scaleX, scaleY);

  // Shuffle deterministically so sampling covers every letter stroke evenly
  for (let i = pixels.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = pixels[i];
    pixels[i] = pixels[j];
    pixels[j] = tmp;
  }

  for (let i = 0; i < targetCount; i++) {
    const p = pixels[i % pixels.length];
    const jitter = (rand() - 0.5) * 1.1 * scale;
    const jY = (rand() - 0.5) * 1.1 * scale;
    out[i * 3] = centerX + (p[0] - midX) * scale + jitter;
    out[i * 3 + 1] = centerY - (p[1] - midY) * scale + jY;
    out[i * 3 + 2] = (rand() - 0.5) * 0.04;
    alphaOut[i] = p[2];
  }

  return { positions: out, strength: alphaOut };
}

/**
 * Generates a seamless 3D sculptural heart surface using TRUE ARC-LENGTH resampling
 * along the perimeter (eliminating the sin^3(u) clustering seam at x = 0 completely!)
 * plus uniform interior rejection sampling for smooth velvety depth.
 */
function sampleSeamless3DHeart(count, radiusScale = 1.0, seed = 8808) {
  const rand = mulberry32(seed);
  const pos = new Float32Array(count * 3);
  const shade = new Float32Array(count);
  const contour = new Float32Array(count);

  const evalHeartXY = (u) => {
    const s = Math.sin(u);
    const x = 16 * s * s * s;
    const y = 13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u);
    return [x / 16.5, (y + 1.8) / 16.5];
  };

  // Build uniform arc-length lookup table around the entire closed heart perimeter
  const SAMPLES = 1024;
  const arcU = new Float32Array(SAMPLES + 1);
  const arcX = new Float32Array(SAMPLES + 1);
  const arcY = new Float32Array(SAMPLES + 1);
  const cumLen = new Float32Array(SAMPLES + 1);
  let prev = evalHeartXY(0);
  arcU[0] = 0;
  arcX[0] = prev[0];
  arcY[0] = prev[1];
  cumLen[0] = 0;
  for (let i = 1; i <= SAMPLES; i++) {
    const u = (i / SAMPLES) * Math.PI * 2;
    const cur = evalHeartXY(u);
    const ds = Math.hypot(cur[0] - prev[0], cur[1] - prev[1]);
    arcU[i] = u;
    arcX[i] = cur[0];
    arcY[i] = cur[1];
    cumLen[i] = cumLen[i - 1] + ds;
    prev = cur;
  }
  const totalLen = cumLen[SAMPLES];

  const samplePerimeterAt = (sTarget) => {
    let lo = 0;
    let hi = SAMPLES;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cumLen[mid] < sTarget) lo = mid + 1;
      else hi = mid;
    }
    const i1 = Math.max(1, lo);
    const i0 = i1 - 1;
    const denom = Math.max(1e-6, cumLen[i1] - cumLen[i0]);
    const t = (sTarget - cumLen[i0]) / denom;
    return [
      arcX[i0] + (arcX[i1] - arcX[i0]) * t,
      arcY[i0] + (arcY[i1] - arcY[i0]) * t,
    ];
  };

  // Exact polygon point-in-heart test using the SAME evalHeartXY perimeter
  // so 100% of interior particles stay cleanly inside both rounded lobes!
  const polyN = 128;
  const polyX = new Float32Array(polyN);
  const polyY = new Float32Array(polyN);
  for (let i = 0; i < polyN; i++) {
    const [x, y] = evalHeartXY((i / polyN) * Math.PI * 2);
    polyX[i] = x;
    polyY[i] = y;
  }
  const insideHeart = (nx, ny) => {
    let inside = false;
    for (let i = 0, j = polyN - 1; i < polyN; j = i++) {
      const xi = polyX[i], yi = polyY[i];
      const xj = polyX[j], yj = polyY[j];
      if ((yi > ny) !== (yj > ny) && nx < ((xj - xi) * (ny - yi)) / (yj - yi + 1e-9) + xi) {
        inside = !inside;
      }
    }
    return inside;
  };

  for (let i = 0; i < count; i++) {
    const bucket = rand();
    let px = 0;
    let py = 0;
    let radial = 1.0;
    let isEdge = 0;

    if (bucket < 0.56) {
      // Uniform arc-length perimeter contour shell (no clustering at top cleft or bottom tip!)
      const [hx, hy] = samplePerimeterAt(rand() * totalLen);
      radial = 0.89 + Math.pow(rand(), 0.72) * 0.11;
      px = hx * radial * radiusScale + (rand() - 0.5) * 0.008 * radiusScale;
      py = hy * radial * radiusScale + (rand() - 0.5) * 0.008 * radiusScale;
      isEdge = 1;
    } else {
      // Uniform 2D area rejection fill strictly inside the exact heart perimeter
      let found = false;
      for (let tries = 0; tries < 28; tries++) {
        const tx = (rand() * 2 - 1) * 1.0;
        const ty = (rand() * 2 - 1) * 1.0;
        if (insideHeart(tx, ty)) {
          px = tx * radiusScale * 0.94;
          py = ty * radiusScale * 0.94;
          radial = Math.min(0.95, Math.hypot(tx * 0.92, ty * 0.92));
          found = true;
          break;
        }
      }
      if (!found) {
        const [hx, hy] = samplePerimeterAt(rand() * totalLen);
        radial = 0.55 + rand() * 0.32;
        px = hx * radial * radiusScale;
        py = hy * radial * radiusScale;
      }
    }

    // Smooth pillowed 3D thickness tapering cleanly toward edges
    const thicknessProfile = Math.sqrt(Math.max(0.0, 1.0 - radial * radial * 0.94));
    const frontSign = rand() < 0.58 ? 1 : -1;
    const zThickness = 0.34 * radiusScale;
    const z = frontSign * thicknessProfile * zThickness * (0.68 + 0.32 * rand());

    pos[i * 3] = px;
    pos[i * 3 + 1] = py;
    pos[i * 3 + 2] = z;

    const frontFactor = smoothstep(-0.32 * radiusScale, 0.28 * radiusScale, z);
    const rimLight = isEdge ? 0.88 + 0.14 * rand() : 0.48 + 0.40 * frontFactor;
    shade[i] = Math.min(1.0, rimLight);
    contour[i] = isEdge;
  }

  return { positions: pos, shade, contour };
}

/**
 * Generates an accurate text-pixel dissolution mask directly from visible DOM elements
 * tagged with [data-glyph-line="..."] inside the Section 8 container.
 */
function sampleDomTextParticles(elements, hostRect, targetTotal, seed = 2026) {
  const rand = mulberry32(seed);
  const cvs = document.createElement('canvas');
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const W = Math.max(1, Math.round(hostRect.width * dpr));
  const H = Math.max(1, Math.round(hostRect.height * dpr));
  cvs.width = W;
  cvs.height = H;
  const ctx = cvs.getContext('2d', { willReadFrequently: true });
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, hostRect.width, hostRect.height);

  const list = [];
  elements.forEach((el) => {
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return;
    const cs = getComputedStyle(el);
    ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    ctx.fillStyle = cs.color || '#f498b0';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const cx = r.left - hostRect.left + r.width * 0.5;
    const cy = r.top - hostRect.top + r.height * 0.5;
    ctx.fillText(el.textContent || '', cx, cy);
  });

  const data = ctx.getImageData(0, 0, W, H).data;
  const step = Math.max(2, Math.round(2 * dpr));
  for (let y = 0; y < H; y += step) {
    for (let x = 0; x < W; x += step) {
      const a = data[(y * W + x) * 4 + 3];
      if (a > 60) {
        list.push({
          x: x / dpr,
          y: y / dpr,
          vx: (rand() - 0.5) * 68,
          vy: -16 - rand() * 58 + (rand() - 0.5) * 28,
          size: 0.9 + rand() * 1.35,
          a: a / 255,
          seed: rand(),
        });
      }
    }
  }

  // Cap smoothly for high frame rate
  if (list.length > targetTotal) {
    const stride = list.length / targetTotal;
    const reduced = [];
    for (let i = 0; i < targetTotal; i++) {
      reduced.push(list[Math.floor(i * stride)]);
    }
    return reduced;
  }
  return list;
}

const mainParticleVertexShader = /* glsl */ `
uniform float uTime;
uniform float uNameEnter;
uniform float uStreamMix;
uniform float uHeartMix;
uniform float uBeatScale;
uniform float uBeatGlow;
uniform float uGlobalScale;
uniform float uGlobalOffsetY;
uniform float uDissolve;
uniform float uAlpha;
uniform float uPixelRatio;

attribute vec3 aNamePos;
attribute vec3 aHeartPos;
attribute vec3 aEntryPos;
attribute float aSide;
attribute float aStreamPhase;
attribute float aDepthShade;
attribute float aContour;
attribute float aRand;
attribute float aSize;

varying vec3 vColor;
varying float vAlpha;

void main() {
  // 1) Name formation from graceful left/right curved entries
  float enterEase = smoothstep(0.0, 1.0, clamp((uNameEnter - aRand * 0.24) / 0.76, 0.0, 1.0));
  float arcX = sin(enterEase * 3.1415926) * (aSide < 0.5 ? -0.18 : 0.18) * (1.0 - aRand * 0.4);
  float arcY = sin(enterEase * 3.1415926) * (0.28 + aRand * 0.20) * (aSide < 0.5 ? 1.0 : -1.0);
  vec3 namePos = mix(aEntryPos, aNamePos, enterEase) + vec3(arcX, arcY, sin(enterEase * 3.14159) * 0.22);

  // 2) Two graceful sweeping helical ribbons (wide elegant intertwined streams moving toward center!)
  float sideSign = aSide < 0.5 ? -1.0 : 1.0;
  float sCurve = clamp(uStreamMix * 1.08 - aStreamPhase * 0.14, 0.0, 1.0);
  float sweepX = mix(sideSign * 1.35, -sideSign * 0.42, smoothstep(0.0, 1.0, sCurve));
  float ribbonT = aStreamPhase * 3.8 + uStreamMix * 4.4;
  float swirlAmp = mix(0.58, 0.22, smoothstep(0.25, 1.0, sCurve));
  vec3 streamPos = vec3(
    sweepX + sideSign * sin(ribbonT + aSide * 3.1415926) * 0.46 * (1.0 - sCurve * 0.45),
    sin(aStreamPhase * 6.2831853 + uStreamMix * 3.6 + aSide * 3.1415926) * swirlAmp,
    cos(ribbonT + aSide * 3.1415926) * 0.44
  );
  // Subtle coherent ribbon width
  streamPos += vec3(cos(aRand * 19.0), sin(aRand * 13.0), cos(aRand * 7.0)) * 0.042;

  vec3 pos = mix(namePos, streamPos, smoothstep(0.0, 1.0, uStreamMix));

  // 3) Seamless 3D sculptural heart assembly (both streams interleave smoothly across entire volume!)
  float heartEase = smoothstep(0.0, 1.0, clamp((uHeartMix - aStreamPhase * 0.22) / 0.78, 0.0, 1.0));
  vec3 targetHeart = aHeartPos * uBeatScale;
  // Add gentle living breathing motion once formed
  float breath = sin(uTime * 1.6 + aRand * 6.283) * 0.006 * heartEase;
  targetHeart += vec3(breath * 0.6, breath, sin(uTime * 1.2 + aHeartPos.x * 3.0) * 0.008 * heartEase);

  pos = mix(pos, targetHeart, heartEase);

  // 4) Closing composition scale & vertical lift (responsive to viewport height!)
  pos.xy = pos.xy * uGlobalScale + vec2(0.0, uGlobalOffsetY);
  pos.z *= uGlobalScale;

  // 5) Final gentle dissolution outward into drifting blush-pink dust
  float dAlpha = 1.0;
  if (uDissolve > 0.001) {
    float delay = aRand * 0.35;
    float d = smoothstep(delay, 1.0, uDissolve);
    float dEase = d * d;
    float ang = aRand * 6.2831853;
    pos += vec3(
      cos(ang) * (0.42 + aRand * 0.55),
      0.24 + aRand * 0.62,
      sin(ang) * 0.45
    ) * dEase;
    dAlpha = 1.0 - smoothstep(0.15, 1.0, d);
  }

  // Color blending: two distinct blush-pink tones while separate -> seamless warm blush-rose heart!
  vec3 leftCol = vec3(0.98, 0.54, 0.68);   // Warm blush rose
  vec3 rightCol = vec3(0.97, 0.69, 0.80);  // Soft pale rose
  vec3 baseNameCol = mix(leftCol, rightCol, aSide);
  vec3 heartCol = mix(vec3(0.86, 0.28, 0.46), vec3(1.0, 0.70, 0.82), aDepthShade);
  vec3 col = mix(baseNameCol, heartCol, heartEase);
  // Subtle highlight glow during heartbeats
  col = mix(col, vec3(1.0, 0.88, 0.94), uBeatGlow * (0.48 + 0.35 * aContour));

  vColor = col;

  float baseVis = smoothstep(0.0, 0.16, uNameEnter);
  float nameBright = mix(1.0, 0.78 + 0.30 * aDepthShade, heartEase);
  vAlpha = baseVis * dAlpha * nameBright * uAlpha;

  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mvPosition;

  float pulse = 0.92 + 0.14 * sin(uTime * 2.8 + aRand * 6.283);
  float nameBoostSize = mix(1.26, 1.08, heartEase);
  float pSize = aSize * nameBoostSize * (1.0 + uBeatGlow * 0.24) * pulse * uPixelRatio * (3.9 / max(-mvPosition.z, 0.9));
  gl_PointSize = clamp(pSize, 1.25, 4.6);
}
`;

const mainParticleFragmentShader = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;

void main() {
  if (vAlpha <= 0.005) discard;
  vec2 c = gl_PointCoord - vec2(0.5);
  float d = length(c);
  if (d > 0.5) discard;
  float core = smoothstep(0.5, 0.06, d);
  gl_FragColor = vec4(vColor, core * vAlpha);
}
`;

const monogramVertexShader = /* glsl */ `
uniform float uTime;
uniform float uAppear;
uniform float uBeatScale;
uniform float uBeatGlow;
uniform float uGlobalScale;
uniform float uGlobalOffsetY;
uniform float uDissolve;
uniform float uPixelRatio;

attribute vec3 aScatter;
attribute float aRand;
attribute float aStrength;

varying float vAlpha;
varying vec3 vColor;

void main() {
  float localP = smoothstep(0.0, 1.0, clamp((uAppear - aRand * 0.25) / 0.75, 0.0, 1.0));
  vec3 pos = mix(aScatter, position, localP) * uBeatScale;
  pos.xy = pos.xy * uGlobalScale + vec2(0.0, uGlobalOffsetY);
  pos.z = pos.z * uGlobalScale + 0.26 * uGlobalScale;

  float dAlpha = 1.0;
  if (uDissolve > 0.001) {
    float d = smoothstep(aRand * 0.22, 0.92, uDissolve);
    float ang = aRand * 6.2831853;
    pos += vec3(cos(ang) * 0.35, 0.20 + aRand * 0.40, sin(ang) * 0.25) * d * d;
    dAlpha = 1.0 - smoothstep(0.0, 0.95, d);
  }

  vColor = mix(vec3(1.0, 0.88, 0.93), vec3(1.0, 0.97, 0.99), uBeatGlow * 0.7 + aStrength * 0.3);
  vAlpha = localP * dAlpha * (0.86 + 0.14 * uBeatGlow);

  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  float pSize = (1.15 + aStrength * 0.45) * (1.0 + uBeatGlow * 0.20) * uPixelRatio * (3.6 / max(-mvPosition.z, 0.9));
  gl_PointSize = clamp(pSize, 1.2, 4.0);
}
`;

const waveVertexShader = /* glsl */ `
uniform float uWaveProgress;
uniform float uGlobalScale;
uniform float uGlobalOffsetY;
uniform float uPixelRatio;

attribute float aRand;
varying float vAlpha;

void main() {
  if (uWaveProgress <= 0.001 || uWaveProgress >= 0.999) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 0.0;
    vAlpha = 0.0;
    return;
  }
  float expand = 1.0 + uWaveProgress * 0.46;
  vec3 pos = position * expand;
  pos.xy = pos.xy * uGlobalScale + vec2(0.0, uGlobalOffsetY);
  pos.z *= uGlobalScale;

  vAlpha = sin(uWaveProgress * 3.1415926) * (1.0 - uWaveProgress) * 0.58 * (0.65 + 0.35 * aRand);
  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  gl_PointSize = clamp((1.0 + aRand * 0.9) * uPixelRatio * (3.4 / max(-mvPosition.z, 0.9)), 1.0, 3.6);
}
`;

export function createStoryStage(host, config, isMobile = false, reducedMotion = false, uiRefs = {}) {
  const firstName = config?.firstName || 'Aarav';
  const secondName = config?.secondName || 'Meera';
  const firstInitial = (config?.firstInitial || firstName[0] || 'A').toUpperCase();
  const secondInitial = (config?.secondInitial || secondName[0] || 'M').toUpperCase();
  const monogramText = `${firstInitial} & ${secondInitial}`;
  const [cr, cg, cb] = hexToRgbNorm(config?.particleColor || '#f498b0');

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.setClearColor(0x000000, 1);
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(host.clientWidth || window.innerWidth, host.clientHeight || window.innerHeight);
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  host.innerHTML = '';
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, (host.clientWidth || 1280) / Math.max(1, host.clientHeight || 720), 0.1, 30);
  camera.position.set(0, 0, isMobile ? 4.3 : 3.95);

  const MAIN_COUNT = isMobile ? 9000 : 14000;
  const HALF = Math.floor(MAIN_COUNT / 2);
  const INIT_COUNT = isMobile ? 2000 : 3200;
  const WAVE_COUNT = isMobile ? 1400 : 2400;

  // 1) Precompute exact readable names on left & right halves
  const nameSpread = isMobile ? 0.92 : 1.15;
  const nameMaxW = isMobile ? 1.32 : 1.65;
  const nameMaxH = isMobile ? 0.44 : 0.56;
  const leftGlyph = sampleGlyphPoints(firstName, HALF, nameMaxW, nameMaxH, -nameSpread, 0.02, 101);
  const rightGlyph = sampleGlyphPoints(secondName, MAIN_COUNT - HALF, nameMaxW, nameMaxH, nameSpread, 0.02, 202);

  // 2) Precompute seamless 3D sculptural heart across ALL particles (zero center seam!)
  const heartRadius = isMobile ? 1.02 : 1.16;
  const heartData = sampleSeamless3DHeart(MAIN_COUNT, heartRadius, 8808);

  const namePosArr = new Float32Array(MAIN_COUNT * 3);
  const entryPosArr = new Float32Array(MAIN_COUNT * 3);
  const sideArr = new Float32Array(MAIN_COUNT);
  const phaseArr = new Float32Array(MAIN_COUNT);
  const randArr = new Float32Array(MAIN_COUNT);
  const sizeArr = new Float32Array(MAIN_COUNT);

  const rand = mulberry32(4242);
  for (let i = 0; i < MAIN_COUNT; i++) {
    const isLeft = i < HALF;
    sideArr[i] = isLeft ? 0 : 1;
    phaseArr[i] = rand();
    randArr[i] = rand();
    sizeArr[i] = heartData.contour[i] > 0.5 ? (1.05 + rand() * 0.45) : (0.85 + rand() * 0.55);

    if (isLeft) {
      namePosArr[i * 3] = leftGlyph.positions[i * 3];
      namePosArr[i * 3 + 1] = leftGlyph.positions[i * 3 + 1];
      namePosArr[i * 3 + 2] = leftGlyph.positions[i * 3 + 2];
      entryPosArr[i * 3] = -2.85 - rand() * 1.4;
    } else {
      const k = i - HALF;
      namePosArr[i * 3] = rightGlyph.positions[k * 3];
      namePosArr[i * 3 + 1] = rightGlyph.positions[k * 3 + 1];
      namePosArr[i * 3 + 2] = rightGlyph.positions[k * 3 + 2];
      entryPosArr[i * 3] = 2.85 + rand() * 1.4;
    }
    entryPosArr[i * 3 + 1] = (rand() - 0.5) * 1.9;
    entryPosArr[i * 3 + 2] = (rand() - 0.5) * 0.9;
  }

  const mainGeo = new THREE.BufferGeometry();
  mainGeo.setAttribute('position', new THREE.BufferAttribute(heartData.positions, 3));
  mainGeo.setAttribute('aNamePos', new THREE.BufferAttribute(namePosArr, 3));
  mainGeo.setAttribute('aHeartPos', new THREE.BufferAttribute(heartData.positions, 3));
  mainGeo.setAttribute('aEntryPos', new THREE.BufferAttribute(entryPosArr, 3));
  mainGeo.setAttribute('aSide', new THREE.BufferAttribute(sideArr, 1));
  mainGeo.setAttribute('aStreamPhase', new THREE.BufferAttribute(phaseArr, 1));
  mainGeo.setAttribute('aDepthShade', new THREE.BufferAttribute(heartData.shade, 1));
  mainGeo.setAttribute('aContour', new THREE.BufferAttribute(heartData.contour, 1));
  mainGeo.setAttribute('aRand', new THREE.BufferAttribute(randArr, 1));
  mainGeo.setAttribute('aSize', new THREE.BufferAttribute(sizeArr, 1));

  const mainMat = new THREE.ShaderMaterial({
    vertexShader: mainParticleVertexShader,
    fragmentShader: mainParticleFragmentShader,
    uniforms: {
      uTime: { value: 0 },
      uNameEnter: { value: 0 },
      uStreamMix: { value: 0 },
      uHeartMix: { value: 0 },
      uBeatScale: { value: 1 },
      uBeatGlow: { value: 0 },
      uGlobalScale: { value: 1 },
      uGlobalOffsetY: { value: 0 },
      uDissolve: { value: 0 },
      uAlpha: { value: 1 },
      uPixelRatio: { value: pixelRatio },
    },
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthTest: false,
    depthWrite: false,
  });

  const mainPoints = new THREE.Points(mainGeo, mainMat);
  mainPoints.frustumCulled = false;
  scene.add(mainPoints);

  // 3) Monogram Initials ("A & M") sized to ~46–50% of heart width, framed comfortably inside lobes
  const initWidth = heartRadius * 0.96; // heart full span ≈ 2 * heartRadius => ~48% width!
  const initHeight = heartRadius * 0.44;
  const initGlyph = sampleGlyphPoints(monogramText, INIT_COUNT, initWidth, initHeight, 0, heartRadius * 0.06, 303);
  const initScatter = new Float32Array(INIT_COUNT * 3);
  const initRand = new Float32Array(INIT_COUNT);
  for (let i = 0; i < INIT_COUNT; i++) {
    const ang = rand() * Math.PI * 2;
    const rad = 0.25 + rand() * 0.55;
    initScatter[i * 3] = Math.cos(ang) * rad;
    initScatter[i * 3 + 1] = Math.sin(ang) * rad * 0.65;
    initScatter[i * 3 + 2] = (rand() - 0.5) * 0.35;
    initRand[i] = rand();
  }

  const initGeo = new THREE.BufferGeometry();
  initGeo.setAttribute('position', new THREE.BufferAttribute(initGlyph.positions, 3));
  initGeo.setAttribute('aScatter', new THREE.BufferAttribute(initScatter, 3));
  initGeo.setAttribute('aRand', new THREE.BufferAttribute(initRand, 1));
  initGeo.setAttribute('aStrength', new THREE.BufferAttribute(initGlyph.strength, 1));

  const initMat = new THREE.ShaderMaterial({
    vertexShader: monogramVertexShader,
    fragmentShader: mainParticleFragmentShader,
    uniforms: {
      uTime: { value: 0 },
      uAppear: { value: 0 },
      uBeatScale: { value: 1 },
      uBeatGlow: { value: 0 },
      uGlobalScale: { value: 1 },
      uGlobalOffsetY: { value: 0 },
      uDissolve: { value: 0 },
      uPixelRatio: { value: pixelRatio },
    },
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthTest: false,
    depthWrite: false,
  });

  const initPoints = new THREE.Points(initGeo, initMat);
  initPoints.frustumCulled = false;
  scene.add(initPoints);

  // 4) Soft outward particle pulse wave for Heartbeat 1 & Heartbeat 2
  const waveData = sampleSeamless3DHeart(WAVE_COUNT, heartRadius * 1.02, 9911);
  const waveRand = new Float32Array(WAVE_COUNT);
  for (let i = 0; i < WAVE_COUNT; i++) waveRand[i] = rand();

  const waveGeo = new THREE.BufferGeometry();
  waveGeo.setAttribute('position', new THREE.BufferAttribute(waveData.positions, 3));
  waveGeo.setAttribute('aRand', new THREE.BufferAttribute(waveRand, 1));

  const waveMat = new THREE.ShaderMaterial({
    vertexShader: waveVertexShader,
    fragmentShader: `
      varying float vAlpha;
      void main() {
        if (vAlpha <= 0.005) discard;
        vec2 c = gl_PointCoord - vec2(0.5);
        float d = length(c);
        if (d > 0.5) discard;
        gl_FragColor = vec4(${cr.toFixed(3)}, ${cg.toFixed(3)}, ${cb.toFixed(3)}, smoothstep(0.5, 0.08, d) * vAlpha);
      }
    `,
    uniforms: {
      uWaveProgress: { value: 0 },
      uGlobalScale: { value: 1 },
      uGlobalOffsetY: { value: 0 },
      uPixelRatio: { value: pixelRatio },
    },
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthTest: false,
    depthWrite: false,
  });

  const wavePoints = new THREE.Points(waveGeo, waveMat);
  wavePoints.frustumCulled = false;
  scene.add(wavePoints);

  // 2D text-pixel dissolution masks cached lazily once DOM elements render
  let openingMask = null;
  let closingMask = null;

  function drawDissolveCanvas(canvas, mask, progress, baseAlpha = 1) {
    if (!canvas) return;
    const w = host.clientWidth || window.innerWidth;
    const h = host.clientHeight || window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    if (!mask || progress <= 0.001 || progress >= 0.999) return;

    ctx.fillStyle = config?.particleColor || '#f498b0';
    for (let i = 0; i < mask.length; i++) {
      const p = mask[i];
      const lp = clamp01((progress - p.seed * 0.22) / 0.78);
      if (lp <= 0 || lp >= 1) continue;
      const ease = lp * lp;
      const x = p.x + p.vx * ease;
      const y = p.y + p.vy * ease;
      const alpha = (1 - smoothstep(0.1, 1.0, lp)) * p.a * baseAlpha;
      if (alpha <= 0.01) continue;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(x, y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function resize() {
    const w = Math.max(1, host.clientWidth || window.innerWidth);
    const h = Math.max(1, host.clientHeight || window.innerHeight);
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.position.z = w < 640 ? 4.35 : h < 480 ? 3.55 : 3.95;
    camera.updateProjectionMatrix();
    openingMask = null;
    closingMask = null;
  }

  function updateDomText(t) {
    const {
      openingWords = [],
      openingWrap,
      closingWords = [],
      closingWrap,
      openingCanvas,
      closingCanvas,
    } = uiRefs;

    // Opening message word-by-word reveal (0–3s) then exact glyph pixel dissolution (3–5s)
    if (openingWrap) {
      if (t < TIMELINE.introEnd) {
        openingWrap.style.opacity = '1';
        openingWords.forEach((span, idx) => {
          if (!span) return;
          const start = 0.25 + idx * 0.42;
          const wp = smoothstep(start, start + 0.55, t);
          span.style.opacity = String(wp);
          span.style.transform = `translateY(${(1 - wp) * 10}px)`;
        });
        drawDissolveCanvas(openingCanvas, null, 0);
      } else if (t < TIMELINE.introDissolveEnd) {
        if (!openingMask && openingCanvas) {
          openingMask = sampleDomTextParticles(
            openingWrap.querySelectorAll('[data-glyph-line]'),
            host.getBoundingClientRect(),
            isMobile ? 1600 : 2800,
            7001
          );
        }
        const dp = (t - TIMELINE.introEnd) / (TIMELINE.introDissolveEnd - TIMELINE.introEnd);
        openingWrap.style.opacity = String(Math.max(0, 1 - smoothstep(0, 0.32, dp)));
        drawDissolveCanvas(openingCanvas, openingMask, dp, 0.95);
      } else {
        openingWrap.style.opacity = '0';
        drawDissolveCanvas(openingCanvas, null, 0);
      }
    }

    // Closing message word-by-word reveal (32–38s) -> hold (38–43s) -> glyph dissolution (43–46s)
    if (closingWrap) {
      if (t < TIMELINE.closingLayoutEnd) {
        closingWrap.style.opacity = '0';
        closingWords.forEach((span) => {
          if (span) span.style.opacity = '0';
        });
        drawDissolveCanvas(closingCanvas, null, 0);
      } else if (t < TIMELINE.finalHoldEnd) {
        closingWrap.style.opacity = '1';
        const msgProgress = t - TIMELINE.closingLayoutEnd;
        const stepSec = Math.min(0.42, 4.8 / Math.max(1, closingWords.length));
        closingWords.forEach((span, idx) => {
          if (!span) return;
          const wStart = idx * stepSec;
          const wp = smoothstep(wStart, wStart + 0.55, msgProgress);
          span.style.opacity = String(wp);
          span.style.transform = `translateY(${(1 - wp) * 8}px)`;
        });
        drawDissolveCanvas(closingCanvas, null, 0);
      } else if (t < TIMELINE.dissolveEnd) {
        if (!closingMask && closingCanvas) {
          closingMask = sampleDomTextParticles(
            closingWrap.querySelectorAll('[data-glyph-line]'),
            host.getBoundingClientRect(),
            isMobile ? 1900 : 3400,
            8002
          );
        }
        const dp = (t - TIMELINE.finalHoldEnd) / (TIMELINE.dissolveEnd - TIMELINE.finalHoldEnd);
        closingWrap.style.opacity = String(Math.max(0, 1 - smoothstep(0, 0.34, dp)));
        drawDissolveCanvas(closingCanvas, closingMask, dp, 0.92);
      } else {
        closingWrap.style.opacity = '0';
        drawDissolveCanvas(closingCanvas, null, 0);
      }
    }
  }

  function render(rawT) {
    const t = reducedMotion ? TIMELINE.finalHoldEnd - 1.0 : rawT;
    const phase = getPhaseName(t);

    const nameEnter = smoothstep(TIMELINE.introDissolveEnd - 0.15, TIMELINE.nameFormEnd, t);
    const streamMix = easeInOutCubic((t - TIMELINE.nameHoldEnd) / (TIMELINE.streamFormEnd - TIMELINE.nameHoldEnd));
    const heartMix = easeInOutCubic((t - (TIMELINE.streamFormEnd - 1.2)) / (TIMELINE.heartFormEnd - (TIMELINE.streamFormEnd - 1.2)));
    const initialsAppear = smoothstep(TIMELINE.initialsStart, TIMELINE.initialsEnd, t);

    // Heartbeat 1 (27.0–28.4s) & Heartbeat 2 (28.5–30.0s): ~6.5% gentle expansion + glow + outward wave
    const p1 = heartbeatPulse(t, TIMELINE.beat1Start, TIMELINE.beat1End);
    const p2 = heartbeatPulse(t, TIMELINE.beat2Start, TIMELINE.beat2End);
    const beatPulse = Math.max(p1, p2);
    const beatScale = 1.0 + beatPulse * 0.068;

    let waveProgress = 0;
    if (t >= TIMELINE.beat1Start && t <= TIMELINE.beat1End) {
      waveProgress = (t - TIMELINE.beat1Start) / (TIMELINE.beat1End - TIMELINE.beat1Start);
    } else if (t >= TIMELINE.beat2Start && t <= TIMELINE.beat2End) {
      waveProgress = (t - TIMELINE.beat2Start) / (TIMELINE.beat2End - TIMELINE.beat2Start);
    }

    // Closing layout (30–32s): scale heart down ~18% (more on short mobile landscape) & lift cleanly
    const closeEase = easeOutCubic((t - TIMELINE.beat2End) / (TIMELINE.closingLayoutEnd - TIMELINE.beat2End));
    const h = host.clientHeight || window.innerHeight;
    const isShort = h < 500;
    const targetScale = isShort ? 0.64 : 0.82;
    const targetLift = isShort ? 0.56 : 0.38;
    const globalScale = 1.0 - (1.0 - targetScale) * closeEase;
    const globalOffsetY = targetLift * closeEase;

    const dissolve = smoothstep(TIMELINE.finalHoldEnd, TIMELINE.dissolveEnd, t);

    // Update GPU uniforms directly (zero allocations, zero React re-renders)
    mainMat.uniforms.uTime.value = t;
    mainMat.uniforms.uNameEnter.value = nameEnter;
    mainMat.uniforms.uStreamMix.value = streamMix;
    mainMat.uniforms.uHeartMix.value = heartMix;
    mainMat.uniforms.uBeatScale.value = beatScale;
    mainMat.uniforms.uBeatGlow.value = beatPulse;
    mainMat.uniforms.uGlobalScale.value = globalScale;
    mainMat.uniforms.uGlobalOffsetY.value = globalOffsetY;
    mainMat.uniforms.uDissolve.value = dissolve;
    mainMat.uniforms.uAlpha.value = t < TIMELINE.introDissolveEnd - 0.5 ? 0 : 1;

    initMat.uniforms.uTime.value = t;
    initMat.uniforms.uAppear.value = initialsAppear;
    initMat.uniforms.uBeatScale.value = beatScale;
    initMat.uniforms.uBeatGlow.value = beatPulse;
    initMat.uniforms.uGlobalScale.value = globalScale;
    initMat.uniforms.uGlobalOffsetY.value = globalOffsetY;
    initMat.uniforms.uDissolve.value = dissolve;

    waveMat.uniforms.uWaveProgress.value = waveProgress;
    waveMat.uniforms.uGlobalScale.value = globalScale;
    waveMat.uniforms.uGlobalOffsetY.value = globalOffsetY;

    // Gentle living 3D tilt once heart forms
    const swayAmt = heartMix * (1 - dissolve) * 0.085;
    scene.rotation.y = Math.sin(t * 0.45) * swayAmt;
    scene.rotation.x = Math.cos(t * 0.32) * swayAmt * 0.25;

    renderer.render(scene, camera);
    updateDomText(t);

    return phase;
  }

  function dispose() {
    mainGeo.dispose();
    mainMat.dispose();
    initGeo.dispose();
    initMat.dispose();
    waveGeo.dispose();
    waveMat.dispose();
    renderer.dispose();
    if (renderer.domElement.parentNode === host) {
      host.removeChild(renderer.domElement);
    }
  }

  resize();
  return { render, resize, dispose };
}
