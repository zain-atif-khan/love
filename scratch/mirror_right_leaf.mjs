import fs from 'fs';
import path from 'path';

const BIN_PATH = path.resolve('public/love_story.bin');
const raw = fs.readFileSync(BIN_PATH);
const ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
const count = new Uint32Array(ab, 4, 1)[0];

let off = 8;
const posInitial = new Float32Array(ab, off, count * 3); off += count * 12;
const posRest = new Float32Array(ab, off, count * 3); off += count * 12;
const posTouch = new Float32Array(ab, off, count * 3); off += count * 12;
const partTypes = new Float32Array(ab, off, count); off += count * 4;
const revealOrders = new Float32Array(ab, off, count); off += count * 4;
const sizes = new Float32Array(ab, off, count); off += count * 4;
const colorTs = new Float32Array(ab, off, count);

// Find stem axis X at leaf height (y in [1.26, 1.36] in posTouch)
let stemSumX = 0, stemN = 0;
for (let i = 0; i < count; i++) {
  if (Math.abs(partTypes[i] - 1.0) < 0.1) {
    const x = posTouch[i * 3];
    const y = posTouch[i * 3 + 1];
    if (y >= 1.24 && y <= 1.37 && x > -0.18 && x < -0.11) {
      stemSumX += x;
      stemN++;
    }
  }
}
const stemX = stemN > 0 ? stemSumX / stemN : -0.145;

const leftLeaf = [];
const rightLeafIndices = [];
for (let i = 0; i < count; i++) {
  if (Math.abs(partTypes[i] - 1.0) < 0.1) {
    const x = posTouch[i * 3];
    const y = posTouch[i * 3 + 1];
    if (y >= 1.22 && y <= 1.39) {
      if (x < stemX - 0.016) {
        leftLeaf.push(i);
      } else if (x > stemX + 0.016) {
        rightLeafIndices.push(i);
      }
    }
  }
}

console.log({ stemX, leftLeafCount: leftLeaf.length, rightLeafCount: rightLeafIndices.length });

// Mirror left leaf particles onto the right side of the stem
for (let k = 0; k < rightLeafIndices.length; k++) {
  const dst = rightLeafIndices[k];
  const src = leftLeaf[k % leftLeaf.length];

  const dxR = posRest[src * 3] - posTouch[src * 3];
  const dyR = posRest[src * 3 + 1] - posTouch[src * 3 + 1];
  const dzR = posRest[src * 3 + 2] - posTouch[src * 3 + 2];

  const dxI = posInitial[src * 3] - posTouch[src * 3];
  const dyI = posInitial[src * 3 + 1] - posTouch[src * 3 + 1];
  const dzI = posInitial[src * 3 + 2] - posTouch[src * 3 + 2];

  const mirroredX = 2 * stemX - posTouch[src * 3];
  const y = posTouch[src * 3 + 1];
  const z = posTouch[src * 3 + 2];

  posTouch[dst * 3] = mirroredX;
  posTouch[dst * 3 + 1] = y;
  posTouch[dst * 3 + 2] = z;

  posRest[dst * 3] = mirroredX + dxR;
  posRest[dst * 3 + 1] = y + dyR;
  posRest[dst * 3 + 2] = z + dzR;

  posInitial[dst * 3] = mirroredX + dxI;
  posInitial[dst * 3 + 1] = y + dyI;
  posInitial[dst * 3 + 2] = z + dzI;

  revealOrders[dst] = revealOrders[src];
  sizes[dst] = sizes[src];
  colorTs[dst] = colorTs[src];
}

fs.writeFileSync(BIN_PATH, Buffer.from(ab));
console.log('Mirrored left leaf to right side in public/love_story.bin');
