import fs from 'fs';
import jpeg from 'jpeg-js';
import { PNG } from 'pngjs';

const jpegData = fs.readFileSync('C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/.user_uploaded/media_1794856355814_a6e7ea1a.jpg');
const raw = jpeg.decode(jpegData, { useTArray: true });
const w = raw.width;
const h = raw.height;
const d = raw.data;

console.log('=== PRECISE MACRO ANALYSIS ===');

// 1. Rose Bloom
// Find all pixels where red is dominant
let minX = 9999, maxX = 0, minY = 9999, maxY = 0;
let totalRosePetalPixels = 0;
for (let y = 0; y < h; y++) {
  for (let x = 0; x < w; x++) {
    const idx = (y * w + x) * 4;
    const r = d[idx], g = d[idx+1], b = d[idx+2];
    if (x >= 450 && x <= 530 && y >= 200 && y <= 270) {
      if (r > 30 && r > g * 1.15 && r > b * 1.15) {
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
        totalRosePetalPixels++;
      }
    }
  }
}
console.log(`Rose Petals: BBox X[${minX}..${maxX}], Y[${minY}..${maxY}], count=${totalRosePetalPixels}`);
console.log(`Rose Center: X=${((minX + maxX)/2).toFixed(1)}, Y=${((minY + maxY)/2).toFixed(1)}`);
console.log(`Rose Width=${maxX - minX + 1}, Height=${maxY - minY + 1}`);

// 2. Stem above hand: y from maxY (260) to man's hand (278)
console.log('\n--- Stem above hand ---');
for (let y = 255; y <= 278; y += 2) {
  let stemRow = [];
  for (let x = 475; x <= 495; x++) {
    const idx = (y * w + x) * 4;
    const r = d[idx], g = d[idx+1], b = d[idx+2];
    const bri = (r + g + b) / 3;
    if (bri > 35) {
      stemRow.push(x);
    }
  }
  if (stemRow.length > 0) {
    console.log(`Stem y=${y}: x in [${Math.min(...stemRow)}..${Math.max(...stemRow)}], center=${(stemRow.reduce((a,b)=>a+b,0)/stemRow.length).toFixed(1)}`);
  }
}

// 3. Left Leaf and Right Leaf:
console.log('\n--- Left & Right Leaves ---');
let leftLeaf = [], rightLeaf = [];
for (let y = 250; y <= 280; y++) {
  for (let x = 445; x <= 515; x++) {
    const idx = (y * w + x) * 4;
    const r = d[idx], g = d[idx+1], b = d[idx+2];
    const bri = (r + g + b) / 3;
    if (bri > 35) {
      if (x < 480) leftLeaf.push({ x, y, bri, r, g, b });
      else if (x > 490) rightLeaf.push({ x, y, bri, r, g, b });
    }
  }
}
console.log(`Left leaf pixels: ${leftLeaf.length}, X[${Math.min(...leftLeaf.map(p=>p.x))}..${Math.max(...leftLeaf.map(p=>p.x))}], Y[${Math.min(...leftLeaf.map(p=>p.y))}..${Math.max(...leftLeaf.map(p=>p.y))}]`);
console.log(`Right leaf pixels: ${rightLeaf.length}, X[${Math.min(...rightLeaf.map(p=>p.x))}..${Math.max(...rightLeaf.map(p=>p.x))}], Y[${Math.min(...rightLeaf.map(p=>p.y))}..${Math.max(...rightLeaf.map(p=>p.y))}]`);

// 4. Man's Hand:
console.log('\n--- Man Hand Grip ---');
let manHand = [];
for (let y = 275; y <= 330; y++) {
  for (let x = 440; x <= 495; x++) {
    const idx = (y * w + x) * 4;
    const r = d[idx], g = d[idx+1], b = d[idx+2];
    const bri = (r + g + b) / 3;
    if (bri > 25) {
      manHand.push({ x, y, bri });
    }
  }
}
console.log(`Man Hand pixels: ${manHand.length}, X[${Math.min(...manHand.map(p=>p.x))}..${Math.max(...manHand.map(p=>p.x))}], Y[${Math.min(...manHand.map(p=>p.y))}..${Math.max(...manHand.map(p=>p.y))}]`);

// 5. Woman's Hand and Forearm:
console.log('\n--- Woman Hand & Forearm ---');
let womanHand = [];
for (let y = 210; y <= 250; y++) {
  for (let x = 500; x <= 590; x++) {
    const idx = (y * w + x) * 4;
    const r = d[idx], g = d[idx+1], b = d[idx+2];
    const bri = (r + g + b) / 3;
    // exclude rose petals
    if (x <= 512 && r > g * 1.25 && r > b * 1.25 && (g < 30 || b < 30)) continue;
    if (bri > 20) {
      womanHand.push({ x, y, bri, r, g, b });
    }
  }
}
console.log(`Woman Hand pixels: ${womanHand.length}, X[${Math.min(...womanHand.map(p=>p.x))}..${Math.max(...womanHand.map(p=>p.x))}], Y[${Math.min(...womanHand.map(p=>p.y))}..${Math.max(...womanHand.map(p=>p.y))}]`);
