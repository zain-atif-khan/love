import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { loadBouquet143Data } from '../data/loadBouquet143';
import { bouquet143VertexShader, bouquet143FragmentShader } from './bouquet143Shaders';

// Subtle, controlled camera focus moments (small gentle push-ins, never aggressive cropping)
const FOCUS_SHOTS_DESKTOP = [
  { pos: [0.00, 0.02, 3.15], look: [0.00, -0.02, 0.00] },   // 0: Full bouquet composition
  { pos: [0.00, 0.32, 2.48], look: [0.00, 0.34, 0.10] },    // 1: Central rose ("I love you" / "Je t’aime")
  { pos: [-0.26, 0.16, 2.52], look: [-0.34, 0.16, 0.04] },  // 2: Side rose ("Te amo")
  { pos: [0.22, -0.02, 2.50], look: [0.24, -0.02, 0.18] },  // 3: Lower-right rose & petal layers ("Ich liebe dich")
  { pos: [0.00, -0.24, 2.58], look: [0.00, -0.32, 0.10] },  // 4: Text-built stems, leaves & ribbon
];

const FOCUS_SHOTS_MOBILE = [
  { pos: [0.00, 0.02, 3.15], look: [0.00, -0.02, 0.00] },
  { pos: [0.00, 0.28, 2.60], look: [0.00, 0.30, 0.08] },
  { pos: [-0.22, 0.14, 2.64], look: [-0.30, 0.14, 0.04] },
  { pos: [0.20, -0.02, 2.62], look: [0.22, -0.02, 0.16] },
  { pos: [0.00, -0.20, 2.68], look: [0.00, -0.28, 0.08] },
];

function BouquetPoints({ animStateRef, isMobile = false, onReady }) {
  const groupRef = useRef();
  const camTargetPos = useRef(new THREE.Vector3(0, 0.02, 3.15));
  const camCurrentLook = useRef(new THREE.Vector3(0, -0.02, 0));
  const camTargetLook = useRef(new THREE.Vector3(0, -0.02, 0));
  const [data, setData] = useState(null);

  useEffect(() => {
    let active = true;
    loadBouquet143Data({ isMobile })
      .then((loaded) => {
        if (!active) return;
        setData(loaded);
        if (onReady) onReady(loaded.count);
      })
      .catch((err) => console.error('Error loading bouquet_143.bin:', err));
    return () => {
      active = false;
    };
  }, [isMobile, onReady]);

  const geometry = useMemo(() => {
    if (!data) return null;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(data.targetPos, 3));
    geo.setAttribute('aPositionStart', new THREE.BufferAttribute(data.startPos, 3));
    geo.setAttribute('aPositionMid', new THREE.BufferAttribute(data.midPos, 3));
    geo.setAttribute('aPositionTarget', new THREE.BufferAttribute(data.targetPos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(data.colors, 3));
    geo.setAttribute('aOrderStart', new THREE.BufferAttribute(data.orderStart, 1));
    geo.setAttribute('aOrderDur', new THREE.BufferAttribute(data.orderDur, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(data.sizes, 1));
    geo.setAttribute('aRandom', new THREE.BufferAttribute(data.randoms, 1));
    geo.setAttribute('aRole', new THREE.BufferAttribute(data.roles, 1));
    geo.setAttribute('aHighlightGroup', new THREE.BufferAttribute(data.highlightGroups, 1));
    geo.computeBoundingSphere();
    return geo;
  }, [data]);

  useEffect(() => {
    return () => {
      if (geometry) geometry.dispose();
    };
  }, [geometry]);

  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      vertexShader: bouquet143VertexShader,
      fragmentShader: bouquet143FragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uFormation: { value: 0 },
        uPhraseTime: { value: 0 },
        uHighlightId: { value: -1 },
        uDissolve: { value: 0 },
        uAlpha: { value: 1.0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      },
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthTest: false,
      depthWrite: false,
    });
  }, []);

  useEffect(() => {
    return () => material.dispose();
  }, [material]);

  // Direct uniform updates at GPU frame rate with zero React re-renders (matching LoveStoryExperience)
  useFrame(({ clock, camera }, delta) => {
    const t = clock.getElapsedTime();
    const s = animStateRef.current;
    material.uniforms.uTime.value = t;
    material.uniforms.uFormation.value = s.formation;
    material.uniforms.uPhraseTime.value = s.phraseTime ?? 0;
    material.uniforms.uHighlightId.value = s.highlightId;
    material.uniforms.uDissolve.value = s.dissolve;

    // Gentle ~16% camera push-in after completion, then smooth return to approved framing
    const zoomAmt = s.zoom ?? 0;
    const targetZ = 3.15 - zoomAmt * 0.52;
    camera.position.z += (targetZ - camera.position.z) * Math.min(1, delta * 2.4);

    if (groupRef.current) {
      const swayAmt = s.formation > 0.85 ? 0.08 : 0.0;
      groupRef.current.rotation.y = Math.sin(t * 0.42) * swayAmt;
      groupRef.current.rotation.x = Math.cos(t * 0.31) * 0.02 * (s.formation > 0.85 ? 1 : 0);
    }
  });

  if (!geometry) return null;

  const sceneScale = isMobile ? 0.92 : 1.06;

  return (
    <group ref={groupRef} position={[0, -0.02, 0]} scale={sceneScale}>
      <points geometry={geometry} material={material} frustumCulled={false} />
    </group>
  );
}

export function Bouquet143Experience({ animStateRef, isMobile = false, onReady }) {
  return (
    <div className="relative w-full h-full bg-[#000000] pointer-events-none select-none overflow-hidden [&_*]:pointer-events-none">
      <Canvas
        camera={{ position: [0, 0.02, 3.15], fov: 40 }}
        dpr={[1, 2]}
        gl={{
          antialias: true,
          alpha: false,
          powerPreference: 'high-performance',
        }}
        className="w-full h-full pointer-events-none"
        style={{ pointerEvents: 'none' }}
        events={() => ({ enabled: false })}
      >
        <color attach="background" args={['#000000']} />
        <BouquetPoints animStateRef={animStateRef} isMobile={isMobile} onReady={onReady} />
      </Canvas>
    </div>
  );
}
