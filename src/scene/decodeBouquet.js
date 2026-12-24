import { BufferAttribute, BufferGeometry } from 'three'

// Eight bytes per point. Coordinates are in 1/32 reference pixels.
export function decode(buffer) {
  if (!buffer.byteLength || buffer.byteLength % 8) throw new Error('Invalid bouquet point data')
  const view = new DataView(buffer)
  const length = buffer.byteLength / 8
  const positions = new Float32Array(length * 3)
  const colors = new Uint8Array(length * 3)
  for (let i=0; i<length; i++) {
    positions[i*3] = view.getUint16(i*8, true) / 32
    positions[i*3+1] = view.getUint16(i*8+2, true) / 32
    positions[i*3+2] = view.getUint8(i*8+4)
    for (let k=0; k<3; k++) colors[i*3+k] = view.getUint8(i*8+5+k)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(positions, 3))
  geometry.setAttribute('tint', new BufferAttribute(colors, 3, true))
  return geometry
}
