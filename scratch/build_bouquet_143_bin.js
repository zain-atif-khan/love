import { spawn } from 'child_process';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { LANGUAGES_143 } from '../src/config/languages143.js';

const OUT_BIN_PATH = path.resolve('public/bouquet_143.bin');

const HTML = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,600;1,400;1,600&display=swap" rel="stylesheet">
</head>
<body style="background:#000;color:#fff;">
  <script>
    window.__LANGUAGES_143__ = ${JSON.stringify(LANGUAGES_143)};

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

    function rotateEuler(x, y, z, rx, ry, rz) {
      const cx = Math.cos(rx), sx = Math.sin(rx);
      const y1 = y * cx - z * sy(sx);
      function sy(v) { return v; }
      const z1 = y * sx + z * cx;
      const cY = Math.cos(ry), sY = Math.sin(ry);
      const x2 = x * cY + z1 * sY;
      const z2 = -x * sY + z1 * cY;
      const cZ = Math.cos(rz), sZ = Math.sin(rz);
      return [x2 * cZ - y1 * sZ, x2 * sZ + y1 * cZ, z2];
    }

    // Tight 5-rose floral arrangement (matching reference hierarchy)
    const ROSES = [
      { id: 0, pos: [0.00, 0.50, 0.14], rot: [0.52, 0.00, 0.00], scale: 1.08, order: [0.10, 0.36], hero: { text: 'I love you', hl: 0, introMid: [0.0, 0.10, 0.85] }, subHero: { text: 'Je t’aime', hl: 1, introMid: [-0.22, -0.06, 0.72] } },
      { id: 1, pos: [-0.52, 0.24, 0.02], rot: [0.56, 0.26, 0.22], scale: 0.90, order: [0.32, 0.50], hero: { text: 'Te amo', hl: 2, introMid: [-0.42, 0.20, 0.65] } },
      { id: 2, pos: [0.52, 0.23, 0.00],  rot: [0.54, -0.26, -0.22], scale: 0.90, order: [0.36, 0.54], hero: { text: 'Ti amo', hl: 3, introMid: [0.42, 0.20, 0.65] } },
      { id: 3, pos: [-0.30, -0.02, 0.22],rot: [0.62, 0.12, 0.12], scale: 0.92, order: [0.46, 0.64], hero: { text: '사랑해', hl: 4, introMid: [-0.28, -0.10, 0.68] } },
      { id: 4, pos: [0.30, -0.03, 0.24], rot: [0.60, -0.12, -0.12], scale: 0.94, order: [0.50, 0.68], hero: { text: 'Ich liebe dich', hl: 5, introMid: [0.28, -0.10, 0.68] } },
    ];

    window.generateBouquetBinary = async function () {
      await document.fonts.ready;
      const rand = mulberry32(1432027);
      const pts = [];

      // Crisp particle glyph sampler with LRU cache
      const cvs = document.createElement('canvas');
      const ctx = cvs.getContext('2d', { willReadFrequently: true });
      const glyphCache = new Map();

      const samplePhrase = (text, isHero = false) => {
        const key = (isHero ? 'H:' : 'S:') + text;
        if (glyphCache.has(key)) return glyphCache.get(key);

        const W = isHero ? 380 : 210;
        const H = isHero ? 90 : 48;
        cvs.width = W;
        cvs.height = H;
        ctx.clearRect(0, 0, W, H);
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const basePx = isHero ? 54 : 28;
        ctx.font = \`italic 600 \${basePx}px "Cormorant Garamond", "Noto Sans", "Segoe UI", Georgia, serif\`;
        const m = ctx.measureText(text).width;
        if (m > W * 0.90) {
          const fit = Math.max(12, Math.floor((basePx * W * 0.90) / m));
          ctx.font = \`italic 600 \${fit}px "Cormorant Garamond", "Noto Sans", "Segoe UI", Georgia, serif\`;
        }
        ctx.fillText(text, W / 2, H / 2);

        const gd = ctx.getImageData(0, 0, W, H).data;
        const out = [];
        for (let y = 0; y < H; y += 1) {
          for (let x = 0; x < W; x += 1) {
            const a = gd[(y * W + x) * 4 + 3];
            if (a > 85) {
              out.push({
                gx: (x / W) * 2 - 1,
                gy: ((H - y) / H) * 2 - 1,
                a: a / 255,
              });
            }
          }
        }
        glyphCache.set(key, out);
        return out;
      };

      const allLangs = window.__LANGUAGES_143__;
      let langCursor = 0;
      const nextPhrase = (allowEnglishMix = true) => {
        if (langCursor < allLangs.length) {
          return allLangs[langCursor++];
        }
        const i = langCursor++;
        if (allowEnglishMix && i % 3 === 0) return allLangs[0]; // Keep ~35-45% English visible
        return allLangs[i % allLangs.length];
      };

      // Eval a curved 3D rose petal surface point (u in [-1,1], v in [0,1])
      // Note: -u maps left-to-right across front petals when theta=+PI/2!
      const evalPetal = (u, v, petal) => {
        const a = petal.theta - u * petal.widthSpan * (0.45 + 0.55 * Math.pow(v, 0.7));
        const arch = 1.0 - 0.16 * u * u;
        const vArch = v * arch;
        const r = petal.rBase + (petal.rTop - petal.rBase) * Math.pow(v, 0.78) + Math.sin(v * Math.PI) * petal.cup;
        const curl = Math.pow(Math.max(0, v - 0.65) / 0.35, 2.0) * petal.curlOut * arch;
        const rTot = r + curl;
        const lx = Math.cos(a) * rTot;
        const lz = Math.sin(a) * rTot;
        const ly = -0.10 + vArch * petal.height - curl * 0.18;
        return { lx, ly, lz, angle: a };
      };

      const toWorld = (rose, lx, ly, lz) => {
        const [rx, ry, rz] = rotateEuler(
          lx * rose.scale,
          ly * rose.scale,
          lz * rose.scale,
          rose.rot[0],
          rose.rot[1],
          rose.rot[2]
        );
        return [rose.pos[0] + rx, rose.pos[1] + ry, rose.pos[2] + rz];
      };

      // Helper to lay a curved phrase row onto a 3D petal strip
      const emitPetalTextRow = ({
        rose, petal, text, uCenter = 0, uHalfSpan = 0.86, vCenter, vHalfSpan,
        rCol, gCol, bCol, o0, oDur, size, role, hl = -1, introMid, keepRate = 0.35,
      }) => {
        const gPts = samplePhrase(text, hl >= 0);
        for (let i = 0; i < gPts.length; i++) {
          if (rand() > keepRate) continue;
          const gp = gPts[i];
          const u = Math.max(-0.98, Math.min(0.98, uCenter + gp.gx * uHalfSpan));
          const v = Math.max(0.12, Math.min(0.98, vCenter + gp.gy * vHalfSpan));
          const surf = evalPetal(u, v, petal);
          // Tiny normal push so front text stays ahead of petal recess behind it
          const nx = Math.cos(surf.angle) * (hl >= 0 ? 0.012 : 0.004);
          const nz = Math.sin(surf.angle) * (hl >= 0 ? 0.012 : 0.004);
          const [tx, ty, tz] = toWorld(rose, surf.lx + nx, surf.ly, surf.lz + nz);

          const midScale = hl === 0 ? 0.54 : hl > 0 ? 0.28 : 0.14;
          const mx = introMid[0] + gp.gx * midScale + (rand() - 0.5) * 0.004;
          const my = introMid[1] + gp.gy * (midScale * 0.26) + (rand() - 0.5) * 0.004;
          const mz = introMid[2];

          pts.push({
            sx: mx + (rand() - 0.5) * 0.85,
            sy: my + (rand() - 0.5) * 0.75,
            sz: mz + (rand() - 0.5) * 0.45,
            mx, my, mz,
            tx, ty, tz,
            r: rCol, g: gCol, b: bCol,
            o0, oDur,
            size,
            role,
            hl,
          });
        }
      };

      // =========================================================================
      // 1. FIVE ROSES CONSTRUCTED 100% OUT OF STACKED CURVED TEXT PETAL STRIPS
      // =========================================================================
      ROSES.forEach((rose) => {
        const [oStart, oEnd] = rose.order;
        const petals = [];

        // Build 28 golden-angle botanical petals from tightly curled inner center -> wide outer petals
        const totalPetals = 28;
        for (let p = 0; p < totalPetals; p++) {
          const pn = p / (totalPetals - 1);
          const theta = p * 2.3999632;
          // Skip strictly back-facing outer edges that would muddle front view
          if (pn > 0.45 && Math.sin(theta) < -0.58) continue;

          petals.push({
            pn,
            theta,
            widthSpan: 0.78 + pn * 0.56,
            rBase: 0.015 + pn * 0.095,
            rTop: 0.065 + pn * 0.185,
            height: 0.17 + pn * 0.10,
            cup: 0.025 + pn * 0.055,
            curlOut: pn > 0.35 ? 0.012 + pn * 0.036 : -0.010,
            isHeroBowl: false,
          });
        }

        // Front-facing cupped Hero Petal for primary phrase on each rose
        const heroPetal = {
          pn: 0.78,
          theta: Math.PI * 0.50,
          widthSpan: 1.05,
          rBase: 0.10,
          rTop: 0.215,
          height: 0.275,
          cup: 0.072,
          curlOut: 0.028,
          isHeroBowl: true,
        };
        petals.push(heroPetal);

        // Second hero petal on center rose for "Je t’aime"
        let subHeroPetal = null;
        if (rose.subHero) {
          subHeroPetal = {
            pn: 0.90,
            theta: Math.PI * 0.42,
            widthSpan: 0.92,
            rBase: 0.125,
            rTop: 0.235,
            height: 0.26,
            cup: 0.068,
            curlOut: 0.032,
            isSubHeroBowl: true,
          };
          petals.push(subHeroPetal);
        }

        petals.forEach((petal) => {
          const isFront = Math.sin(petal.theta) > -0.1;
          // Each petal consists of 3 to 4 stacked horizontal curved text bands (lower crimson -> mid ruby -> upper pink rim!)
          const rows = petal.pn < 0.30
            ? [
                { vC: 0.52, vH: 0.16, col: [0.68, 0.05, 0.14], keep: 0.34 },
                { vC: 0.80, vH: 0.14, col: [0.96, 0.28, 0.44], keep: 0.40 },
              ]
            : [
                { vC: 0.30, vH: 0.11, col: [0.40, 0.02, 0.06], keep: 0.25 },
                { vC: 0.52, vH: 0.11, col: [0.76, 0.06, 0.16], keep: 0.32 },
                { vC: 0.72, vH: 0.11, col: [0.95, 0.20, 0.36], keep: 0.38 },
                { vC: 0.89, vH: 0.09, col: [1.00, 0.56, 0.72], keep: 0.48 },
              ];

          rows.forEach((row, rIdx) => {
            // If this is a Hero petal row 1 or 2, reserve it for the Hero phrase!
            if (petal.isHeroBowl && rIdx === 1) {
              emitPetalTextRow({
                rose,
                petal,
                text: rose.hero.text,
                uCenter: 0,
                uHalfSpan: rose.hero.hl === 0 ? 0.90 : 0.84,
                vCenter: 0.56,
                vHalfSpan: 0.16,
                rCol: 1.0,
                gCol: 0.88,
                bCol: 0.93,
                o0: rose.hero.hl === 0 ? 0.00 : oStart + 0.06,
                oDur: rose.hero.hl === 0 ? 0.20 : 0.14,
                size: rose.hero.hl === 0 ? 1.55 : 1.42,
                role: 1,
                hl: rose.hero.hl,
                introMid: rose.hero.introMid,
                keepRate: rose.hero.hl === 0 ? 0.42 : 0.46,
              });
              return;
            }
            if (petal.isSubHeroBowl && rIdx === 1) {
              emitPetalTextRow({
                rose,
                petal,
                text: rose.subHero.text,
                uCenter: 0,
                uHalfSpan: 0.82,
                vCenter: 0.46,
                vHalfSpan: 0.15,
                rCol: 1.0,
                gCol: 0.88,
                bCol: 0.93,
                o0: 0.22,
                oDur: 0.14,
                size: 1.38,
                role: 1,
                hl: rose.subHero.hl,
                introMid: rose.subHero.introMid,
                keepRate: 0.44,
              });
              return;
            }

            // Place 1 or 2 curved multilingual phrases side-by-side along this petal row
            const tiles = petal.pn > 0.45 ? [-0.46, 0.46] : [0.0];
            tiles.forEach((uC) => {
              const phrase = nextPhrase(true);
              const depthShade = isFront ? 1.0 : 0.62;
              emitPetalTextRow({
                rose,
                petal,
                text: phrase.text,
                uCenter: uC,
                uHalfSpan: tiles.length === 2 ? 0.44 : 0.82,
                vCenter: row.vC,
                vHalfSpan: row.vH,
                rCol: row.col[0] * depthShade,
                gCol: row.col[1] * depthShade,
                bCol: row.col[2] * depthShade,
                o0: oStart + petal.pn * (oEnd - oStart) * 0.82 + rIdx * 0.015,
                oDur: 0.12,
                size: 1.18 + (rIdx / rows.length) * 0.22,
                role: 2,
                hl: -1,
                introMid: [
                  rose.pos[0] * 0.6 + (rand() - 0.5) * 0.5,
                  rose.pos[1] * 0.7 + (rand() - 0.5) * 0.35,
                  0.60,
                ],
                keepRate: row.keep * (isFront ? 1.0 : 0.72),
              });
            });
          });
        });
      });

      // =========================================================================
      // 2. CONVERGING STEMS BUILT FROM VERTICAL GREEN TEXT STRIPS
      // =========================================================================
      const stemRoutes = [
        { top: [-0.50, 0.12, -0.02], bot: [-0.07, -0.78, 0.05] },
        { top: [-0.28, -0.14, 0.18], bot: [-0.03, -0.80, 0.08] },
        { top: [0.00, 0.36, 0.10],  bot: [0.00, -0.82, 0.07] },
        { top: [0.28, -0.15, 0.19], bot: [0.03, -0.80, 0.08] },
        { top: [0.50, 0.11, -0.03], bot: [0.07, -0.78, 0.05] },
      ];

      stemRoutes.forEach((sr, sIdx) => {
        const dx = sr.bot[0] - sr.top[0];
        const dy = sr.bot[1] - sr.top[1];
        const dz = sr.bot[2] - sr.top[2];
        const ang = Math.atan2(dy, dx);
        const cosA = Math.cos(ang), sinA = Math.sin(ang);

        // Stack 4 vertical word segments end-to-end along each stem
        for (let seg = 0; seg < 4; seg++) {
          const lang = nextPhrase(false);
          const gPts = samplePhrase(lang.text, false);
          const fCenter = (seg + 0.5) / 4;
          const cx = sr.top[0] + dx * fCenter;
          const cy = sr.top[1] + dy * fCenter;
          const cz = sr.top[2] + dz * fCenter;

          for (let i = 0; i < gPts.length; i++) {
            if (rand() > 0.34) continue;
            const gp = gPts[i];
            const along = gp.gx * 0.115;
            const across = gp.gy * 0.024;
            const tx = cx + along * cosA - across * sinA;
            const ty = cy + along * sinA + across * cosA;
            const tz = cz + (1 - Math.abs(gp.gy)) * 0.014;
            const lit = gp.gy > 0 ? 1.15 : 0.72;

            pts.push({
              sx: tx + (rand() - 0.5) * 0.4,
              sy: -1.05 - rand() * 0.25,
              sz: tz + 0.25,
              mx: tx, my: ty, mz: tz + 0.12,
              tx, ty, tz,
              r: 0.18 * lit, g: Math.min(0.95, 0.62 * lit), b: 0.16 * lit,
              o0: 0.64 + fCenter * 0.12 + sIdx * 0.01,
              oDur: 0.12,
              size: 1.18,
              role: 2,
              hl: -1,
            });
          }
        }
      });

      // =========================================================================
      // 3. POINTED ROSE LEAVES CONSTRUCTED FROM CURVED GREEN TEXT STRIPS
      // =========================================================================
      const leaves = [
        { base: [-0.40, -0.02, 0.10], dir: [-0.44, 0.02, 0.08], scale: 0.44 },
        { base: [0.40, -0.02, 0.10],  dir: [0.44, 0.02, 0.08],  scale: 0.44 },
        { base: [-0.44, -0.18, 0.16], dir: [-0.48, -0.08, 0.12],scale: 0.46 },
        { base: [0.44, -0.18, 0.16],  dir: [0.48, -0.08, 0.12], scale: 0.46 },
        { base: [-0.26, -0.32, 0.16], dir: [-0.38, -0.14, 0.16],scale: 0.42 },
        { base: [0.26, -0.32, 0.16],  dir: [0.38, -0.14, 0.16], scale: 0.42 },
        { base: [-0.18, -0.44, 0.14], dir: [-0.32, -0.14, 0.18],scale: 0.36 },
        { base: [0.18, -0.44, 0.14],  dir: [0.32, -0.14, 0.18], scale: 0.36 },
      ];

      leaves.forEach((lf, lIdx) => {
        const len = lf.scale * 0.92;
        const dLen = Math.hypot(lf.dir[0], lf.dir[1], lf.dir[2]) || 1;
        const dx = lf.dir[0] / dLen, dy = lf.dir[1] / dLen, dz = lf.dir[2] / dLen;
        const px = -dy, py = dx * 0.88;

        // 4 curved text strips fanning out inside each leaf blade
        [-0.55, -0.18, 0.18, 0.55].forEach((uLane, laneIdx) => {
          const lang = nextPhrase(false);
          const gPts = samplePhrase(lang.text, false);
          for (let i = 0; i < gPts.length; i++) {
            if (rand() > 0.32) continue;
            const gp = gPts[i];
            const v = Math.max(0.06, Math.min(0.96, 0.50 + gp.gx * 0.42));
            const widthProfile = Math.sin(v * Math.PI) * Math.pow(1 - v * 0.35, 0.65) * 0.38 * lf.scale;
            const u = uLane + gp.gy * 0.22;
            const droop = -v * v * 0.08;

            const tx = lf.base[0] + dx * v * len + px * u * widthProfile;
            const ty = lf.base[1] + dy * v * len + py * u * widthProfile + droop;
            const tz = lf.base[2] + dz * v * len + (1 - Math.abs(u)) * 0.02;
            const isRim = Math.abs(uLane) > 0.4;

            pts.push({
              sx: tx + (rand() - 0.5) * 0.45,
              sy: ty - 0.35,
              sz: tz + 0.25,
              mx: tx, my: ty, mz: tz + 0.12,
              tx, ty, tz,
              r: isRim ? 0.38 : 0.18,
              g: isRim ? 0.78 : 0.48,
              b: isRim ? 0.28 : 0.14,
              o0: 0.70 + (lIdx / leaves.length) * 0.10 + laneIdx * 0.01,
              oDur: 0.12,
              size: 1.15,
              role: 2,
              hl: -1,
            });
          }
        });
      });

      // =========================================================================
      // 4. DELICATE BLUSH-PINK WRAPPING RIBBON BUILT FROM TEXT PHRASE STRANDS
      // =========================================================================
      for (let seg = 0; seg < 10; seg++) {
        const lang = nextPhrase(true);
        const gPts = samplePhrase(lang.text, false);
        const fBase = seg / 10;
        const fSpan = 0.095;

        for (let i = 0; i < gPts.length; i++) {
          if (rand() > 0.42) continue;
          const gp = gPts[i];
          const f = fBase + (gp.gx * 0.5 + 0.5) * fSpan;
          const ang = -0.8 + f * Math.PI * 4.8;
          const radius = 0.11 + 0.20 * Math.sin(f * Math.PI) * (1.0 - f * 0.35);
          const tx = Math.sin(ang) * radius;
          const ty = -0.26 - f * 0.50 + Math.cos(ang * 0.5) * 0.05 + gp.gy * 0.016;
          const tz = 0.08 + Math.cos(ang) * radius * 0.78;

          pts.push({
            sx: tx + (rand() - 0.5) * 0.5,
            sy: ty - 0.25,
            sz: tz + 0.35,
            mx: tx, my: ty, mz: tz + 0.15,
            tx, ty, tz,
            r: 1.0, g: 0.68 + gp.a * 0.18, b: 0.80 + gp.a * 0.12,
            o0: 0.80 + f * 0.12,
            oDur: 0.11,
            size: 1.18,
            role: 4,
            hl: -1,
          });
        }
      }

      // Pack binary buffer
      const count = pts.length;
      const buf = new ArrayBuffer(4 + count * 17 * 4);
      new Uint32Array(buf, 0, 1)[0] = count;
      const f = new Float32Array(buf, 4);
      for (let i = 0; i < count; i++) {
        const p = pts[i];
        const base = i * 17;
        f[base] = p.sx; f[base + 1] = p.sy; f[base + 2] = p.sz;
        f[base + 3] = p.mx; f[base + 4] = p.my; f[base + 5] = p.mz;
        f[base + 6] = p.tx; f[base + 7] = p.ty; f[base + 8] = p.tz;
        f[base + 9] = p.r; f[base + 10] = p.g; f[base + 11] = p.b;
        f[base + 12] = p.o0; f[base + 13] = p.oDur;
        f[base + 14] = p.size; f[base + 15] = p.role; f[base + 16] = p.hl;
      }

      const resp = await fetch('/save_bin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/octet-stream' },
        body: buf,
      });
      return {
        count,
        uniqueLangsUsed: Math.min(langCursor, allLangs.length),
        totalGlyphPhrasesPlaced: langCursor + 6,
        nonTextFillerParticles: 0,
        bytes: buf.byteLength,
        savedOk: resp.ok,
      };
    };
  </script>
</body>
</html>`;

const server = http.createServer((req, res) => {
  if (req.url === '/save_bin' && req.method === 'POST') {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const full = Buffer.concat(chunks);
      fs.writeFileSync(OUT_BIN_PATH, full);
      res.writeHead(200);
      res.end('ok');
    });
    return;
  }
  res.writeHead(200, { 'Content-Type': 'text/html' });
  res.end(HTML);
});

await new Promise((r) => server.listen(0, '127.0.0.1', r));
const baseUrl = `http://127.0.0.1:${server.address().port}/`;

const chromePath = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
].find((p) => fs.existsSync(p));

const cdpPort = 9394;
const profileDir = path.resolve('scratch/chrome-profile-bin-gen');
fs.mkdirSync(profileDir, { recursive: true });

const chrome = spawn(
  chromePath,
  ['--headless=new', `--remote-debugging-port=${cdpPort}`, `--user-data-dir=${profileDir}`, baseUrl],
  { stdio: 'ignore' }
);

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

let ws;
try {
  let wsUrl;
  for (let i = 0; i < 40; i++) {
    await sleep(250);
    try {
      const list = await fetch(`http://127.0.0.1:${cdpPort}/json`).then((r) => r.json());
      const page = list.find((t) => t.type === 'page');
      if (page?.webSocketDebuggerUrl) {
        wsUrl = page.webSocketDebuggerUrl;
        break;
      }
    } catch {}
  }

  ws = new WebSocket(wsUrl);
  await new Promise((r) => (ws.onopen = r));

  let idSeq = 1;
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = idSeq++;
      const onMsg = (ev) => {
        const msg = JSON.parse(ev.data);
        if (msg.id === id) {
          ws.removeEventListener('message', onMsg);
          if (msg.error) reject(new Error(msg.error.message));
          else resolve(msg.result);
        }
      };
      ws.addEventListener('message', onMsg);
      ws.send(JSON.stringify({ id, method, params }));
    });

  await send('Runtime.enable');
  await sleep(1200);

  const res = await send('Runtime.evaluate', {
    expression: 'window.generateBouquetBinary()',
    awaitPromise: true,
    returnByValue: true,
  });
  console.log('Generated 100% Text-Built bouquet_143.bin:', res.result?.value);
} finally {
  if (ws) ws.close();
  chrome.kill('SIGKILL');
  server.close();
}
