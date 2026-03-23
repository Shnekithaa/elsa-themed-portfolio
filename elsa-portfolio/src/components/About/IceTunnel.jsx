// ============================================================
// IceTunnel — Ahtohallan Memory Tunnel
// ============================================================

import { useRef, useMemo } from 'react'
import { useFrame }         from '@react-three/fiber'
import * as THREE           from 'three'

import tunnelVert from '../../shaders/iceTunnel.vert.glsl'
import tunnelFrag from '../../shaders/iceTunnel.frag.glsl'

export function buildTunnelCurve() {
  return new THREE.CatmullRomCurve3([
    new THREE.Vector3( 0.0,  0.0,   0),
    new THREE.Vector3( 0.8,  0.3, -10),
    new THREE.Vector3(-0.6, -0.2, -20),
    new THREE.Vector3( 0.4,  0.4, -30),
    new THREE.Vector3(-0.3, -0.1, -40),
    new THREE.Vector3( 0.2,  0.2, -50),
    new THREE.Vector3( 0.0,  0.0, -60),
  ], false, 'catmullrom', 0.5)
}

// ── Ice spike as its own component (no hook inside loop) ────
function IceSpike({ position, rotation, height, baseR, opacity, emissiveColor }) {
  const geo = useMemo(() => new THREE.ConeGeometry(baseR, height, 7, 1), [baseR, height])
  return (
    <mesh position={position} rotation={rotation} geometry={geo}>
      <meshStandardMaterial
        color="#a8d8f0"
        emissive={emissiveColor}
        emissiveIntensity={0.45}
        roughness={0.12}
        metalness={0.05}
        transparent
        opacity={opacity}
      />
    </mesh>
  )
}

export function IceTunnel({ scrollProgress = 0, textGlowValues, whiteout = 0 }) {
  const wallRef      = useRef()
  const innerRef     = useRef()
  const particleRef  = useRef()

  const curve = useMemo(() => buildTunnelCurve(), [])

  // ── Shader uniforms ──────────────────────────────────────
  const uniforms = useMemo(() => ({
    uTime:     { value: 0 },
    uScroll:   { value: 0 },
    uCamPos:   { value: new THREE.Vector3() },
    uTextGlow: { value: new Float32Array(6) },
    uTextUV:   {
      value: [
        new THREE.Vector2(0.5, 0.10),
        new THREE.Vector2(0.5, 0.24),
        new THREE.Vector2(0.5, 0.38),
        new THREE.Vector2(0.5, 0.52),
        new THREE.Vector2(0.5, 0.66),
        new THREE.Vector2(0.5, 0.80),
      ],
    },
    uWhiteout: { value: 0 },
  }), [])

  // ── Tube geometries ──────────────────────────────────────
  const tubeGeo  = useMemo(() => new THREE.TubeGeometry(curve, 200, 3.2, 24, false), [curve])
  const innerGeo = useMemo(() => new THREE.TubeGeometry(curve, 120, 2.8, 18, false), [curve])

  // ── Particle positions ───────────────────────────────────
  const PARTICLE_COUNT = 700
  const particlePos = useMemo(() => {
    const arr = new Float32Array(PARTICLE_COUNT * 3)
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const t   = i / PARTICLE_COUNT
      const pt  = curve.getPoint(t)
      const ang = Math.random() * Math.PI * 2
      const r   = Math.random() * 2.6
      arr[i*3]   = pt.x + Math.cos(ang) * r
      arr[i*3+1] = pt.y + Math.sin(ang) * r
      arr[i*3+2] = pt.z
    }
    return arr
  }, [curve])

  // Particle colours — violet/cyan/white mix
  const particleColors = useMemo(() => {
    const arr = new Float32Array(PARTICLE_COUNT * 3)
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const r = Math.random()
      if      (r < 0.35) { arr[i*3]=0.45; arr[i*3+1]=0.75; arr[i*3+2]=1.00 } // ice-cyan
      else if (r < 0.65) { arr[i*3]=0.70; arr[i*3+1]=0.90; arr[i*3+2]=1.00 } // bright cyan
      else               { arr[i*3]=0.85; arr[i*3+1]=0.95; arr[i*3+2]=1.00 } // ice white
    }
    return arr
  }, [])

  // ── Spikes data ──────────────────────────────────────────
  const spikes = useMemo(() => {
    const arr = []
    // Emissive colors to alternate
    const emissives = ['#1a5090', '#0e6ba8', '#1565c0', '#0288d1', '#01579b']
    for (let i = 0; i < 55; i++) {
      const t    = (i / 55) * 0.94 + 0.02
      const pt   = curve.getPoint(t)
      const side = Math.random() > 0.5 ? 1 : -1
      const top  = Math.random() > 0.5
      arr.push({
        position: [
          pt.x + (top ? (Math.random() - 0.5) * 1.2 : side * (2.0 + Math.random() * 0.8)),
          pt.y + (top ? (2.8 + Math.random() * 0.4) : -(2.8 + Math.random() * 0.4)),
          pt.z + (Math.random() - 0.5) * 1.0,
        ],
        rotation: [
          top ? Math.PI : 0,
          Math.random() * 0.4,
          (Math.random() - 0.5) * 0.5,
        ],
        height:       0.5 + Math.random() * 2.0,
        baseR:        0.05 + Math.random() * 0.16,
        opacity:      0.55 + Math.random() * 0.40,
        emissiveColor: emissives[i % emissives.length],
      })
    }
    return arr
  }, [curve])

  useFrame(({ clock, camera }) => {
    const t = clock.getElapsedTime()
    uniforms.uTime.value   = t
    uniforms.uScroll.value = scrollProgress
    uniforms.uCamPos.value.copy(camera.position)

    if (textGlowValues) {
      for (let i = 0; i < 6; i++) {
        uniforms.uTextGlow.value[i] = textGlowValues[i] ?? 0
      }
    }
    uniforms.uWhiteout.value = whiteout

    // Drift particles
    if (particleRef.current) {
      const arr = particleRef.current.geometry.attributes.position.array
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        arr[i*3+1] += Math.sin(t * 0.4  + i)       * 0.00018
        arr[i*3]   += Math.cos(t * 0.3  + i * 0.7) * 0.00010
      }
      particleRef.current.geometry.attributes.position.needsUpdate = true
    }
  })

  return (
    <group>

      {/* ── OUTER WALL — custom ice shader ──────────────── */}
      <mesh ref={wallRef} geometry={tubeGeo}>
        <shaderMaterial
          vertexShader={tunnelVert}
          fragmentShader={tunnelFrag}
          uniforms={uniforms}
          side={THREE.BackSide}
          transparent
          depthWrite={false}
        />
      </mesh>

      {/* ── INNER LAYER — glowing standard material ──────── */}
      <mesh ref={innerRef} geometry={innerGeo}>
        <meshStandardMaterial
          color="#041020"
          emissive="#0a2a5a"
          emissiveIntensity={0.18}
          roughness={0.15}
          metalness={0.0}
          transparent
          opacity={0.30}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>

      {/* ── ICE SPIKES ───────────────────────────────────── */}
      {spikes.map((s, i) => <IceSpike key={i} {...s} />)}

      {/* ── CRYSTAL DUST ─────────────────────────────────── */}
      <points ref={particleRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            array={particlePos}
            count={PARTICLE_COUNT}
            itemSize={3}
          />
          <bufferAttribute
            attach="attributes-color"
            array={particleColors}
            count={PARTICLE_COUNT}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          vertexColors
          size={0.022}
          sizeAttenuation
          transparent
          opacity={0.60}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>

      {/* ── FLOOR GLOW ───────────────────────────────────── */}
      <mesh position={[0, -3.0, -30]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[8, 65]} />
        <meshBasicMaterial
          color="#0a3060"
          transparent
          opacity={0.12}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

    </group>
  )
}