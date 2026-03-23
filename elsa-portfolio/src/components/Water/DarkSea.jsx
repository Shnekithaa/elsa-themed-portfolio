// ============================================================
// DarkSea — The "Dark Sea" water mesh
//
// • Plane geometry (high-segment) with custom shader
// • Receives a freeze map texture updated each frame
// • Raycasts mouse position → stamps freeze on intersection
// • Broadcasts click bursts
// ============================================================

import { useRef, useMemo, useEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

import waterVert from '../../shaders/water.vert.glsl'
import waterFrag from '../../shaders/water.frag.glsl'
import { FreezeMap } from '../../utils/FreezeMap'

const PLANE_SEGMENTS = 220  // high enough for smooth waves
const PLANE_SIZE     = 14

export function DarkSea({ mouseRef, clicksRef }) {
  const meshRef    = useRef()
  const matRef     = useRef()
  const freezeMap  = useMemo(() => new FreezeMap(), [])
  const raycaster  = useMemo(() => new THREE.Raycaster(), [])
  const pointer    = useMemo(() => new THREE.Vector2(), [])
  const { camera } = useThree()

  // Track processed click timestamps to avoid duplicates
  const processedClicks = useRef(new Set())

  // Shader uniforms
  const uniforms = useMemo(() => ({
    uTime:          { value: 0 },
    uWaveAmplitude: { value: 0.22 },
    uFreezeMap:     { value: freezeMap.texture },
    uResolution:    { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
    uCameraPos:     { value: new THREE.Vector3() },
  }), [freezeMap])

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime()
    uniforms.uTime.value = t
    uniforms.uCameraPos.value.copy(camera.position)

    // ── Raycast mouse against plane ──────────────────────────
    if (meshRef.current) {
      pointer.set(mouseRef.current.x, mouseRef.current.y)
      raycaster.setFromCamera(pointer, camera)
      const hits = raycaster.intersectObject(meshRef.current)
      if (hits.length > 0) {
        const uv = hits[0].uv
        if (uv) freezeMap.stamp(uv.x, uv.y, 0.55, 0.045)
      }
    }

    // ── Process click bursts ─────────────────────────────────
    if (clicksRef?.current && meshRef.current) {
      clicksRef.current.forEach(click => {
        const key = click.time
        if (processedClicks.current.has(key)) return
        processedClicks.current.add(key)
        pointer.set(click.x, click.y)
        raycaster.setFromCamera(pointer, camera)
        const hits = raycaster.intersectObject(meshRef.current)
        if (hits.length > 0 && hits[0].uv) {
          freezeMap.burst(hits[0].uv.x, hits[0].uv.y, 0.22)
        }
      })
      // Prune old entries
      if (processedClicks.current.size > 100) processedClicks.current.clear()
    }

    // ── Decay freeze map ─────────────────────────────────────
    freezeMap.decay(delta)
  })

  return (
    <mesh ref={meshRef} rotation={[-Math.PI / 2.2, 0, 0]} position={[0, -1.5, -2]}>
      <planeGeometry args={[PLANE_SIZE, PLANE_SIZE, PLANE_SEGMENTS, PLANE_SEGMENTS]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={waterVert}
        fragmentShader={waterFrag}
        uniforms={uniforms}
        side={THREE.DoubleSide}
      />
    </mesh>
  )
}