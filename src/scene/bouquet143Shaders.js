export const bouquet143VertexShader = /* glsl */ `
uniform float uTime;
uniform float uFormation;       // 0.0 -> 1.0 overall formation progress (roses, stems, leaves, ribbon)
uniform float uPhraseTime;      // 0.0 -> 1.0 separate sequential reveal of the 6 highlighted white phrases
uniform float uHighlightId;     // 0.0..5.0 active highlighted phrase, -1.0 when none
uniform float uDissolve;        // 0.0 (intact) -> 1.0 (dispersing into Section 10)
uniform float uAlpha;
uniform float uPixelRatio;

attribute vec3 aPositionStart;
attribute vec3 aPositionMid;
attribute vec3 aPositionTarget;
attribute vec3 aColor;
attribute float aOrderStart;
attribute float aOrderDur;
attribute float aSize;
attribute float aRandom;
attribute float aRole;          // 0=structure, 1=heroGlyph(Layer C), 2=surfaceGlyph(Layer B), 3=stem/leaf, 4=ribbon, 5=sparkle
attribute float aHighlightGroup;// -1 or 0..5

varying vec3 vColor;
varying float vAlpha;

void main() {
  float localP = clamp((uFormation - aOrderStart) / max(aOrderDur, 0.02), 0.0, 1.0);

  // Separate sequential timing for the 6 highlighted white phrases (aRole == 1):
  // Order: 0 (I love you) -> 2 (Te amo) -> 1 (Je t'aime) -> 3 (Ti amo) -> 4 (사랑해) -> 5 (Ich liebe dich)
  if (aRole > 0.5 && aRole < 1.5) {
    float seqIdx = 0.0;
    if (abs(aHighlightGroup - 2.0) < 0.25) seqIdx = 1.0;
    else if (abs(aHighlightGroup - 1.0) < 0.25) seqIdx = 2.0;
    else if (abs(aHighlightGroup - 3.0) < 0.25) seqIdx = 3.0;
    else if (abs(aHighlightGroup - 4.0) < 0.25) seqIdx = 4.0;
    else if (abs(aHighlightGroup - 5.0) < 0.25) seqIdx = 5.0;

    float pStart = seqIdx * 0.145;
    float pDur = 0.24;
    localP = clamp((uPhraseTime - pStart) / pDur, 0.0, 1.0);
  }

  if (localP <= 0.001 || uDissolve >= 0.995) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 0.0;
    vAlpha = 0.0;
    vColor = aColor;
    return;
  }

  vec3 pos;
  float visibilityAlpha = 1.0;

  if (aRole > 0.5 && aRole < 1.5) {
    // Highlighted white phrases: gather in front -> hold -> travel gracefully onto their petal
    if (localP < 0.36) {
      float t1 = smoothstep(0.0, 0.36, localP);
      pos = mix(aPositionStart, aPositionMid, t1);
      visibilityAlpha = smoothstep(0.0, 0.16, localP);
    } else if (localP < 0.56) {
      pos = aPositionMid;
    } else {
      float t2 = smoothstep(0.56, 1.0, localP);
      float arc = sin(t2 * 3.1415926) * (0.14 + aRandom * 0.06);
      pos = mix(aPositionMid, aPositionTarget, t2);
      pos.z += arc;
      pos.y += arc * 0.24;
    }
  } else if (aOrderStart < 0.62) {
    // Individual roses: assemble above final position (0..0.64), then gently descend into place (0.64..1.0)
    float assembleP = smoothstep(0.0, 0.64, localP);
    float descendP = smoothstep(0.64, 1.0, localP);
    vec3 elevatedTarget = aPositionTarget + vec3(0.0, 0.36 * (1.0 - descendP), 0.08 * (1.0 - descendP));
    vec3 gatherOrigin = vec3(aPositionTarget.x + (aRandom - 0.5) * 0.22, aPositionTarget.y + 0.58 + (aRandom - 0.5) * 0.16, aPositionTarget.z + 0.24);
    pos = mix(gatherOrigin, elevatedTarget, assembleP);
    visibilityAlpha = smoothstep(0.0, 0.22, localP);
  } else {
    // Stems, leaves & ribbon: controlled directional travel into exact target coordinates
    float easeP = smoothstep(0.0, 1.0, localP);
    vec3 origin = aPositionTarget + vec3((aRandom - 0.5) * 0.16, aRole > 3.5 ? -0.18 : 0.26, 0.18);
    pos = mix(origin, aPositionTarget, easeP);
    visibilityAlpha = smoothstep(0.0, 0.22, localP);
  }

  if (uDissolve > 0.001) {
    float dEase = uDissolve * uDissolve;
    float ang = aRandom * 6.2831853;
    pos += vec3(cos(ang) * 0.45, 0.35 + aRandom * 0.4, sin(ang) * 0.45) * dEase;
    visibilityAlpha *= (1.0 - smoothstep(0.15, 1.0, uDissolve));
  }

  // Subtle living harmonic breathing motion matching LoveStory shaders
  if (localP >= 0.96 && uDissolve < 0.05) {
    pos.y += sin(uTime * 1.3 + aPositionTarget.y * 2.5 + aRandom * 6.283) * 0.0022;
    pos.x += cos(uTime * 1.1 + aPositionTarget.x * 2.3 + aRandom * 4.0) * 0.0014;
  }

  float boost = 0.0;
  if (aHighlightGroup >= -0.1) {
    if (abs(aHighlightGroup) < 0.25) boost = 0.22;
    if (uHighlightId >= -0.1 && abs(aHighlightGroup - uHighlightId) < 0.25) boost = 0.55;
  }

  vColor = mix(aColor, vec3(1.0, 0.94, 0.97), boost * 0.65);

  // Layer C hero words crisp bright (0.96); Layer B curved multilingual petal words integrated blush-pink (0.62); Layer A rich crimson structure (0.92)
  float roleOpacity = 0.92;
  if (aRole < 0.5) roleOpacity = 0.92;
  else if (aRole < 1.5) roleOpacity = 0.96;
  else if (aRole < 2.5) roleOpacity = 0.62;
  else if (aRole < 3.5) roleOpacity = 0.88;
  else if (aRole < 4.5) roleOpacity = 0.90;
  else roleOpacity = 0.45;

  vAlpha = visibilityAlpha * roleOpacity * uAlpha;

  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mvPosition;

  // Match LoveStoryExperience tight crisp point fillrate while keeping velvet crimson rose petals solid & rich
  float twinkle = 0.90 + 0.18 * sin(uTime * 3.0 + aRandom * 6.28318);
  float sizeScale = aSize * (1.0 + boost * 0.22) * twinkle * uPixelRatio * (4.1 / max(-mvPosition.z, 0.8));
  gl_PointSize = clamp(sizeScale, 1.35, 4.6);
}
`;

export const bouquet143FragmentShader = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;

void main() {
  if (vAlpha <= 0.005) discard;

  vec2 coord = gl_PointCoord - vec2(0.5);
  float dist = length(coord);
  if (dist > 0.5) discard;

  // Fast anti-aliased disc matching LoveStoryFragmentShader (no heavy per-pixel exp())
  float core = smoothstep(0.5, 0.08, dist);
  gl_FragColor = vec4(vColor, core * vAlpha);
}
`;
