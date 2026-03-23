// ============================================================
// AboutScene — Stable dark background, smooth scroll both ways
// ============================================================

import { useRef, useMemo, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Stars } from '@react-three/drei'
import * as THREE from 'three'

import { IceTunnel, buildTunnelCurve } from './IceTunnel'
import { EtchedText }                  from './EtchedText'
import { WispCursor }                  from './WispCursor'

// Defined once outside component — stable reference
const BG = new THREE.Color(0x030812)

// ── Sync background every frame — bulletproof ────────────────
function BGSync() {
  const { gl, scene } = useThree()
  // Run once on mount
  useMemo(() => {
    gl.setClearColor(BG, 1)
    scene.background = BG
  }, [gl, scene])
  // Also enforce every frame so nothing can override it
  useFrame(() => {
    if (!scene.background) {
      scene.background = BG
    }
  })
  return null
}

// ── Camera ───────────────────────────────────────────────────
function CameraRig({ progressRef }) {
  const { camera } = useThree()
  const curve      = useMemo(() => buildTunnelCurve(), [])
  const smooth     = useRef(0)

  useFrame(() => {
    const raw = progressRef.current ?? 0
    // Faster lerp so scroll-back feels responsive (0.12 instead of 0.055)
    smooth.current += (raw - smooth.current) * 0.12
    const p = Math.min(Math.max(smooth.current, 0), 0.995)

    const camPt  = curve.getPoint(p)
    const lookPt = curve.getPoint(Math.min(p + 0.02, 1.0))

    // Direct set (no lerp) so camera tracks scroll direction instantly
    camera.position.set(camPt.x, camPt.y + 0.4, camPt.z + 0.5)
    camera.lookAt(lookPt.x, lookPt.y + 0.4, lookPt.z)
  })
  return null
}

// ── Spirit orbs ──────────────────────────────────────────────
function SpiritOrbs() {
  const ref   = useRef()
  const COUNT = 60
  const pos   = useMemo(() => {
    const a = new Float32Array(COUNT * 3)
    for (let i = 0; i < COUNT; i++) {
      a[i*3]   = (Math.random() - 0.5) * 5.5
      a[i*3+1] = (Math.random() - 0.5) * 4.5
      a[i*3+2] = -(Math.random() * 58 + 1)
    }
    return a
  }, [])
  const cols  = useMemo(() => {
    const a = new Float32Array(COUNT * 3)
    for (let i = 0; i < COUNT; i++) {
      const r = Math.random()
      if      (r < 0.33) { a[i*3]=0.55; a[i*3+1]=0.25; a[i*3+2]=0.90 } // violet
      else if (r < 0.66) { a[i*3]=0.15; a[i*3+1]=0.65; a[i*3+2]=0.90 } // cyan
      else               { a[i*3]=0.75; a[i*3+1]=0.70; a[i*3+2]=0.90 } // white-lavender
    }
    return a
  }, [])

  useFrame(({ clock }) => {
    if (!ref.current) return
    const t = clock.getElapsedTime()
    const a = ref.current.geometry.attributes.position.array
    for (let i = 0; i < COUNT; i++) {
      a[i*3]   += Math.sin(t * 0.38 + i * 1.4) * 0.0018
      a[i*3+1] += Math.cos(t * 0.52 + i * 0.8) * 0.0018
    }
    ref.current.geometry.attributes.position.needsUpdate = true
  })

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" array={pos}  count={COUNT} itemSize={3} />
        <bufferAttribute attach="attributes-color"    array={cols} count={COUNT} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial
        vertexColors size={0.055} sizeAttenuation
        transparent opacity={0.70}
        blending={THREE.AdditiveBlending} depthWrite={false}
      />
    </points>
  )
}

// ── Scene ────────────────────────────────────────────────────
function Scene({ progressRef, textGlowRef, whiteoutRef }) {
  const [hoverSegId, setHoverSegId] = useState(null)
  const activeSegs = useRef([])

  useFrame(() => {
    activeSegs.current = []
    textGlowRef.current?.forEach((v, i) => {
      if (v > 0.12) activeSegs.current.push(i)
    })
  })

  return (
    <>
      <BGSync />
      <fog attach="fog" args={['#030812', 14, 68]} />

      {/*
        Lighting — REDUCED intensities so shader doesn't blow out.
        The shader clamps to 0.92 max, so lights just need to
        illuminate walls, not saturate them.
      */}
      {/* Cold Elsa palette — icy blues, no violet */}
      <ambientLight intensity={0.12} color="#203060" />
      {/* Entrance — cold white-cyan */}
      <pointLight color="#a0d8f0" intensity={3.0} position={[0, 1.5,  0]}   distance={18} decay={2} />
      {/* Mid — ice blue */}
      <pointLight color="#50a8e0" intensity={4.5} position={[0, 0,  -18]}   distance={28} decay={2} />
      {/* Deep — deep navy-teal */}
      <pointLight color="#2878c8" intensity={3.5} position={[0, 0,  -38]}   distance={32} decay={2} />
      {/* Side walls — cold teal */}
      <pointLight color="#1a5090" intensity={2.0} position={[-3, 0, -12]}   distance={18} decay={2} />
      <pointLight color="#1a5090" intensity={2.0} position={[ 3, 0, -12]}   distance={18} decay={2} />
      {/* Floor — dark navy uplight */}
      <pointLight color="#0a2850" intensity={1.8} position={[0, -3,  -28]}  distance={24} decay={2} />

      <CameraRig progressRef={progressRef} />

      <IceTunnel
        scrollProgress={progressRef.current ?? 0}
        textGlowValues={textGlowRef.current}
        whiteout={whiteoutRef.current ?? 0}
      />

      <EtchedText
        activeSegments={activeSegs.current}
        onSegmentHover={setHoverSegId}
      />

      <SpiritOrbs />
      <Stars radius={90} depth={40} count={1200} factor={2.5} saturation={0.6} fade speed={0.4} />
      <WispCursor isHovering={hoverSegId !== null} />
    </>
  )
}

// ── Canvas ───────────────────────────────────────────────────
export function AboutScene({ progressRef, textGlowRef, whiteoutRef, onWhiteout }) {
  return (
    <Canvas
      camera={{ position: [0, 0.4, 2], fov: 72, near: 0.1, far: 130 }}
      gl={{
        antialias:        true,
        alpha:            false,
        powerPreference:  'high-performance',
        // ACESFilmic with low exposure darkens output — prevents blowout
        toneMapping:          THREE.ACESFilmicToneMapping,
        toneMappingExposure:  0.55,
        outputColorSpace:     THREE.SRGBColorSpace,
      }}
      onCreated={({ gl, scene }) => {
        gl.setClearColor(BG, 1)
        scene.background = BG.clone()
      }}
      dpr={[1, 1.5]}          // cap at 1.5 for perf
      style={{
        position: 'absolute',
        top: 0, left: 0,
        width: '100%', height: '100%',
        display: 'block',
        background: '#080614',  // CSS fallback before canvas paints
      }}
    >
      <Scene
        progressRef={progressRef}
        textGlowRef={textGlowRef}
        whiteoutRef={whiteoutRef}
        onWhiteout={onWhiteout}
      />
    </Canvas>
  )
}