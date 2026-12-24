import { BufferAttribute } from 'three'

// Pure top-to-bottom particle-by-particle cascade (no bulk piece chunks)
export const sequenceEnd = 22

export function prepareMotion(geometry) {
  const pos = geometry.attributes.position
  const flight = new Float32Array(pos.count * 4)
  let seed = 143
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647

  for (let i = 0; i < pos.count; i++) {
    const k = i * 4
    const y = pos.getY(i)
    const ny = Math.max(0, Math.min(1, (y - 30) / 1230))

    // Each individual particle travels in smoothly from an organic cosmic offset above/around its target
    const r1 = random()
    const r2 = random()
    const r3 = random()
    const ang = r1 * Math.PI * 2
    const dist = 36 + r2 * 64

    flight[k] = Math.cos(ang) * dist
    flight[k + 1] = -38 - Math.sin(ang) * (dist * 0.45) // arrive gently downward from slightly above
    // Continuous top-to-bottom particle timing (y=0 top -> y=1300 bottom) + micro organic stagger
    flight[k + 2] = 0.25 + ny * 14.5 + (r3 - 0.5) * 0.85
    flight[k + 3] = 2.45 + r1 * 0.55
  }

  geometry.setAttribute('flight', new BufferAttribute(flight, 4))
}

export const assemblyShader = `
  attribute vec4 flight;
  attribute vec3 tint;
  varying vec3 color;
  uniform vec4 view;
  uniform float scale;
  uniform float elapsed;
  void main(){
    float age = elapsed - flight.z;
    if (age <= 0.) {
      gl_Position = vec4(2.,2.,2.,1.);
      gl_PointSize = 0.;
      return;
    }
    vec2 target = position.xy;
    color = tint * 1.85;
    if (age < flight.w) {
      float t = age / flight.w;
      float ease = smoothstep(0.,1.,t);
      float travel = 1. - ease;
      float gather = 1. - smoothstep(0.,.75,age);
      vec2 seed = fract(position.xy * vec2(13.327, 29.471) + position.yx * .864) - .5;
      vec2 bend = vec2(-flight.y * 0.18, flight.x * 0.08) * sin(3.14159*t);
      target += flight.xy * travel + bend + seed * (22.*gather);
      color *= smoothstep(0.,.38,age) * mix(.38,1.,ease);
    }
    float push = smoothstep(18.0,19.6,elapsed) * (1.-smoothstep(20.0,21.5,elapsed));
    target += (target-vec2(600.,340.)) * (.15*push);
    vec2 uv=(target-view.xy)/view.zw;
    gl_Position=vec4(uv.x*2.-1.,1.-uv.y*2.,-position.z*.1,1.);
    gl_PointSize=max(2.6, 7.6*scale*(1.+.15*push));
  }
`
