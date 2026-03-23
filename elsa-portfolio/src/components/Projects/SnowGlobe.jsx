// ============================================================
// SnowGlobe.jsx — final clean version
// Uses the standalone ProjectCard component.
// All portal and 3D object code removed.
// ============================================================

import { useRef, useMemo, useState, useEffect } from 'react'
import { useFrame }      from '@react-three/fiber'
import * as THREE        from 'three'
import { Diorama }       from './Dioramas'
import { ProjectCard }   from './ProjectCard'

// ── Pedestal cracks ───────────────────────────────────────────
function PedestalCracks({ focused, accent }) {
  const refs   = useRef([])
  const cracks = useMemo(() => Array.from({ length: 6 }, () => ({
    x:   (Math.random() - 0.5) * 0.40,
    y:   Math.random() * 0.55 - 0.05,
    z:   (Math.random() > 0.5 ? 1 : -1) * 0.27,
    rot: Math.random() * Math.PI,
    len: 0.06 + Math.random() * 0.20,
  })), [])
  useFrame(({ clock }) => {
    const ei = focused ? (0.9 + Math.sin(clock.getElapsedTime() * 2.8) * 0.35) : 0
    refs.current.forEach(m => { if (m?.material) m.material.emissiveIntensity = ei })
  })
  return (
    <>
      {cracks.map((c, i) => (
        <mesh key={i} ref={el => refs.current[i] = el}
          position={[c.x, c.y, c.z]} rotation={[0, 0, c.rot]}>
          <boxGeometry args={[c.len, 0.006, 0.002]} />
          <meshStandardMaterial color={accent} emissive={accent}
            emissiveIntensity={0} transparent opacity={0.92} />
        </mesh>
      ))}
    </>
  )
}

// ── Focus floor ring ──────────────────────────────────────────
function FocusRing({ focused, accent }) {
  const ref = useRef()
  const s   = useRef(0.1)
  useFrame(({ clock }) => {
    if (!ref.current) return
    s.current += ((focused ? 1 : 0) - s.current) * 0.06
    ref.current.scale.setScalar(s.current * (1 + Math.sin(clock.getElapsedTime() * 2.2) * 0.04))
    ref.current.material.opacity = s.current * 0.55
  })
  return (
    <mesh ref={ref} position={[0, -1.42, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[0.82, 0.96, 48]} />
      <meshBasicMaterial color={accent} transparent opacity={0}
        side={THREE.DoubleSide} blending={THREE.AdditiveBlending} depthWrite={false} />
    </mesh>
  )
}

// ── Ice pedestal ──────────────────────────────────────────────
function IcePedestal({ focused, accent }) {
  return (
    <group position={[0, -1.1, 0]}>
      <mesh position={[0, 0.30, 0]}>
        <boxGeometry args={[0.72, 0.60, 0.72]} />
        <meshPhysicalMaterial color="#080e28" roughness={0.08} metalness={0.15}
          transmission={0.55} thickness={0.4} ior={1.4} transparent />
      </mesh>
      <mesh position={[0, 0.62, 0]}>
        <cylinderGeometry args={[0.38, 0.34, 0.06, 24]} />
        <meshPhysicalMaterial color="#A5F3FC" emissive="#A5F3FC"
          emissiveIntensity={focused ? 0.7 : 0.06}
          roughness={0.0} metalness={0.3} transparent opacity={0.88} />
      </mesh>
      <PedestalCracks focused={focused} accent={accent} />
    </group>
  )
}

// ── Globe light ───────────────────────────────────────────────
function GlobeLight({ focused, accent }) {
  const ref = useRef()
  useFrame(({ clock }) => {
    if (!ref.current) return
    const base = focused ? 4.0 : 0.35
    ref.current.intensity = base + Math.sin(clock.getElapsedTime() * 3.2) * (focused ? 0.5 : 0.04)
  })
  return <pointLight ref={ref} color={accent} intensity={0.35} distance={1.8} decay={2} />
}

// ── Focus burst particles ─────────────────────────────────────
function FocusBurst({ triggered, accent }) {
  const ref    = useRef()
  const active = useRef(false)
  const data   = useMemo(() => {
    const count = 40
    const pos   = new Float32Array(count * 3)
    const vel   = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2
      const elev  = (Math.random() - 0.5) * Math.PI
      const spd   = 0.03 + Math.random() * 0.05
      vel[i*3]   = Math.cos(elev) * Math.cos(angle) * spd
      vel[i*3+1] = Math.sin(elev) * spd + 0.02
      vel[i*3+2] = Math.cos(elev) * Math.sin(angle) * spd
    }
    return { pos, vel, count }
  }, [])
  useEffect(() => {
    if (triggered) {
      for (let i = 0; i < data.count * 3; i++) data.pos[i] = 0
      active.current = true
    }
  }, [triggered])
  useFrame(() => {
    if (!active.current || !ref.current) return
    const arr = ref.current.geometry.attributes.position.array
    for (let i = 0; i < data.count; i++) {
      data.vel[i*3+1] -= 0.0008
      data.pos[i*3]   += data.vel[i*3]
      data.pos[i*3+1] += data.vel[i*3+1]
      data.pos[i*3+2] += data.vel[i*3+2]
      arr[i*3]   = data.pos[i*3]
      arr[i*3+1] = data.pos[i*3+1]
      arr[i*3+2] = data.pos[i*3+2]
    }
    ref.current.geometry.attributes.position.needsUpdate = true
  })
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position"
          array={data.pos.slice()} count={data.count} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial color={accent} size={0.025} sizeAttenuation transparent opacity={0.85}
        blending={THREE.AdditiveBlending} depthWrite={false} />
    </points>
  )
}

// ── Snow inside globe ─────────────────────────────────────────
const SNOW_COUNT = 70
function SnowInGlobe({ focused }) {
  const ref  = useRef()
  const data = useMemo(() => {
    const pos   = new Float32Array(SNOW_COUNT * 3)
    const phase = new Float32Array(SNOW_COUNT)
    for (let i = 0; i < SNOW_COUNT; i++) {
      const t = Math.random() * Math.PI * 2, p = Math.random() * Math.PI
      const r = Math.random() * 0.60
      pos[i*3] = r*Math.sin(p)*Math.cos(t); pos[i*3+1] = r*Math.cos(p); pos[i*3+2] = r*Math.sin(p)*Math.sin(t)
      phase[i] = Math.random() * Math.PI * 2
    }
    return { pos, phase }
  }, [])
  useFrame(({ clock }) => {
    if (!ref.current) return
    const t   = clock.getElapsedTime()
    const arr = ref.current.geometry.attributes.position.array
    const spd = focused ? 0.25 : 0.06
    for (let i = 0; i < SNOW_COUNT; i++) {
      arr[i*3+1] -= spd * 0.003
      if (arr[i*3+1] < -0.58) arr[i*3+1] = 0.58
      arr[i*3]   += Math.sin(t * 0.4 + data.phase[i]) * 0.0009
      arr[i*3+2] += Math.cos(t * 0.3 + data.phase[i]) * 0.0009
    }
    ref.current.geometry.attributes.position.needsUpdate = true
  })
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position"
          array={data.pos.slice()} count={SNOW_COUNT} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial color="#E0F7FF" size={0.011} sizeAttenuation
        transparent opacity={focused ? 0.92 : 0.28}
        blending={THREE.AdditiveBlending} depthWrite={false} />
    </points>
  )
}

// ── Main SnowGlobe ────────────────────────────────────────────
export function SnowGlobe({ project, position, side, focused }) {
  const globeRef    = useRef()
  const globeMatRef = useRef()
  const rimRef      = useRef()
  const [hovered,  setHovered]  = useState(false)
  const [burstKey, setBurstKey] = useState(0)
  const prevFocused = useRef(false)

  const roughnessRef = useRef(0.62)
  const yOffRef      = useRef(0)
  const scaleRef     = useRef(1)

  useEffect(() => {
    if (focused && !prevFocused.current) setBurstKey(k => k + 1)
    prevFocused.current = focused
  }, [focused])

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    roughnessRef.current += ((focused ? 0.04 : 0.62) - roughnessRef.current) * 0.022
    if (globeMatRef.current) globeMatRef.current.roughness = roughnessRef.current
    yOffRef.current  += ((focused ? 0.22 : 0) - yOffRef.current) * 0.06
    scaleRef.current += ((hovered && !focused ? 1.06 : 1.0) - scaleRef.current) * 0.10
    if (globeRef.current) {
      globeRef.current.position.y =
        position[1] + yOffRef.current + Math.sin(t * (focused ? 1.6 : 0.6) + position[2] * 0.1) * 0.055
      globeRef.current.rotation.y = t * (focused ? 0.10 : 0.035)
      globeRef.current.scale.setScalar(scaleRef.current)
    }
    if (rimRef.current?.material)
      rimRef.current.material.emissiveIntensity = focused ? 1.1 : (hovered ? 0.5 : 0.12)
  })

  return (
    <group position={[position[0], 0, position[2]]}>
      <IcePedestal focused={focused} accent={project.accent} />
      <FocusRing   focused={focused} accent={project.accent} />
      <FocusBurst  key={burstKey} triggered={focused} accent={project.accent} />

      <group ref={globeRef} position={[0, position[1], 0]}>
        <GlobeLight focused={focused} accent={project.accent} />

        <group scale={0.46}>
          <Diorama type={project.dioramaType} isActive={focused || hovered} accent={project.accent} />
        </group>

        <mesh
          onPointerEnter={() => setHovered(true)}
          onPointerLeave={() => setHovered(false)}
        >
          <sphereGeometry args={[0.72, 48, 32]} />
          <meshPhysicalMaterial
            ref={globeMatRef}
            color={project.globeColor}
            transmission={1.0} thickness={2.5} ior={1.5}
            roughness={0.62} metalness={0} transparent
            envMapIntensity={1.8}
            attenuationColor={new THREE.Color(project.accent)}
            attenuationDistance={0.75}
          />
        </mesh>

        <mesh ref={rimRef} position={[0, -0.68, 0]}>
          <torusGeometry args={[0.73, 0.020, 8, 48]} />
          <meshPhysicalMaterial color="#A5F3FC" emissive="#A5F3FC"
            emissiveIntensity={0.12} roughness={0.0} metalness={0.5} />
        </mesh>

        <SnowInGlobe focused={focused} />
      </group>

      {/* Interactive project card */}
      <ProjectCard project={project} visible={focused} side={side} />
    </group>
  )
}