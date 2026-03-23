// ============================================================
// SnowflakeCursor — Bright, vibrant, unmistakably visible
//
// Key changes for visibility:
//   • Solid bright white/cyan filled gem at center (not just lines)
//   • Thick bright white inner snowflake — full opacity
//   • Solid glowing disc under everything (always visible base)
//   • All opacities bumped to near 1.0 on key elements
//   • 3 strong point lights — one pure white at high intensity
//   • Trail uses bright additive cyan dots — clearly visible
//   • Size increased by ~35%
//   • Spring: mass=1 for instant smooth tracking
// ============================================================

import { useRef, useMemo, useEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

const TAU = Math.PI * 2

function buildSnowflake(scale, spokes, branches) {
  const pos = []
  for (let i = 0; i < spokes; i++) {
    const a  = (i / spokes) * TAU
    const ax = Math.cos(a) * scale
    const ay = Math.sin(a) * scale
    pos.push(0, 0, 0, ax, ay, 0)
    for (let b = 1; b <= branches; b++) {
      const t   = b / (branches + 1)
      const bx  = Math.cos(a) * scale * t
      const by  = Math.sin(a) * scale * t
      const len = scale * 0.28 * (1 - t * 0.3)
      const pa  = a + Math.PI / 2
      pos.push(bx, by, 0, bx + Math.cos(pa)*len, by + Math.sin(pa)*len, 0)
      pos.push(bx, by, 0, bx - Math.cos(pa)*len, by - Math.sin(pa)*len, 0)
    }
    // tip ornament
    const tipLen = scale * 0.07
    const pa = a + Math.PI / 2
    pos.push(ax, ay, 0, ax + Math.cos(pa)*tipLen, ay + Math.sin(pa)*tipLen, 0)
    pos.push(ax, ay, 0, ax - Math.cos(pa)*tipLen, ay - Math.sin(pa)*tipLen, 0)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  return g
}

function buildCircle(r, segs) {
  const pos = []
  for (let i = 0; i < segs; i++) {
    const a0 = (i / segs) * TAU, a1 = ((i + 1) / segs) * TAU
    pos.push(Math.cos(a0)*r, Math.sin(a0)*r, 0, Math.cos(a1)*r, Math.sin(a1)*r, 0)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  return g
}

function buildRuneRing(r, segs = 8) {
  const pos = []
  for (let i = 0; i < segs; i++) {
    const aStart = (i / segs) * TAU
    const aEnd   = aStart + (TAU / segs) * 0.58
    for (let s = 0; s < 12; s++) {
      const a0 = aStart + (aEnd - aStart) * (s / 12)
      const a1 = aStart + (aEnd - aStart) * ((s + 1) / 12)
      pos.push(Math.cos(a0)*r, Math.sin(a0)*r, 0, Math.cos(a1)*r, Math.sin(a1)*r, 0)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  return g
}

function buildDiamond() {
  const pos = [0, 0.085, 0, 0.040, 0, 0, 0, -0.085, 0, -0.040, 0, 0, 0, 0.085, 0]
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  return g
}

export function SnowflakeCursor({ springX, springY }) {
  const groupRef      = useRef()
  const innerFlakeRef = useRef()
  const outerFlakeRef = useRef()
  const runeRef       = useRef()
  const runeRef2      = useRef()
  const halo1Ref      = useRef()
  const halo2Ref      = useRef()
  const gemRef        = useRef()
  const gemGlowRef    = useRef()
  const baseDiskRef   = useRef()
  const orbitRef      = useRef()
  const trailRef      = useRef()
  const burstRef      = useRef()
  const light1Ref     = useRef()
  const { camera }    = useThree()

  const TRAIL_LEN      = 28
  const trailPositions = useMemo(() => new Float32Array(TRAIL_LEN * 3), [])
  const trailColors    = useMemo(() => new Float32Array(TRAIL_LEN * 3).fill(1), [])
  const posHistory     = useRef([])
  const burstActive    = useRef(false)
  const burstScale     = useRef(0)

  // Geometries — all ~35% bigger than before
  const innerFlakeGeo = useMemo(() => buildSnowflake(0.20, 6, 3), [])
  const outerFlakeGeo = useMemo(() => buildSnowflake(0.36, 12, 2), [])
  const halo1Geo      = useMemo(() => buildCircle(0.44, 80), [])
  const halo2Geo      = useMemo(() => buildCircle(0.56, 80), [])
  const runeGeo       = useMemo(() => buildRuneRing(0.62, 8), [])
  const runeGeo2      = useMemo(() => buildRuneRing(0.52, 6), [])
  const diamondGeo    = useMemo(() => buildDiamond(), [])
  const burstGeo      = useMemo(() => buildCircle(1.0, 48), [])

  useEffect(() => {
    const onClick = () => { burstActive.current = true; burstScale.current = 0 }
    window.addEventListener('click', onClick)
    return () => window.removeEventListener('click', onClick)
  }, [])

  useFrame(({ clock }) => {
    if (!groupRef.current) return
    const t = clock.getElapsedTime()

    // ── Unproject to world ──────────────────────────────
    // Using springX/Y directly — spring now has mass:1 so it's
    // near-instant, giving smooth but not laggy tracking
    const sx = springX.get(), sy = springY.get()
    const ndc = new THREE.Vector3(sx, sy, 0.5)
    const wp  = ndc.unproject(camera)
    const dir = wp.sub(camera.position).normalize()
    const dist = (camera.position.z - 2.5) / -dir.z
    const pos  = camera.position.clone().addScaledVector(dir, dist)
    groupRef.current.position.copy(pos)

    // ── Trail ───────────────────────────────────────────
    posHistory.current.unshift({ x: pos.x, y: pos.y, z: pos.z })
    if (posHistory.current.length > TRAIL_LEN) posHistory.current.pop()
    posHistory.current.forEach((p, i) => {
      trailPositions[i * 3]     = p.x
      trailPositions[i * 3 + 1] = p.y
      trailPositions[i * 3 + 2] = p.z
      const f = 1 - i / TRAIL_LEN
      // bright cyan that fades to deep blue
      trailColors[i * 3]     = 0.20 + f * 0.80
      trailColors[i * 3 + 1] = 0.85 + f * 0.15
      trailColors[i * 3 + 2] = 1.00
    })
    if (trailRef.current) {
      trailRef.current.geometry.attributes.position.needsUpdate = true
      trailRef.current.geometry.attributes.color.needsUpdate    = true
    }

    // ── Rotations ───────────────────────────────────────
    if (innerFlakeRef.current) innerFlakeRef.current.rotation.z = t * 0.42
    if (outerFlakeRef.current) outerFlakeRef.current.rotation.z = -t * 0.68
    if (runeRef.current)       runeRef.current.rotation.z       =  t * 0.22
    if (runeRef2.current)      runeRef2.current.rotation.z      = -t * 0.30

    // ── Halos breathe ───────────────────────────────────
    if (halo1Ref.current?.material) {
      halo1Ref.current.material.opacity = 0.75 + Math.sin(t * 3.0) * 0.20
    }
    if (halo2Ref.current?.material) {
      halo2Ref.current.material.opacity = 0.45 + Math.sin(t * 2.0 + 1.2) * 0.20
      halo2Ref.current.rotation.z = t * 0.14
    }

    // ── Base disk pulse ─────────────────────────────────
    if (baseDiskRef.current?.material) {
      baseDiskRef.current.material.opacity = 0.18 + Math.sin(t * 2.5) * 0.08
      const s = 1 + Math.sin(t * 2.5) * 0.06
      baseDiskRef.current.scale.setScalar(s)
    }

    // ── Gem spin + color pulse ───────────────────────────
    if (gemRef.current) {
      gemRef.current.rotation.x = t * 1.20
      gemRef.current.rotation.y = t * 1.65
      gemRef.current.rotation.z = t * 0.70
      const pulse = 1 + Math.sin(t * 6.0) * 0.18
      gemRef.current.scale.setScalar(pulse)
    }
    if (gemGlowRef.current?.material) {
      gemGlowRef.current.material.opacity = 0.35 + Math.sin(t * 4.0) * 0.20
      const gs = 1 + Math.sin(t * 3.0) * 0.15
      gemGlowRef.current.scale.setScalar(gs)
    }

    // ── Light pulse ─────────────────────────────────────
    if (light1Ref.current) {
      light1Ref.current.intensity = 5.0 + Math.sin(t * 4.0) * 2.0
    }

    // ── Orbiting shards ─────────────────────────────────
    if (orbitRef.current) {
      orbitRef.current.children.forEach((shard, i) => {
        const angle = (i / 6) * TAU + t * (0.80 + i * 0.07)
        const r     = 0.46 + Math.sin(t * 2.0 + i) * 0.05
        shard.position.set(Math.cos(angle) * r, Math.sin(angle) * r, 0)
        shard.rotation.z = angle + Math.PI / 2 + t * 2.5
        const s = 0.75 + Math.sin(t * 3.5 + i * 1.1) * 0.35
        shard.scale.setScalar(s)
        if (shard.material) {
          shard.material.opacity = 0.70 + Math.sin(t * 2.2 + i) * 0.28
        }
      })
    }

    // ── Click burst ─────────────────────────────────────
    if (burstActive.current && burstRef.current) {
      burstScale.current += 0.06
      burstRef.current.scale.setScalar(burstScale.current)
      if (burstRef.current.material) {
        burstRef.current.material.opacity = Math.max(0, 0.9 - burstScale.current * 0.92)
      }
      if (burstScale.current >= 1.0) {
        burstActive.current = false
        burstRef.current.scale.setScalar(0)
      }
    }
  })

  return (
    <group ref={groupRef}>

      {/* ── TRAIL — bright cyan dots ──────────────────────── */}
      <points ref={trailRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position"
            array={trailPositions} count={TRAIL_LEN} itemSize={3} />
          <bufferAttribute attach="attributes-color"
            array={trailColors} count={TRAIL_LEN} itemSize={3} />
        </bufferGeometry>
        <pointsMaterial
          vertexColors
          size={0.030}
          sizeAttenuation
          transparent
          opacity={0.90}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>

      {/* ── BASE GLOW DISK — always-visible filled circle ─── */}
      <mesh ref={baseDiskRef}>
        <circleGeometry args={[0.50, 48]} />
        <meshBasicMaterial
          color="#00e5ff"
          transparent
          opacity={0.18}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* ── OUTER RUNE RING ───────────────────────────────── */}
      <lineSegments ref={runeRef} geometry={runeGeo}>
        <lineBasicMaterial color="#00e5ff" transparent opacity={0.55} />
      </lineSegments>

      {/* ── INNER RUNE RING ───────────────────────────────── */}
      <lineSegments ref={runeRef2} geometry={runeGeo2}>
        <lineBasicMaterial color="#80ffff" transparent opacity={0.65} />
      </lineSegments>

      {/* ── OUTER HALO ────────────────────────────────────── */}
      <lineSegments ref={halo2Ref} geometry={halo2Geo}>
        <lineBasicMaterial color="#29b6f6" transparent opacity={0.45} />
      </lineSegments>

      {/* ── MAIN HALO — bright, clearly visible ──────────── */}
      <lineSegments ref={halo1Ref} geometry={halo1Geo}>
        <lineBasicMaterial color="#ffffff" transparent opacity={0.80} />
      </lineSegments>

      {/* ── OUTER SNOWFLAKE ───────────────────────────────── */}
      <lineSegments ref={outerFlakeRef} geometry={outerFlakeGeo}>
        <lineBasicMaterial color="#a8edea" transparent opacity={0.70} />
      </lineSegments>

      {/* ── INNER SNOWFLAKE — full brightness white ───────── */}
      <lineSegments ref={innerFlakeRef} geometry={innerFlakeGeo}>
        <lineBasicMaterial color="#ffffff" transparent opacity={1.0} />
      </lineSegments>

      {/* ── 6 ORBITING SHARDS ─────────────────────────────── */}
      <group ref={orbitRef}>
        {Array.from({ length: 6 }, (_, i) => (
          <lineLoop key={i} geometry={diamondGeo}>
            <lineBasicMaterial
              color={i % 2 === 0 ? '#00e5ff' : '#ffffff'}
              transparent
              opacity={0.85}
            />
          </lineLoop>
        ))}
      </group>

      {/* ── GEM GLOW sphere ───────────────────────────────── */}
      <mesh ref={gemGlowRef}>
        <sphereGeometry args={[0.090, 16, 14]} />
        <meshBasicMaterial
          color="#00e5ff"
          transparent
          opacity={0.45}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* ── CENTRAL GEM — solid bright prismatic crystal ──── */}
      <mesh ref={gemRef}>
        <octahedronGeometry args={[0.048, 0]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive="#00e5ff"
          emissiveIntensity={4.0}
          metalness={1.0}
          roughness={0.0}
          transparent
          opacity={1.0}
        />
      </mesh>

      {/* ── CLICK BURST ───────────────────────────────────── */}
      <lineSegments ref={burstRef} geometry={burstGeo} scale={0}>
        <lineBasicMaterial
          color="#ffffff"
          transparent
          opacity={0}
          blending={THREE.AdditiveBlending}
        />
      </lineSegments>

      {/* ── LIGHTS ────────────────────────────────────────── */}
      {/* Core white — very bright, clearly lights everything */}
      <pointLight ref={light1Ref} color="#ffffff" intensity={6.0} distance={4.0} decay={2} />
      {/* Cyan tint — gives the Elsa colour to water below */}
      <pointLight color="#00e5ff" intensity={3.5} distance={6.0} decay={2} />
      {/* Soft blue ambient corona */}
      <pointLight color="#0066cc" intensity={1.2} distance={10.0} decay={2} />

    </group>
  )
}