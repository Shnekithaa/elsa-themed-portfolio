// ============================================================
// OlafFlurries — Drifting snow specks ("Olaf's flurries")
//
// Tiny glowing white particles that drift with slight
// velocity reaction to mouse movement.
// ============================================================

import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const FLURRY_COUNT = 600

export function OlafFlurries({ mouseVelocityRef }) {
  const pointsRef = useRef()

  const { positions, velocities, offsets } = useMemo(() => {
    const positions  = new Float32Array(FLURRY_COUNT * 3)
    const velocities = new Float32Array(FLURRY_COUNT * 3)
    const offsets    = new Float32Array(FLURRY_COUNT)

    for (let i = 0; i < FLURRY_COUNT; i++) {
      positions[i * 3]     = (Math.random() - 0.5) * 16
      positions[i * 3 + 1] = (Math.random() - 0.5) * 8 + 2
      positions[i * 3 + 2] = (Math.random() - 0.5) * 10

      velocities[i * 3]     = (Math.random() - 0.5) * 0.002
      velocities[i * 3 + 1] = -Math.random() * 0.008 - 0.002  // drift down
      velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.001

      offsets[i] = Math.random() * Math.PI * 2
    }
    return { positions, velocities, offsets }
  }, [])

  useFrame(({ clock }) => {
    const t   = clock.getElapsedTime()
    const mvx = (mouseVelocityRef?.current?.x ?? 0)
    const mvy = (mouseVelocityRef?.current?.y ?? 0)

    for (let i = 0; i < FLURRY_COUNT; i++) {
      const ix = i * 3, iy = ix + 1, iz = ix + 2

      // Mouse swirl influence
      positions[ix] += velocities[ix] + mvx * 0.4 + Math.sin(t * 0.8 + offsets[i]) * 0.001
      positions[iy] += velocities[iy] + mvy * 0.2
      positions[iz] += velocities[iz] + Math.cos(t * 0.6 + offsets[i]) * 0.001

      // Wrap — recycle particles that fall below the sea
      if (positions[iy] < -4) {
        positions[ix] = (Math.random() - 0.5) * 16
        positions[iy] = 6
        positions[iz] = (Math.random() - 0.5) * 10
      }
      // Wrap horizontal
      if (Math.abs(positions[ix]) > 8) positions[ix] *= -0.9
    }

    if (pointsRef.current) {
      pointsRef.current.geometry.attributes.position.needsUpdate = true
    }
  })

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          array={positions}
          count={FLURRY_COUNT}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        color="#e0f7fa"
        size={0.025}
        sizeAttenuation
        transparent
        opacity={0.8}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </points>
  )
}