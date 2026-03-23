// ============================================================
// VolumetricFog.jsx
//
// Particle-heavy volumetric fog that glows shifting greens +
// violets. Two layers:
//   1. Slow large billboards — the "curtain" fog
//   2. Fast tiny sparkles  — "crystal dust" suspended in air
// Uses InstancedMesh for performance.
// ============================================================

import { useRef, useMemo } from 'react'
import { useFrame }        from '@react-three/fiber'
import * as THREE          from 'three'

// ── Fog billboard shader ──────────────────────────────────────
const FOG_VERT = /* glsl */`
attribute float aOffset;
attribute float aSize;
attribute vec3  aColor;
uniform   float uTime;
varying   float vOpacity;
varying   vec3  vColor;

void main(){
  vColor = aColor;
  // Drift upward + sideways
  vec3 pos = position;
  pos.y   += sin(uTime * 0.22 + aOffset) * 0.55;
  pos.x   += cos(uTime * 0.18 + aOffset * 1.3) * 0.35;
  float fade = sin(uTime * 0.35 + aOffset * 2.1) * 0.5 + 0.5;
  vOpacity = fade * 0.18;

  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_Position  = projectionMatrix * mv;
  gl_PointSize = aSize * (280.0 / -mv.z);
}
`

const FOG_FRAG = /* glsl */`
varying float vOpacity;
varying vec3  vColor;
void main(){
  vec2  uv   = gl_PointCoord - 0.5;
  float dist = length(uv);
  float alpha = smoothstep(0.5, 0.0, dist) * vOpacity;
  gl_FragColor = vec4(vColor, alpha);
}
`

// ── Sparkle shader ────────────────────────────────────────────
const SPARK_VERT = /* glsl */`
attribute float aPhase;
uniform   float uTime;
varying   float vBright;
void main(){
  float b = sin(uTime * 3.0 + aPhase) * 0.5 + 0.5;
  vBright = b;
  vec3 pos = position;
  pos.y += sin(uTime * 0.4 + aPhase) * 0.15;
  gl_Position  = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  gl_PointSize = (1.5 + b * 2.5) * (200.0 / -(modelViewMatrix * vec4(pos,1.0)).z);
}
`
const SPARK_FRAG = /* glsl */`
varying float vBright;
void main(){
  vec2  uv   = gl_PointCoord - 0.5;
  float d    = length(uv);
  float a    = smoothstep(0.5, 0.0, d) * vBright * 0.85;
  gl_FragColor = vec4(0.72, 0.92, 1.0, a);
}
`

export function VolumetricFog({ pathLength = 60, count = 280 }) {
  const fogRef   = useRef()
  const sparkRef = useRef()

  // Fog cloud positions + attributes
  const fogData = useMemo(() => {
    const pos     = new Float32Array(count * 3)
    const offsets = new Float32Array(count)
    const sizes   = new Float32Array(count)
    const colors  = new Float32Array(count * 3)

    for (let i = 0; i < count; i++) {
      pos[i*3]   = (Math.random() - 0.5) * 14
      pos[i*3+1] = Math.random() * 5 - 0.5
      pos[i*3+2] = -(Math.random() * pathLength)
      offsets[i] = Math.random() * Math.PI * 2
      sizes[i]   = 30 + Math.random() * 60

      // Alternate green/violet/blue
      const r = Math.random()
      if (r < 0.35) {
        colors[i*3]   = 0.08; colors[i*3+1] = 0.55; colors[i*3+2] = 0.42  // green
      } else if (r < 0.65) {
        colors[i*3]   = 0.45; colors[i*3+1] = 0.12; colors[i*3+2] = 0.72  // violet
      } else {
        colors[i*3]   = 0.08; colors[i*3+1] = 0.28; colors[i*3+2] = 0.78  // blue
      }
    }
    return { pos, offsets, sizes, colors }
  }, [count, pathLength])

  // Sparkle positions
  const SPARK_COUNT = 800
  const sparkData = useMemo(() => {
    const pos   = new Float32Array(SPARK_COUNT * 3)
    const phase = new Float32Array(SPARK_COUNT)
    for (let i = 0; i < SPARK_COUNT; i++) {
      pos[i*3]   = (Math.random() - 0.5) * 12
      pos[i*3+1] = Math.random() * 6 - 1
      pos[i*3+2] = -(Math.random() * pathLength)
      phase[i]   = Math.random() * Math.PI * 2
    }
    return { pos, phase }
  }, [SPARK_COUNT, pathLength])

  const fogMat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader:   FOG_VERT,
    fragmentShader: FOG_FRAG,
    uniforms:    { uTime: { value: 0 } },
    transparent: true,
    depthWrite:  false,
    blending:    THREE.AdditiveBlending,
  }), [])

  const sparkMat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader:   SPARK_VERT,
    fragmentShader: SPARK_FRAG,
    uniforms:    { uTime: { value: 0 } },
    transparent: true,
    depthWrite:  false,
    blending:    THREE.AdditiveBlending,
  }), [])

  const fogGeo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(fogData.pos,     3))
    g.setAttribute('aOffset',  new THREE.BufferAttribute(fogData.offsets, 1))
    g.setAttribute('aSize',    new THREE.BufferAttribute(fogData.sizes,   1))
    g.setAttribute('aColor',   new THREE.BufferAttribute(fogData.colors,  3))
    return g
  }, [fogData])

  const sparkGeo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(sparkData.pos,   3))
    g.setAttribute('aPhase',   new THREE.BufferAttribute(sparkData.phase, 1))
    return g
  }, [sparkData])

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    fogMat.uniforms.uTime.value   = t
    sparkMat.uniforms.uTime.value = t
  })

  return (
    <group>
      <points ref={fogRef}   geometry={fogGeo}   material={fogMat}   />
      <points ref={sparkRef} geometry={sparkGeo} material={sparkMat} />
    </group>
  )
}