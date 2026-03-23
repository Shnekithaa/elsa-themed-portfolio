// ============================================================
// NokkFlowField — The Water Spirit Ribbon
//
// A flowing particle ribbon that meanders through Z-axis,
// representing the Nokk / Water Spirit.
// Particles follow a Curl Noise flow field, creating the
// feeling of an ethereal, horse-like spirit in the water.
// ============================================================

import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const PARTICLE_COUNT = 3000
const TRAIL_LENGTH   = 80

// Simplex-style hash for curl noise
function hash3(x, y, z) {
  let h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453
  return h - Math.floor(h)
}

// Curl noise (divergence-free) for flow field
function curlNoise(x, y, z, t) {
  const eps = 0.001
  const p = t * 0.25

  // Partial derivatives of a potential field
  const dFdz_y =  (hash3(x, y + eps, z + p) - hash3(x, y - eps, z + p)) / (2 * eps)
  const dFdy_z =  (hash3(x, y, z + eps + p) - hash3(x, y, z - eps + p)) / (2 * eps)
  const dFdx_z =  (hash3(x + eps, y, z + p) - hash3(x - eps, y, z + p)) / (2 * eps)
  const dFdz_x =  (hash3(x, y + eps, z + p) - hash3(x, y - eps, z + p)) / (2 * eps)
  const dFdy_x =  (hash3(x, y, z + eps + p) - hash3(x, y, z - eps + p)) / (2 * eps)
  const dFdx_y =  (hash3(x + eps, y, z + p) - hash3(x - eps, y, z + p)) / (2 * eps)

  return {
    x: dFdz_y - dFdy_z,
    y: dFdx_z - dFdz_x,
    z: dFdy_x - dFdx_y,
  }
}

export function NokkFlowField({ mouseRef }) {
  const pointsRef = useRef()

  // Each particle: position + velocity + age + phase offset
  const particles = useMemo(() => {
    const arr = []
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      arr.push({
        x: (Math.random() - 0.5) * 10,
        y: (Math.random() - 0.5) * 2 - 0.5,
        z: (Math.random() - 0.5) * 8,
        vx: 0, vy: 0, vz: 0,
        age: Math.random() * 100,
        life: 60 + Math.random() * 80,
        phase: Math.random() * Math.PI * 2,
      })
    }
    return arr
  }, [])

  const positions = useMemo(
    () => new Float32Array(PARTICLE_COUNT * 3),
    []
  )
  const colors = useMemo(
    () => new Float32Array(PARTICLE_COUNT * 3),
    []
  )
  const sizes = useMemo(
    () => new Float32Array(PARTICLE_COUNT),
    []
  )

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    const mx = mouseRef.current.x * 2
    const my = mouseRef.current.y * 0.5

    particles.forEach((p, i) => {
      p.age++
      if (p.age > p.life) {
        // Respawn — bias toward "spine" of the ribbon
        p.x  = (Math.random() - 0.5) * 10
        p.y  = Math.sin(t * 0.3 + p.phase) * 0.8 - 0.8
        p.z  = (Math.random() - 0.5) * 8
        p.vx = p.vy = p.vz = 0
        p.age  = 0
        p.life = 60 + Math.random() * 80
      }

      // Curl noise field
      const curl = curlNoise(p.x * 0.4, p.y * 0.4, p.z * 0.4, t)

      // Mouse influence — the spirit reacts to presence
      const dx  = p.x - mx * 3
      const dy  = p.y - my * 1.5
      const md2 = dx * dx + dy * dy
      const attract = 1.2 / (md2 + 0.8)

      p.vx += curl.x * 0.012 - dx * attract * 0.003
      p.vy += curl.y * 0.008 - dy * attract * 0.003
      p.vz += curl.z * 0.015

      // Drift upward slightly — spiritual feel
      p.vy += 0.0002

      // Dampen
      p.vx *= 0.97
      p.vy *= 0.97
      p.vz *= 0.97

      p.x += p.vx
      p.y += p.vy
      p.z += p.vz

      // Life progress 0→1
      const lp = p.age / p.life

      // Positions
      positions[i * 3]     = p.x
      positions[i * 3 + 1] = p.y
      positions[i * 3 + 2] = p.z

      // Colors — cyan to white to ice-blue gradient along life
      const r = 0.4 + lp * 0.5
      const g = 0.85 + lp * 0.1
      const b = 0.95
      colors[i * 3]     = r
      colors[i * 3 + 1] = g
      colors[i * 3 + 2] = b

      // Sizes — peak in middle of life
      const peakSize = Math.sin(lp * Math.PI)
      sizes[i] = peakSize * (2.5 + Math.sin(t * 3 + p.phase) * 0.8)
    })

    if (pointsRef.current) {
      pointsRef.current.geometry.attributes.position.needsUpdate = true
      pointsRef.current.geometry.attributes.color.needsUpdate    = true
      pointsRef.current.geometry.attributes.size.needsUpdate     = true
    }
  })

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          array={positions}
          count={PARTICLE_COUNT}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-color"
          array={colors}
          count={PARTICLE_COUNT}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-size"
          array={sizes}
          count={PARTICLE_COUNT}
          itemSize={1}
        />
      </bufferGeometry>
      <pointsMaterial
        vertexColors
        sizeAttenuation
        transparent
        opacity={0.72}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        size={0.04}
      />
    </points>
  )
}