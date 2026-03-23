// ============================================================
// ObservatoryCameraRig.jsx
//
// Camera follows a smooth CatmullRom curve over the snowflake
// floor as the user scrolls. The curve gently weaves left/right
// between the globe pedestals.
//
// Also handles:
//   • Auto-tilt toward the nearest focused globe
//   • Smooth lerp so scroll feels physical not snappy
//   • Returns which globe index is "in focus" based on scroll
// ============================================================

import { useRef, useMemo }    from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE             from 'three'
import { PROJECTS }           from './projectsData'

// Build the camera path — gentle S-curve between pedestals
export function buildCameraPath(projects) {
  const spacing = 12     // Z distance between globes
  const points  = []

  // Entry point
  points.push(new THREE.Vector3(0, 1.2, 4))

  projects.forEach((_, i) => {
    const z    = -(i * spacing + 6)
    const xOff = i % 2 === 0 ? -1.0 : 1.0  // weave between sides
    // Approach curve
    points.push(new THREE.Vector3(xOff * 0.4, 1.2, z + 5))
    // At pedestal
    points.push(new THREE.Vector3(xOff * 0.2, 1.1, z))
    // Departure
    points.push(new THREE.Vector3(xOff * 0.5, 1.2, z - 4))
  })

  // Exit
  points.push(new THREE.Vector3(0, 1.4, -(projects.length * spacing + 14)))

  return new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.5)
}

// Build globe positions from path
export function buildGlobePositions(projects) {
  const spacing = 12
  return projects.map((_, i) => {
    const side = i % 2 === 0 ? -1 : 1
    return {
      position: [side * 3.2, -0.35, -(i * spacing + 6)],
      side:     i % 2 === 0 ? 'left' : 'right',
    }
  })
}

// Which globe is "focused" — nearest to centre of viewport
export function getFocusedIndex(scrollP, total) {
  const spacing = 12
  const totalZ  = total * spacing + 14
  const camZ    = scrollP * totalZ
  // Which globe Z is closest to camera
  let best = -1, bestDist = Infinity
  for (let i = 0; i < total; i++) {
    const globeZ = i * spacing + 6
    const dist   = Math.abs(camZ - globeZ)
    if (dist < bestDist) { bestDist = dist; best = i }
  }
  return bestDist < 7 ? best : -1
}

// ── Camera rig component ──────────────────────────────────────
export function ObservatoryCameraRig({ scrollRef, onFocusChange }) {
  const { camera }  = useThree()
  const smoothP     = useRef(0)
  const lookSmooth  = useRef(new THREE.Vector3(0, 1.1, -2))
  const focusedRef  = useRef(-1)

  const curve = useMemo(() => buildCameraPath(PROJECTS), [])

  useFrame(() => {
    const target = scrollRef.current ?? 0
    smoothP.current += (target - smoothP.current) * 0.055

    const p = Math.min(Math.max(smoothP.current, 0), 0.995)

    // Position along path
    const camPos  = curve.getPoint(p)
    const lookPos = curve.getPoint(Math.min(p + 0.018, 1.0))

    camera.position.lerp(camPos, 0.12)

    // Look slightly ahead + slightly down at the floor
    const lookTarget = lookPos.clone()
    lookTarget.y -= 0.15
    lookSmooth.current.lerp(lookTarget, 0.08)
    camera.lookAt(lookSmooth.current)

    // Detect focus change
    const newFocus = getFocusedIndex(smoothP.current, PROJECTS.length)
    if (newFocus !== focusedRef.current) {
      focusedRef.current = newFocus
      onFocusChange?.(newFocus)
    }
  })

  return null
}