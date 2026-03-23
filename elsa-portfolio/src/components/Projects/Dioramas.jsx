// ============================================================
// Dioramas.jsx
//
// Five procedural 3D dioramas rendered inside snow globes.
// No GLTF — all geometry is programmatic Three.js primitives.
//
// Types: laptop | prism | rings | icons | tower
// Each is a self-contained component with its own animation.
// ============================================================

import { useRef, useMemo } from 'react'
import { useFrame }        from '@react-three/fiber'
import { Float }           from '@react-three/drei'
import * as THREE          from 'three'

// ── Laptop diorama ────────────────────────────────────────────
function LaptopDiorama({ isActive, accent }) {
  const screenRef = useRef()
  const color     = new THREE.Color(accent)

  useFrame(({ clock }) => {
    if (!screenRef.current) return
    const t = clock.getElapsedTime()
    if (isActive) {
      screenRef.current.material.emissiveIntensity = 0.6 + Math.sin(t * 2) * 0.2
    }
  })

  return (
    <Float speed={isActive ? 1.5 : 0.4} floatIntensity={0.05} rotationIntensity={0.04}>
      <group scale={0.28}>
        {/* Base / keyboard */}
        <mesh position={[0, -0.05, 0.1]}>
          <boxGeometry args={[2.2, 0.08, 1.5]} />
          <meshPhysicalMaterial color="#0a1628" roughness={0.3} metalness={0.7} />
        </mesh>
        {/* Screen hinge */}
        <mesh position={[0, 0.5, -0.62]} rotation={[-0.35, 0, 0]}>
          <boxGeometry args={[2.2, 1.4, 0.06]} />
          <meshPhysicalMaterial color="#0e1f3a" roughness={0.25} metalness={0.8} />
        </mesh>
        {/* Screen glow */}
        <mesh ref={screenRef} position={[0, 0.5, -0.59]} rotation={[-0.35, 0, 0]}>
          <boxGeometry args={[2.0, 1.25, 0.01]} />
          <meshStandardMaterial
            color={accent}
            emissive={accent}
            emissiveIntensity={0.5}
          />
        </mesh>
        {/* Code lines on screen */}
        {[0.3, 0.1, -0.1, -0.3].map((y, i) => (
          <mesh key={i} position={[(i%2 === 0 ? -0.2 : 0.1), 0.5 + y, -0.585]} rotation={[-0.35, 0, 0]}>
            <boxGeometry args={[0.8 - i*0.1, 0.04, 0.001]} />
            <meshStandardMaterial color="#fff" emissive="#fff" emissiveIntensity={0.6} transparent opacity={0.5} />
          </mesh>
        ))}
      </group>
    </Float>
  )
}

// ── Prism cluster diorama ─────────────────────────────────────
function PrismDiorama({ isActive, accent }) {
  const groupRef = useRef()

  useFrame(({ clock }) => {
    if (!groupRef.current) return
    const t = clock.getElapsedTime()
    groupRef.current.rotation.y = t * (isActive ? 0.8 : 0.2)
    groupRef.current.rotation.x = Math.sin(t * 0.3) * 0.15
  })

  const prisms = useMemo(() => Array.from({ length: 7 }, (_, i) => {
    const angle = (i / 7) * Math.PI * 2
    const r     = i === 0 ? 0 : 0.22
    return {
      x: Math.cos(angle) * r,
      y: (Math.random() - 0.5) * 0.15,
      z: Math.sin(angle) * r,
      h: 0.15 + Math.random() * 0.22,
      delay: i * 0.4,
    }
  }), [])

  return (
    <group ref={groupRef} scale={0.32}>
      {prisms.map((p, i) => (
        <mesh key={i} position={[p.x, p.y, p.z]}>
          <octahedronGeometry args={[p.h, 0]} />
          <meshPhysicalMaterial
            color={accent}
            emissive={accent}
            emissiveIntensity={isActive ? 1.2 : 0.3}
            roughness={0.0}
            metalness={0.1}
            transmission={0.6}
            transparent
          />
        </mesh>
      ))}
    </group>
  )
}

// ── Orbital rings diorama ─────────────────────────────────────
function RingsDiorama({ isActive, accent }) {
  const r1 = useRef(), r2 = useRef(), r3 = useRef()

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    const s = isActive ? 1.0 : 0.25
    if (r1.current) r1.current.rotation.z = t * s * 0.8
    if (r2.current) r2.current.rotation.x = t * s * 0.6
    if (r3.current) {
      r3.current.rotation.y = t * s * 0.45
      r3.current.rotation.z = t * s * 0.30
    }
  })

  return (
    <group scale={0.26}>
      {/* Core */}
      <mesh>
        <sphereGeometry args={[0.12, 16, 12]} />
        <meshPhysicalMaterial
          color={accent} emissive={accent}
          emissiveIntensity={isActive ? 2.0 : 0.6}
          roughness={0} metalness={0.2}
        />
      </mesh>
      {/* Rings */}
      {[
        { ref: r1, rx: 0,    ry: 0,    rz: 0,    r: 0.38, tube: 0.012 },
        { ref: r2, rx: 1.05, ry: 0.3,  rz: 0,    r: 0.55, tube: 0.009 },
        { ref: r3, rx: 0.5,  ry: 0.8,  rz: 1.2,  r: 0.72, tube: 0.007 },
      ].map(({ ref, rx, ry, rz, r, tube }, i) => (
        <mesh key={i} ref={ref} rotation={[rx, ry, rz]}>
          <torusGeometry args={[r, tube, 8, 64]} />
          <meshPhysicalMaterial
            color={accent} emissive={accent}
            emissiveIntensity={isActive ? 0.8 : 0.2}
            roughness={0.1} metalness={0.3} transparent opacity={0.85}
          />
        </mesh>
      ))}
    </group>
  )
}

// ── Floating icons diorama ────────────────────────────────────
function IconsDiorama({ isActive, accent }) {
  const refs  = useRef([])

  const icons = useMemo(() => Array.from({ length: 6 }, (_, i) => {
    const angle = (i / 6) * Math.PI * 2
    const r     = 0.28
    return {
      x:       Math.cos(angle) * r,
      y:       (i % 2 === 0 ? 0.1 : -0.1),
      z:       Math.sin(angle) * r,
      phase:   i * 1.05,
      shape:   ['box', 'oct', 'cone', 'box', 'oct', 'cone'][i],
    }
  }), [])

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    refs.current.forEach((m, i) => {
      if (!m) return
      const ic = icons[i]
      m.position.y = ic.y + Math.sin(t * (isActive ? 2.2 : 0.6) + ic.phase) * 0.06
      m.rotation.y = t * (isActive ? 1.2 : 0.3) + ic.phase
    })
  })

  return (
    <group scale={0.3}>
      {icons.map((ic, i) => (
        <mesh
          key={i}
          ref={el => refs.current[i] = el}
          position={[ic.x, ic.y, ic.z]}
        >
          {ic.shape === 'box'  && <boxGeometry      args={[0.12, 0.12, 0.12]} />}
          {ic.shape === 'oct'  && <octahedronGeometry args={[0.08, 0]} />}
          {ic.shape === 'cone' && <coneGeometry      args={[0.07, 0.14, 6]} />}
          <meshPhysicalMaterial
            color={accent} emissive={accent}
            emissiveIntensity={isActive ? 1.0 : 0.25}
            roughness={0.1} metalness={0.1}
            transmission={0.3} transparent
          />
        </mesh>
      ))}
      {/* Connecting lines (thin boxes) */}
      {icons.map((ic, i) => {
        const next = icons[(i+1) % icons.length]
        const mx = (ic.x + next.x) / 2
        const mz = (ic.z + next.z) / 2
        const dx = next.x - ic.x, dz = next.z - ic.z
        const len = Math.sqrt(dx*dx + dz*dz)
        const angle = Math.atan2(dz, dx)
        return (
          <mesh key={`line-${i}`} position={[mx, 0, mz]}
            rotation={[0, -angle, 0]}>
            <boxGeometry args={[len, 0.006, 0.006]} />
            <meshStandardMaterial color={accent} emissive={accent}
              emissiveIntensity={isActive ? 0.5 : 0.1} transparent opacity={0.5} />
          </mesh>
        )
      })}
    </group>
  )
}

// ── Tower / stack diorama ─────────────────────────────────────
function TowerDiorama({ isActive, accent }) {
  const groupRef = useRef()

  const floors = useMemo(() => Array.from({ length: 5 }, (_, i) => ({
    y:    i * 0.14 - 0.28,
    w:    0.30 - i * 0.04,
    h:    0.1,
    glow: i / 4,
  })), [])

  useFrame(({ clock }) => {
    if (!groupRef.current) return
    const t = clock.getElapsedTime()
    if (isActive) {
      groupRef.current.rotation.y = t * 0.6
    }
  })

  return (
    <Float speed={isActive ? 1.2 : 0.3} floatIntensity={0.04} rotationIntensity={0.03}>
      <group ref={groupRef} scale={0.85}>
        {floors.map((fl, i) => (
          <mesh key={i} position={[0, fl.y, 0]}>
            <boxGeometry args={[fl.w, fl.h - 0.015, fl.w]} />
            <meshPhysicalMaterial
              color={accent} emissive={accent}
              emissiveIntensity={(isActive ? 0.8 : 0.2) * (0.3 + fl.glow * 0.7)}
              roughness={0.15} metalness={0.6}
            />
          </mesh>
        ))}
        {/* Data stream lines */}
        {[0, 1, 2].map(i => (
          <mesh key={`s${i}`} position={[(i-1) * 0.12, 0, 0.14]}>
            <boxGeometry args={[0.01, 0.65, 0.01]} />
            <meshStandardMaterial
              color={accent} emissive={accent}
              emissiveIntensity={isActive ? 1.2 : 0.2}
              transparent opacity={0.6}
            />
          </mesh>
        ))}
      </group>
    </Float>
  )
}

// ── Diorama switcher ──────────────────────────────────────────
export function Diorama({ type, isActive, accent }) {
  switch (type) {
    case 'laptop': return <LaptopDiorama isActive={isActive} accent={accent} />
    case 'prism':  return <PrismDiorama  isActive={isActive} accent={accent} />
    case 'rings':  return <RingsDiorama  isActive={isActive} accent={accent} />
    case 'icons':  return <IconsDiorama  isActive={isActive} accent={accent} />
    case 'tower':  return <TowerDiorama  isActive={isActive} accent={accent} />
    default:       return <PrismDiorama  isActive={isActive} accent={accent} />
  }
}