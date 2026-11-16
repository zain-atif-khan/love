import fs from 'fs';
import jpeg from 'jpeg-js';

const imgBuf = fs.readFileSync('C:/Users/SIRI/.gemini/antigravity/brain/a582f0be-f267-4a2a-aa47-d180b23252be/.user_uploaded/media_1794860804158_6f256451.jpg');
const img = jpeg.decode(imgBuf);
const w = img.width;  // 1024
const h = img.height; // 574
const d = img.data;

console.log(`Image: ${w} x ${h}`);

// 1. Floor level: find lowest row with significant stardust brightness
let floorY = 0;
for (let y = h - 1; y >= 450; y--) {
  let count = 0;
  for (let x = 0; x < w; x++) {
    const idx = (y * w + x) * 4;
    const bri = (d[idx] + d[idx+1] + d[idx+2]) / 3;
    if (bri > 25) count++;
  }
  if (count > 20) {
    floorY = y;
    break;
  }
}
console.log(`Floor level: Y = ${floorY}`);

// 2. Woman top of head
let womanHeadY = 0, womanHeadX = 0;
for (let y = 30; y < 150; y++) {
  for (let x = 550; x < 720; x++) {
    const idx = (y * w + x) * 4;
    const bri = (d[idx] + d[idx+1] + d[idx+2]) / 3;
    if (bri > 35) {
      womanHeadY = y;
      womanHeadX = x;
      break;
    }
  }
  if (womanHeadY > 0) break;
}
console.log(`Woman top of head: (${womanHeadX}, ${womanHeadY})`);

// 3. Man top of head
let manHeadY = 0, manHeadX = 0;
for (let y = 150; y < 250; y++) {
  for (let x = 250; x < 350; x++) {
    const idx = (y * w + x) * 4;
    const bri = (d[idx] + d[idx+1] + d[idx+2]) / 3;
    if (bri > 35) {
      manHeadY = y;
      manHeadX = x;
      break;
    }
  }
  if (manHeadY > 0) break;
}
console.log(`Man top of head: (${manHeadX}, ${manHeadY})`);

// 4. Rose Flower center & bounds
let rCount = 0, sumRx = 0, sumRy = 0;
let minRx = 1000, maxRx = 0, minRy = 1000, maxRy = 0;
for (let y = 200; y < 265; y++) {
  for (let x = 430; x < 500; x++) {
    const idx = (y * w + x) * 4;
    const r = d[idx], g = d[idx+1], b = d[idx+2];
    if (r > 60 && r > g * 1.4 && r > b * 1.4) {
      rCount++;
      sumRx += x; sumRy += y;
      if (x < minRx) minRx = x;
      if (x > maxRx) maxRx = x;
      if (y < minRy) minRy = y;
      if (y > maxRy) maxRy = y;
    }
  }
}
console.log(`Rose bloom: center (${(sumRx/rCount).toFixed(1)}, ${(sumRy/rCount).toFixed(1)}), bounds X[${minRx}..${maxRx}], Y[${minRy}..${maxRy}]`);

// 5. Woman index fingertip
let tipX = 1000, tipY = 0;
for (let y = minRy; y <= maxRy + 5; y++) {
  for (let x = maxRx + 1; x <= maxRx + 40; x++) {
    const idx = (y * w + x) * 4;
    const r = d[idx], g = d[idx+1], b = d[idx+2];
    const bri = (r + g + b) / 3;
    if (bri > 40) {
      if (x < tipX) {
        tipX = x;
        tipY = y;
      }
    }
  }
}
console.log(`Woman reaching index fingertip: (${tipX}, ${tipY})`);
console.log(`Gap between outer petal (${maxRx}) and fingertip (${tipX}): ${tipX - maxRx} pixels`);

// 6. Man hand holding stem
let mHandCount = 0, sumMhx = 0, sumMhy = 0;
for (let y = maxRy + 15; y < maxRy + 75; y++) {
  for (let x = 440; x < 495; x++) {
    const idx = (y * w + x) * 4;
    const bri = (d[idx] + d[idx+1] + d[idx+2]) / 3;
    if (bri > 40) {
      mHandCount++;
      sumMhx += x; sumMhy += y;
    }
  }
}
console.log(`Man rose-gripping hand center: (${(sumMhx/mHandCount).toFixed(1)}, ${(sumMhy/mHandCount).toFixed(1)})`);

// 7. Woman gown skirt bounds
let skirtMinX = 1000, skirtMaxX = 0;
for (let y = floorY - 30; y <= floorY; y++) {
  for (let x = 400; x < w; x++) {
    const idx = (y * w + x) * 4;
    const bri = (d[idx] + d[idx+1] + d[idx+2]) / 3;
    if (bri > 25) {
      if (x < skirtMinX) skirtMinX = x;
      if (x > skirtMaxX) skirtMaxX = x;
    }
  }
}
console.log(`Woman gown hem at floor (Y=${floorY}): X in [${skirtMinX}..${skirtMaxX}], width = ${skirtMaxX - skirtMinX} pixels`);

// 8. Man kneeling feet bounds
let manMinX = 1000, manMaxX = 0;
for (let y = floorY - 30; y <= floorY; y++) {
  for (let x = 0; x < 450; x++) {
    const idx = (y * w + x) * 4;
    const bri = (d[idx] + d[idx+1] + d[idx+2]) / 3;
    if (bri > 25) {
      if (x < manMinX) manMinX = x;
      if (x > manMaxX) manMaxX = x;
    }
  }
}
console.log(`Man feet & knee at floor (Y=${floorY}): X in [${manMinX}..${manMaxX}], width = ${manMaxX - manMinX} pixels`);
