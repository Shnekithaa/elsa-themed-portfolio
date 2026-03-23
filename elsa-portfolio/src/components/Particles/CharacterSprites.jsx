// ============================================================
// CharacterSprites — Olaf & Sven silhouettes
// Fixed: higher opacity, correct z-depth (in front of water),
//        fixed drift logic, bigger scale, additive blending
// ============================================================

import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

function buildOlaf() {
  const lines = []
  const push = (x1, y1, x2, y2) => lines.push(x1, y1, 0, x2, y2, 0)

  // Bottom ball
  for (let i = 0; i < 20; i++) {
    const a0 = (i / 20) * Math.PI * 2, a1 = ((i + 1) / 20) * Math.PI * 2
    push(Math.cos(a0) * 0.22, Math.sin(a0) * 0.22 - 0.24,
         Math.cos(a1) * 0.22, Math.sin(a1) * 0.22 - 0.24)
  }
  // Middle ball
  for (let i = 0; i < 16; i++) {
    const a0 = (i / 16) * Math.PI * 2, a1 = ((i + 1) / 16) * Math.PI * 2
    push(Math.cos(a0) * 0.16, Math.sin(a0) * 0.16 + 0.10,
         Math.cos(a1) * 0.16, Math.sin(a1) * 0.16 + 0.10)
  }
  // Head
  for (let i = 0; i < 16; i++) {
    const a0 = (i / 16) * Math.PI * 2, a1 = ((i + 1) / 16) * Math.PI * 2
    push(Math.cos(a0) * 0.13, Math.sin(a0) * 0.13 + 0.37,
         Math.cos(a1) * 0.13, Math.sin(a1) * 0.13 + 0.37)
  }
  // Carrot nose
  push(0.04, 0.37, 0.16, 0.355)
  push(0.16, 0.355, 0.04, 0.34)
  // Eyes (small dots via short lines)
  push(-0.05, 0.42, -0.03, 0.43)
  push( 0.03, 0.42,  0.05, 0.43)
  // Smile
  push(-0.05, 0.32, -0.02, 0.30)
  push(-0.02, 0.30,  0.02, 0.30)
  push( 0.02, 0.30,  0.05, 0.32)
  // Twig arms
  push(-0.16, 0.12, -0.34, 0.26)
  push(-0.34, 0.26, -0.30, 0.36)
  push(-0.34, 0.26, -0.32, 0.18)
  push(-0.32, 0.18, -0.26, 0.22)
  push( 0.16, 0.12,  0.34, 0.26)
  push( 0.34, 0.26,  0.30, 0.36)
  push( 0.34, 0.26,  0.32, 0.18)
  push( 0.32, 0.18,  0.26, 0.22)
  // Buttons (3 on torso)
  push(-0.02, 0.14, 0.02, 0.14)
  push(-0.02, 0.06, 0.02, 0.06)
  push(-0.02,-0.02, 0.02,-0.02)
  // Scarf
  push(-0.16, 0.24,  0.16, 0.24)
  push(-0.16, 0.24, -0.12, 0.20)
  push(-0.12, 0.20, -0.08, 0.22)

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3))
  return geo
}

function buildSven() {
  const lines = []
  const push = (x1, y1, x2, y2) => lines.push(x1, y1, 0, x2, y2, 0)

  // Body
  for (let i = 0; i < 20; i++) {
    const a0 = (i / 20) * Math.PI * 2, a1 = ((i + 1) / 20) * Math.PI * 2
    push(Math.cos(a0) * 0.30, Math.sin(a0) * 0.18,
         Math.cos(a1) * 0.30, Math.sin(a1) * 0.18)
  }
  // Neck
  push(0.24, 0.18, 0.30, 0.34)
  push(0.30, 0.34, 0.26, 0.36)
  // Head
  for (let i = 0; i < 14; i++) {
    const a0 = (i / 14) * Math.PI * 2, a1 = ((i + 1) / 14) * Math.PI * 2
    push(Math.cos(a0) * 0.13 + 0.30, Math.sin(a0) * 0.10 + 0.40,
         Math.cos(a1) * 0.13 + 0.30, Math.sin(a1) * 0.10 + 0.40)
  }
  // Snout / muzzle bump
  for (let i = 0; i < 8; i++) {
    const a0 = (i / 8) * Math.PI + Math.PI * 0.8
    const a1 = ((i + 1) / 8) * Math.PI + Math.PI * 0.8
    push(Math.cos(a0) * 0.07 + 0.40, Math.sin(a0) * 0.05 + 0.36,
         Math.cos(a1) * 0.07 + 0.40, Math.sin(a1) * 0.05 + 0.36)
  }
  // Big nose dot
  push(0.45, 0.34, 0.48, 0.36)
  push(0.48, 0.36, 0.45, 0.38)
  push(0.45, 0.38, 0.42, 0.36)
  push(0.42, 0.36, 0.45, 0.34)
  // Eye
  push(0.32, 0.44, 0.35, 0.46)
  push(0.35, 0.46, 0.38, 0.44)
  // Eyelash
  push(0.33, 0.46, 0.33, 0.50)
  push(0.36, 0.47, 0.36, 0.51)
  // Antlers — left
  push(0.22, 0.48, 0.14, 0.66)
  push(0.14, 0.66, 0.06, 0.76)
  push(0.14, 0.66, 0.16, 0.78)
  push(0.14, 0.66, 0.20, 0.72)
  push(0.22, 0.48, 0.18, 0.60)
  push(0.18, 0.60, 0.10, 0.66)
  // Antlers — right
  push(0.36, 0.48, 0.42, 0.66)
  push(0.42, 0.66, 0.48, 0.76)
  push(0.42, 0.66, 0.44, 0.78)
  push(0.42, 0.66, 0.38, 0.72)
  push(0.36, 0.48, 0.40, 0.60)
  push(0.40, 0.60, 0.48, 0.66)
  // 4 Legs
  push(-0.20, -0.18, -0.22, -0.44); push(-0.22, -0.44, -0.20, -0.56)
  push(-0.08, -0.18, -0.10, -0.44); push(-0.10, -0.44, -0.08, -0.56)
  push( 0.08, -0.18,  0.10, -0.44); push( 0.10, -0.44,  0.08, -0.56)
  push( 0.20, -0.18,  0.22, -0.44); push( 0.22, -0.44,  0.20, -0.56)
  // Hooves
  push(-0.22, -0.56, -0.18, -0.58); push(-0.10, -0.56, -0.06, -0.58)
  push( 0.08, -0.56,  0.12, -0.58); push( 0.20, -0.56,  0.24, -0.58)
  // Tail
  push(-0.30, 0.12, -0.40, 0.18)
  push(-0.40, 0.18, -0.44, 0.14)
  // Collar / harness hint
  push(-0.20, 0.10,  0.20, 0.10)
  push( 0.00, 0.10,  0.00, -0.04)

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3))
  return geo
}

// ── Characters — z positive so they're IN FRONT of the water ─
const CHARACTERS = [
  { type: 'olaf', x: -3.5, y: -0.2, z: 1.5,  scale: 1.1, opacity: 0.75, speed: 0.006, dir: 1  },
  { type: 'sven', x:  3.0, y: -0.4, z: 1.2,  scale: 1.3, opacity: 0.65, speed: 0.005, dir: -1 },
  { type: 'olaf', x:  5.5, y:  0.1, z: 0.5,  scale: 0.75, opacity: 0.50, speed: 0.007, dir: -1 },
  { type: 'sven', x: -5.0, y:  0.3, z: -0.5, scale: 0.90, opacity: 0.40, speed: 0.004, dir:  1 },
  { type: 'olaf', x:  1.5, y: -0.8, z: -1.5, scale: 0.60, opacity: 0.30, speed: 0.003, dir:  1 },
]

export function CharacterSprites() {
  const refs      = useRef([])
  const olafGeo   = useMemo(() => buildOlaf(), [])
  const svenGeo   = useMemo(() => buildSven(), [])

  const state = useRef(
    CHARACTERS.map(c => ({ x: c.x, bobOffset: Math.random() * Math.PI * 2 }))
  )

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    refs.current.forEach((mesh, i) => {
      if (!mesh) return
      const cfg = CHARACTERS[i]
      const s   = state.current[i]

      // Drift
      s.x += cfg.speed * cfg.dir
      if (s.x >  9) s.x = -9
      if (s.x < -9) s.x =  9

      const bob = Math.sin(t * 0.55 + s.bobOffset) * 0.06

      mesh.position.set(s.x, cfg.y + bob, cfg.z)
      // Mirror geometry via negative x-scale when going left
      mesh.scale.set(cfg.scale * cfg.dir, cfg.scale, cfg.scale)
    })
  })

  return (
    <group>
      {CHARACTERS.map((cfg, i) => (
        <lineSegments
          key={i}
          ref={el => (refs.current[i] = el)}
          geometry={cfg.type === 'olaf' ? olafGeo : svenGeo}
          renderOrder={10}
        >
          <lineBasicMaterial
            color={cfg.type === 'olaf' ? '#d0f4ff' : '#b8e8f5'}
            transparent
            opacity={cfg.opacity}
            blending={THREE.AdditiveBlending}
            depthTest={false}
            depthWrite={false}
          />
        </lineSegments>
      ))}
    </group>
  )
}