import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { MEMORIES_CONFIG, UNIVERSE_CONFIG } from '../config/memoriesConfig';

// Normalized scroll timeline segments within Section 7 (progress in [0, 1])
const SEG = {
  fadeInEnd: 0.06,
  openingInEnd: 0.11,
  openingHoldEnd: 0.17,
  openingDissolveEnd: 0.22,
  memoriesStart: 0.22,
  memoriesEnd: 0.78, // 5 memories => 0.112 each
  constellationStart: 0.78,
  constellationLinesEnd: 0.91,
  closingTextIn: 0.87,
  closingTextFull: 0.94,
};

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Computes the heart constellation positions (32 stars total,
 * with indices mapped cleanly so the 5 memory stars sit as anchor nodes).
 */
function buildHeartPositions(count = 32, scale = 0.095, centerY = 0.18) {
  const pts = [];
  for (let i = 0; i < count; i++) {
    const t = (i / count) * Math.PI * 2;
    const x = 16 * Math.pow(Math.sin(t), 3) * scale;
    const y = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * scale + centerY;
    const z = Math.sin(t * 2.0) * 0.12 - 16.0;
    pts.push(new THREE.Vector3(x, y, z));
  }
  return pts;
}

export function UniverseOfMemories({
  scrollContainerRef,
  memories = MEMORIES_CONFIG,
  isMobile = false,
  isPortrait = false,
}) {
  const sectionRef = useRef(null);
  const canvasHostRef = useRef(null);
  const openingWrapRef = useRef(null);
  const openingTextRef = useRef(null);
  const openingCanvasRef = useRef(null);
  const closingTextRef = useRef(null);
  const memoryRefs = useRef([]);
  const progressRef = useRef(0);
  const openingParticlesRef = useRef(null);
  const openingMaskSizeRef = useRef({ w: 0, h: 0 });

  // Preload memory photos without blocking initial load
  useEffect(() => {
    const imgs = memories.map((m) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = m.photo;
      return img;
    });
    return () => {
      imgs.length = 0;
    };
  }, [memories]);

  useEffect(() => {
    const host = canvasHostRef.current;
    const section = sectionRef.current;
    const scroller = scrollContainerRef?.current;
    if (!host || !section || !scroller) return;

    const width = Math.max(1, host.clientWidth || window.innerWidth);
    const height = Math.max(1, host.clientHeight || window.innerHeight);

    // Three.js scene, camera, renderer
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#000000');

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 60);
    camera.position.set(0, 0, 2.2);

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
    // 1. Multi-layer Fine Blush-Pink & Soft-White Universe Starfield
    // -------------------------------------------------------------
    const BG_STAR_COUNT = isMobile ? 650 : 1100;
    const bgPos = new Float32Array(BG_STAR_COUNT * 3);
    const bgCol = new Float32Array(BG_STAR_COUNT * 3);
    const bgSize = new Float32Array(BG_STAR_COUNT);
    const bgPhase = new Float32Array(BG_STAR_COUNT);

    for (let i = 0; i < BG_STAR_COUNT; i++) {
      // Three depth strata spanning z from +1 to -26
      const layer = i % 3;
      const spreadX = layer === 0 ? 11 : layer === 1 ? 16 : 24;
      const spreadY = layer === 0 ? 7.5 : layer === 1 ? 11 : 16;
      bgPos[i * 3 + 0] = (Math.random() - 0.5) * spreadX;
      bgPos[i * 3 + 1] = (Math.random() - 0.5) * spreadY;
      bgPos[i * 3 + 2] = 0.8 - Math.random() * 26.0;

      const isBlush = Math.random() < 0.62;
      if (isBlush) {
        bgCol[i * 3 + 0] = 0.96;
        bgCol[i * 3 + 1] = 0.62 + Math.random() * 0.22;
        bgCol[i * 3 + 2] = 0.74 + Math.random() * 0.16;
      } else {
        const w = 0.88 + Math.random() * 0.12;
        bgCol[i * 3 + 0] = w;
        bgCol[i * 3 + 1] = w * 0.95;
        bgCol[i * 3 + 2] = w * 0.98;
      }

      bgSize[i] = layer === 0 ? 1.6 + Math.random() * 1.4 : layer === 1 ? 1.1 + Math.random() * 1.1 : 0.7 + Math.random() * 0.8;
      bgPhase[i] = Math.random() * Math.PI * 2;
    }

    const bgGeo = new THREE.BufferGeometry();
    bgGeo.setAttribute('position', new THREE.BufferAttribute(bgPos, 3));
    bgGeo.setAttribute('aColor', new THREE.BufferAttribute(bgCol, 3));
    bgGeo.setAttribute('aSize', new THREE.BufferAttribute(bgSize, 1));
    bgGeo.setAttribute('aPhase', new THREE.BufferAttribute(bgPhase, 1));

    const bgMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uPixelRatio;
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aPhase;
        varying vec3 vColor;
        varying float vTwinkle;
        void main() {
          vColor = aColor;
          vTwinkle = 0.58 + 0.42 * sin(uTime * 1.35 + aPhase);
          vec3 p = position;
          p.y += sin(uTime * 0.18 + aPhase) * 0.04;
          p.x += cos(uTime * 0.14 + aPhase * 1.3) * 0.03;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(aSize * uPixelRatio * (5.2 / max(0.8, -mv.z)), 1.0, 4.2);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uOpacity;
        varying vec3 vColor;
        varying float vTwinkle;
        void main() {
          vec2 c = gl_PointCoord - vec2(0.5);
          float d = length(c);
          if (d > 0.5) discard;
          float a = smoothstep(0.5, 0.06, d) * vTwinkle * uOpacity;
          gl_FragColor = vec4(vColor, a);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const bgPoints = new THREE.Points(bgGeo, bgMat);
    scene.add(bgPoints);

    // -------------------------------------------------------------
    // 2. Five Brighter Memory Stars (journey waypoints -> heart anchors)
    // -------------------------------------------------------------
    const HEART_COUNT = 32;
    const heartPts = buildHeartPositions(HEART_COUNT, isMobile ? (isPortrait ? 0.072 : 0.088) : 0.095, 0.22);
    const anchorIndices = [2, 8, 16, 24, 30];

    const memStartPositions = memories.map((m) => new THREE.Vector3(...m.starPosition));
    const memCurrentPos = new Float32Array(memories.length * 3);
    const memSizes = new Float32Array(memories.length);
    for (let i = 0; i < memories.length; i++) {
      memCurrentPos[i * 3 + 0] = memStartPositions[i].x;
      memCurrentPos[i * 3 + 1] = memStartPositions[i].y;
      memCurrentPos[i * 3 + 2] = memStartPositions[i].z;
      memSizes[i] = 5.5;
    }

    const memGeo = new THREE.BufferGeometry();
    const memPosAttr = new THREE.BufferAttribute(memCurrentPos, 3);
    memGeo.setAttribute('position', memPosAttr);
    memGeo.setAttribute('aSize', new THREE.BufferAttribute(memSizes, 1));

    const memMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uPixelRatio;
        attribute float aSize;
        varying float vPulse;
        void main() {
          vPulse = 0.85 + 0.15 * sin(uTime * 2.2 + float(gl_VertexID) * 1.4);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(aSize * vPulse * uPixelRatio * (6.2 / max(0.8, -mv.z)), 2.0, 12.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uOpacity;
        varying float vPulse;
        void main() {
          vec2 c = gl_PointCoord - vec2(0.5);
          float d = length(c);
          if (d > 0.5) discard;
          float core = smoothstep(0.5, 0.04, d);
          float halo = exp(-d * d * 12.0) * 0.55;
          vec3 col = mix(vec3(0.96, 0.62, 0.74), vec3(1.0, 0.94, 0.97), core);
          gl_FragColor = vec4(col, (core * 0.75 + halo) * vPulse * uOpacity);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const memPoints = new THREE.Points(memGeo, memMat);
    scene.add(memPoints);

    // -------------------------------------------------------------
    // 3. Heart Constellation Stars & Fine Blush-Pink Connecting Lines
    // -------------------------------------------------------------
    const hStarPos = new Float32Array(HEART_COUNT * 3);
    const hLinePos = new Float32Array(HEART_COUNT * 2 * 3);
    for (let i = 0; i < HEART_COUNT; i++) {
      const p1 = heartPts[i];
      const p2 = heartPts[(i + 1) % HEART_COUNT];
      hStarPos[i * 3 + 0] = p1.x;
      hStarPos[i * 3 + 1] = p1.y;
      hStarPos[i * 3 + 2] = p1.z;

      hLinePos[i * 6 + 0] = p1.x;
      hLinePos[i * 6 + 1] = p1.y;
      hLinePos[i * 6 + 2] = p1.z;
      hLinePos[i * 6 + 3] = p2.x;
      hLinePos[i * 6 + 4] = p2.y;
      hLinePos[i * 6 + 5] = p2.z;
    }

    const hStarGeo = new THREE.BufferGeometry();
    hStarGeo.setAttribute('position', new THREE.BufferAttribute(hStarPos, 3));
    const hStarMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uProgress: { value: 0 },
        uOpacity: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uProgress;
        uniform float uPixelRatio;
        varying float vAlpha;
        void main() {
          float idxN = float(gl_VertexID) / ${HEART_COUNT}.0;
          float lit = smoothstep(idxN - 0.08, idxN + 0.04, uProgress);
          vAlpha = lit * (0.85 + 0.15 * sin(uTime * 2.4 + float(gl_VertexID)));
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(3.6 * uPixelRatio * (6.0 / max(1.0, -mv.z)), 1.5, 7.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uOpacity;
        varying float vAlpha;
        void main() {
          vec2 c = gl_PointCoord - vec2(0.5);
          float d = length(c);
          if (d > 0.5) discard;
          float core = smoothstep(0.5, 0.06, d);
          gl_FragColor = vec4(vec3(0.98, 0.80, 0.88), core * vAlpha * uOpacity);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const hStarPoints = new THREE.Points(hStarGeo, hStarMat);
    scene.add(hStarPoints);

    const hLineGeo = new THREE.BufferGeometry();
    hLineGeo.setAttribute('position', new THREE.BufferAttribute(hLinePos, 3));
    const hLineMat = new THREE.LineBasicMaterial({
      color: new THREE.Color('#f498b0'),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const hLines = new THREE.LineSegments(hLineGeo, hLineMat);
    scene.add(hLines);

    // -------------------------------------------------------------
    // 4. Actual Rendered-Letter Particle Mask for Opening Text
    // -------------------------------------------------------------
    const buildOpeningTextParticles = () => {
      const cvs = openingCanvasRef.current;
      const txtEl = openingTextRef.current;
      if (!cvs || !txtEl) return;

      const vw = Math.max(1, window.innerWidth);
      const vh = Math.max(1, window.innerHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cvs.width = vw * dpr;
      cvs.height = vh * dpr;
      const ctx = cvs.getContext('2d');
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const off = document.createElement('canvas');
      off.width = vw;
      off.height = vh;
      const octx = off.getContext('2d');
      if (!octx) return;

      const lineEls = txtEl.querySelectorAll('[data-opening-line]');
      octx.fillStyle = '#f498b0';
      octx.textAlign = 'center';
      octx.textBaseline = 'middle';

      lineEls.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;
        const cs = window.getComputedStyle(el);
        octx.font = `${cs.fontStyle || 'italic'} ${cs.fontWeight || '400'} ${cs.fontSize || '36px'} ${cs.fontFamily || '"Cormorant Garamond", Georgia, serif'}`;
        if ('letterSpacing' in octx && cs.letterSpacing && cs.letterSpacing !== 'normal') {
          octx.letterSpacing = cs.letterSpacing;
        }
        octx.fillText(el.textContent || '', rect.left + rect.width / 2, rect.top + rect.height / 2);
      });

      const img = octx.getImageData(0, 0, vw, vh).data;
      const pts = [];
      const step = isMobile ? 3 : 2;
      for (let y = 0; y < vh; y += step) {
        for (let x = 0; x < vw; x += step) {
          const a = img[(y * vw + x) * 4 + 3];
          if (a > 95) {
            const ang = Math.random() * Math.PI * 2;
            const dist = 24 + Math.random() * 68;
            pts.push({
              x,
              y,
              dx: Math.cos(ang) * dist,
              dy: Math.sin(ang) * dist - (18 + Math.random() * 44),
              r: 0.65 + Math.random() * 0.85,
              baseA: (a / 255) * 0.92,
              delay: Math.random() * 0.25,
            });
          }
        }
      }
      openingParticlesRef.current = pts;
      openingMaskSizeRef.current = { w: vw, h: vh };
    };

    // Wait briefly for font layout before sampling mask
    const maskTimer = setTimeout(buildOpeningTextParticles, 250);

    // -------------------------------------------------------------
    // 5. Scroll Progress Calculation (100% Deterministic & Reversible)
    // -------------------------------------------------------------
    const computeProgress = () => {
      const sRect = section.getBoundingClientRect();
      const totalScrollable = Math.max(1, section.offsetHeight - scroller.clientHeight);
      const scrolledIn = -sRect.top;
      const p = clamp01(scrolledIn / totalScrollable);
      progressRef.current = p;
      window.__UNIVERSE_PROGRESS__ = p;
    };

    const onScroll = () => computeProgress();
    const onResize = () => {
      const w = Math.max(1, host.clientWidth || window.innerWidth);
      const h = Math.max(1, host.clientHeight || window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      buildOpeningTextParticles();
      computeProgress();
    };

    scroller.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    computeProgress();

    // -------------------------------------------------------------
    // 6. Main Render Loop (zero React re-renders!)
    // -------------------------------------------------------------
    let rafId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    const tick = () => {
      if (disposed) return;
      const t = clock.getElapsedTime();
      const p = progressRef.current;

      // Fade universe in smoothly from pure darkness after the rose section exits
      const universeOp = smoothstep(0.0, SEG.fadeInEnd, p);
      bgMat.uniforms.uTime.value = t;
      bgMat.uniforms.uOpacity.value = universeOp;
      memMat.uniforms.uTime.value = t;
      memMat.uniforms.uOpacity.value = universeOp;

      // Opening text visibility & deterministic particle dissolution
      const openIn = smoothstep(SEG.fadeInEnd * 0.6, SEG.openingInEnd, p);
      const dissolveT = smoothstep(SEG.openingHoldEnd, SEG.openingDissolveEnd, p);
      if (openingTextRef.current) {
        openingTextRef.current.style.opacity = String(openIn * (1 - smoothstep(0.0, 0.35, dissolveT)));
      }

      const oCvs = openingCanvasRef.current;
      if (oCvs && openingParticlesRef.current) {
        const octx = oCvs.getContext('2d');
        const { w: vw, h: vh } = openingMaskSizeRef.current;
        if (octx && vw > 0 && vh > 0) {
          octx.clearRect(0, 0, vw, vh);
          if (dissolveT > 0.005 && dissolveT < 0.995) {
            const pts = openingParticlesRef.current;
            for (let i = 0; i < pts.length; i++) {
              const pt = pts[i];
              const localT = clamp01((dissolveT - pt.delay) / (1 - pt.delay));
              const alpha = pt.baseA * (1 - localT * localT);
              if (alpha <= 0.01) continue;
              const px = pt.x + pt.dx * localT;
              const py = pt.y + pt.dy * localT;
              octx.fillStyle = `rgba(244, 152, 176, ${alpha.toFixed(3)})`;
              octx.beginPath();
              octx.arc(px, py, pt.r, 0, Math.PI * 2);
              octx.fill();
            }
          }
        }
      }

      // Camera journey across the 5 memories -> smooth pullback for Heart Constellation
      const memCount = memories.length;
      const memSpan = (SEG.memoriesEnd - SEG.memoriesStart) / memCount;

      let camX = 0;
      let camY = 0;
      let camZ = 2.2;
      let lookX = 0;
      let lookY = 0;
      let lookZ = -4.0;

      if (p < SEG.memoriesStart) {
        const drift = smoothstep(0, SEG.memoriesStart, p);
        camZ = 2.2 - drift * 1.4;
        lookZ = -4.0 - drift * 2.0;
      } else if (p < SEG.constellationStart) {
        const localM = clamp01((p - SEG.memoriesStart) / (SEG.memoriesEnd - SEG.memoriesStart));
        const fIdx = localM * (memCount - 1);
        const i0 = Math.min(memCount - 1, Math.floor(fIdx));
        const i1 = Math.min(memCount - 1, i0 + 1);
        const blend = smoothstep(0.15, 0.85, fIdx - i0);
        const a = memStartPositions[i0];
        const b = memStartPositions[i1];
        lookX = a.x + (b.x - a.x) * blend;
        lookY = a.y + (b.y - a.y) * blend;
        lookZ = a.z + (b.z - a.z) * blend;
        camX = lookX * 0.45;
        camY = lookY * 0.45;
        camZ = lookZ + 3.4;
      } else {
        // Pull back smoothly to frame the full heart constellation
        const pull = smoothstep(SEG.constellationStart, SEG.constellationLinesEnd, p);
        const last = memStartPositions[memCount - 1];
        camX = last.x * 0.45 * (1 - pull);
        camY = (last.y * 0.45) * (1 - pull) + 0.15 * pull;
        camZ = (last.z + 3.4) * (1 - pull) + (-10.6) * pull;
        lookX = last.x * (1 - pull);
        lookY = last.y * (1 - pull) + 0.18 * pull;
        lookZ = last.z * (1 - pull) + (-16.0) * pull;
      }

      camera.position.set(camX, camY, camZ);
      camera.lookAt(lookX, lookY, lookZ);

      // Move the 5 memory stars smoothly into heart anchor positions during finale
      const gather = smoothstep(SEG.constellationStart, SEG.constellationLinesEnd, p);
      for (let i = 0; i < memories.length; i++) {
        const s = memStartPositions[i];
        const h = heartPts[anchorIndices[i % anchorIndices.length]];
        memCurrentPos[i * 3 + 0] = s.x + (h.x - s.x) * gather;
        memCurrentPos[i * 3 + 1] = s.y + (h.y - s.y) * gather;
        memCurrentPos[i * 3 + 2] = s.z + (h.z - s.z) * gather;
      }
      memPosAttr.needsUpdate = true;

      // Update each memory overlay (strictly one primary memory visible at a time)
      for (let i = 0; i < memCount; i++) {
        const el = memoryRefs.current[i];
        if (!el) continue;
        const mStart = SEG.memoriesStart + i * memSpan;
        const mEnd = mStart + memSpan;
        const fadeIn = smoothstep(mStart + memSpan * 0.08, mStart + memSpan * 0.30, p);
        const fadeOut = 1 - smoothstep(mEnd - memSpan * 0.28, mEnd - memSpan * 0.04, p);
        const vis = fadeIn * fadeOut;
        const scale = 0.86 + 0.14 * fadeIn + 0.04 * (1 - fadeOut);
        const ty = (1 - fadeIn) * 26 - (1 - fadeOut) * 18;
        el.style.opacity = vis.toFixed(3);
        el.style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
        el.style.visibility = vis > 0.01 ? 'visible' : 'hidden';
      }

      // Heart Constellation stars & lines
      const constProgress = smoothstep(SEG.constellationStart + 0.02, SEG.constellationLinesEnd, p);
      hStarMat.uniforms.uTime.value = t;
      hStarMat.uniforms.uProgress.value = constProgress;
      hStarMat.uniforms.uOpacity.value = universeOp * (constProgress > 0.005 ? 1 : 0);
      hLineMat.opacity = 0.58 * constProgress;
      hLines.geometry.setDrawRange(0, Math.floor(constProgress * HEART_COUNT * 2));

      // Closing line: "Every little moment led me to you."
      if (closingTextRef.current) {
        const closeOp = smoothstep(SEG.closingTextIn, SEG.closingTextFull, p);
        closingTextRef.current.style.opacity = closeOp.toFixed(3);
        closingTextRef.current.style.transform = `translate3d(0, ${((1 - closeOp) * 14).toFixed(1)}px, 0)`;
      }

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

      bgGeo.dispose(); bgMat.dispose();
      memGeo.dispose(); memMat.dispose();
      hStarGeo.dispose(); hStarMat.dispose();
      hLineGeo.dispose(); hLineMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
      delete window.__UNIVERSE_PROGRESS__;
    };
  }, [scrollContainerRef, memories, isMobile, isPortrait]);

  return (
    <section
      ref={sectionRef}
      data-section="universe-of-memories"
      className="relative w-full bg-[#000000] select-none"
      style={{ height: '720vh' }}
    >
      {/* Sticky full-viewport stage pinned strictly for Section 7's scroll span */}
      <div className="sticky top-0 left-0 w-full h-screen bg-[#000000] overflow-hidden">
        {/* 1. Three.js 3D Universe & Heart Constellation */}
        <div ref={canvasHostRef} className="absolute inset-0 w-full h-full pointer-events-none z-10" />

        {/* 2. Opening Text Particle Dissolution Canvas */}
        <canvas
          ref={openingCanvasRef}
          className="absolute inset-0 w-full h-full pointer-events-none z-30"
        />

        {/* 3. Opening Text */}
        <div
          ref={openingWrapRef}
          className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center pointer-events-none z-20"
        >
          <div
            ref={openingTextRef}
            style={{
              opacity: 0,
              color: '#f498b0',
              fontFamily: "'Cormorant Garamond', Georgia, serif",
              fontStyle: 'italic',
              letterSpacing: '0.04em',
              textShadow: '0 0 28px rgba(244, 152, 176, 0.35)',
            }}
          >
            {UNIVERSE_CONFIG.openingLines.map((line, i) => (
              <p
                key={i}
                data-opening-line={i}
                className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl leading-relaxed font-normal m-0"
              >
                {line}
              </p>
            ))}
          </div>
        </div>

        {/* 4. Five Floating Memory Moments (one visible at a time) */}
        <div className="absolute inset-0 pointer-events-none z-20">
          {memories.map((memory, idx) => (
            <div
              key={memory.id}
              ref={(el) => (memoryRefs.current[idx] = el)}
              className="absolute inset-0 flex flex-col md:flex-row items-center justify-center gap-6 md:gap-12 px-6 sm:px-10 md:px-16"
              style={{
                opacity: 0,
                visibility: 'hidden',
                willChange: 'transform, opacity',
              }}
            >
              {/* Floating photograph */}
              <div
                className="relative w-52 sm:w-64 md:w-72 lg:w-80 aspect-[4/5] shrink-0 overflow-hidden"
                style={{
                  boxShadow: '0 24px 64px rgba(0, 0, 0, 0.92), 0 0 36px rgba(244, 152, 176, 0.14)',
                }}
              >
                <img
                  src={memory.photo}
                  alt={memory.title}
                  className="w-full h-full object-cover block"
                />
              </div>

              {/* Minimal floating typography */}
              <div
                className="max-w-sm text-center md:text-left"
                style={{
                  fontFamily: "'Cormorant Garamond', Georgia, serif",
                  color: '#f498b0',
                }}
              >
                <p className="text-xs sm:text-sm uppercase tracking-[0.22em] text-[#f498b0]/65 mb-2">
                  {memory.date}
                  {memory.location ? ` · ${memory.location}` : ''}
                </p>
                <h3
                  className="text-2xl sm:text-3xl md:text-4xl italic font-normal leading-snug mb-3"
                  style={{ textShadow: '0 0 24px rgba(244, 152, 176, 0.30)' }}
                >
                  {memory.title}
                </h3>
                <p className="text-base sm:text-lg leading-relaxed text-[#f8d7e1]/80 font-normal">
                  {memory.message}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* 5. Closing Message under Heart Constellation */}
        <div className="absolute inset-x-0 bottom-12 sm:bottom-16 md:bottom-20 flex justify-center px-6 text-center pointer-events-none z-20">
          <p
            ref={closingTextRef}
            className="text-2xl sm:text-3xl md:text-4xl italic font-normal"
            style={{
              opacity: 0,
              color: '#f498b0',
              fontFamily: "'Cormorant Garamond', Georgia, serif",
              letterSpacing: '0.04em',
              textShadow: '0 0 28px rgba(244, 152, 176, 0.42)',
            }}
          >
            {UNIVERSE_CONFIG.closingLine}
          </p>
        </div>
      </div>
    </section>
  );
}
