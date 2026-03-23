// ============================================================
// HeroScene — R3F Canvas scene
// ============================================================

import { Canvas } from '@react-three/fiber'
import { Suspense } from 'react'
import { DarkSea }       from '../Water/DarkSea'
import { NokkFlowField } from '../Particles/NokkFlowField'
import { OlafFlurries }  from '../Particles/OlafFlurries'
import { SnowflakeCursor } from '../Cursor/SnowflakeCursor'
import { Olaf3D }        from '../Characters/Olaf3D'
import { Sven3D }        from '../Characters/Sven3D'

export function HeroScene({ mouseRef, velocityRef, clicksRef, springX, springY }) {
  return (
    <Canvas
      camera={{ position: [0, 2.5, 7], fov: 55, near: 0.1, far: 100 }}
      gl={{
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
        toneMapping: 3,
        toneMappingExposure: 1.1,
      }}
      shadows
      dpr={[1, 2]}
      style={{
        position: 'absolute',
        top: 0, left: 0,
        width: '100%',
        height: '100%',
        display: 'block',
      }}
    >
      {/* ── Global lighting ── */}
      <ambientLight intensity={0.18} color="#a8d8ee" />

      {/* Key light — cool from above-left */}
      <directionalLight
        color="#c8eeff"
        intensity={1.2}
        position={[3, 8, 4]}
        castShadow
        shadow-mapSize={[1024, 1024]}
      />

      {/* Fill light — warm from right for Sven */}
      <directionalLight color="#ffe0a0" intensity={0.4} position={[6, 2, 3]} />

      {/* Rim / back light — cyan for Frozen feel */}
      <directionalLight color="#29b6f6" intensity={0.5} position={[-5, 3, -4]} />

      {/* Under-glow from the Dark Sea */}
      <pointLight color="#004e92" intensity={3.5} position={[0, -3, 0]} distance={14} decay={2} />

      {/* Atmospheric fill */}
      <pointLight color="#29b6f6" intensity={1.8} position={[-4, 3, 2]} distance={18} decay={2} />

      <fog attach="fog" args={['#000e30', 14, 38]} />

      <Suspense fallback={null}>
        {/* Water */}
        <DarkSea mouseRef={mouseRef} clicksRef={clicksRef} />

        {/* Particle effects */}
        <NokkFlowField mouseRef={mouseRef} />
        <OlafFlurries mouseVelocityRef={velocityRef} />

        {/* 3D Characters — flanking the title card */}
        {/* <Olaf3D position={[-4.0, -0.5, 1.8]} /> */}
        <Sven3D position={[ 4.2, -0.8, 1.4]} />

        {/* Custom cursor */}
        <SnowflakeCursor springX={springX} springY={springY} />
      </Suspense>
    </Canvas>
  )
}