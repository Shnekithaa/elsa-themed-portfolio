// ============================================================
// Olaf3D — Reference-accurate procedural Olaf
// Based on Frozen 2 design: pure white 3-ball snowman,
// big oval carrot nose, round pebble eyes/mouth/buttons,
// thin stick arms, 3 hair spikes, tiny stick teeth
// ============================================================
import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

export function Olaf3D({ position = [-4.0, -0.5, 1.8] }) {
  const groupRef = useRef()
  const armLRef  = useRef()
  const armRRef  = useRef()
  const phase    = useMemo(() => Math.random() * Math.PI * 2, [])

  useFrame(({ clock }) => {
    if (!groupRef.current) return
    const t = clock.getElapsedTime()
    groupRef.current.position.y = position[1] + Math.sin(t * 0.55 + phase) * 0.06
    groupRef.current.rotation.y = Math.sin(t * 0.28 + phase) * 0.07 + 0.15
    if (armLRef.current) armLRef.current.rotation.z = Math.sin(t * 0.9) * 0.18 - 1.0
    if (armRRef.current) armRRef.current.rotation.z = -Math.sin(t * 0.9 + 1.2) * 0.22 + 1.2
  })

  // Pure snow white with subtle ice-blue SSS
  const snow = (emissiveInt = 0.06) => ({
    color: '#f0fbff',
    emissive: '#1a5070',
    emissiveIntensity: emissiveInt,
    roughness: 0.45,
    metalness: 0.0,
  })

  const pebble = {
    color: '#0c1118',
    emissive: '#000000',
    roughness: 0.92,
    metalness: 0.02,
  }

  return (
    <group ref={groupRef} position={position} scale={0.82}>

      {/* ════ BOTTOM BALL — largest ════ */}
      <mesh castShadow receiveShadow>
        <sphereGeometry args={[0.60, 36, 26]} />
        <meshStandardMaterial {...snow(0.05)} />
      </mesh>
      {/* subtle underside shadow */}
      <mesh position={[0, -0.28, 0]} scale={[1, 0.35, 1]}>
        <sphereGeometry args={[0.58, 18, 12]} />
        <meshStandardMaterial color="#8ab8d0" transparent opacity={0.18} depthWrite={false} />
      </mesh>

      {/* ════ MIDDLE BALL ════ */}
      <mesh position={[0, 0.90, 0]} castShadow>
        <sphereGeometry args={[0.46, 34, 24]} />
        <meshStandardMaterial {...snow(0.06)} />
      </mesh>

      {/* ════ TORSO BUTTONS — 3 dark pebbles ════ */}
      {[1.02, 0.88, 0.72].map((y, i) => (
        <mesh key={i} position={[0.01, y, 0.44]}>
          <sphereGeometry args={[0.052, 14, 11]} />
          <meshStandardMaterial {...pebble} />
        </mesh>
      ))}

      {/* ════ SCARF — classic Olaf red ════ */}
      <mesh position={[0, 1.34, 0]} rotation={[0.04, 0, 0]}>
        <torusGeometry args={[0.42, 0.062, 14, 48]} />
        <meshStandardMaterial color="#d42020" emissive="#6a0808" emissiveIntensity={0.3} roughness={0.80} />
      </mesh>
      {/* scarf loose end hanging down-left */}
      <mesh position={[-0.28, 1.20, 0.25]} rotation={[0.5, 0.25, 0.6]}>
        <capsuleGeometry args={[0.050, 0.26, 7, 12]} />
        <meshStandardMaterial color="#d42020" emissive="#6a0808" emissiveIntensity={0.28} roughness={0.80} />
      </mesh>
      <mesh position={[-0.20, 1.04, 0.28]} rotation={[0.65, 0.15, 0.35]}>
        <capsuleGeometry args={[0.040, 0.16, 6, 10]} />
        <meshStandardMaterial color="#b81818" emissive="#580808" emissiveIntensity={0.28} roughness={0.80} />
      </mesh>

      {/* ════ STICK ARMS ════ */}
      {/* Left arm — raised and waving */}
      <group ref={armLRef} position={[-0.50, 0.94, 0.05]} rotation={[0.1, 0, -1.0]}>
        <mesh>
          <capsuleGeometry args={[0.022, 0.62, 5, 8]} />
          <meshStandardMaterial color="#3a1e08" roughness={0.97} />
        </mesh>
        {/* 2 small branches near end */}
        <mesh position={[0, 0.26, 0]} rotation={[0, 0,  0.68]}>
          <capsuleGeometry args={[0.015, 0.18, 4, 6]} />
          <meshStandardMaterial color="#3a1e08" roughness={0.97} />
        </mesh>
        <mesh position={[0, 0.26, 0]} rotation={[0, 0, -0.48]}>
          <capsuleGeometry args={[0.013, 0.14, 4, 6]} />
          <meshStandardMaterial color="#3a1e08" roughness={0.97} />
        </mesh>
        <mesh position={[0, 0.14, 0]} rotation={[0.3, 0, 0.28]}>
          <capsuleGeometry args={[0.012, 0.12, 4, 6]} />
          <meshStandardMaterial color="#4a2810" roughness={0.97} />
        </mesh>
      </group>
      {/* Right arm — outstretched */}
      <group ref={armRRef} position={[0.50, 0.94, 0.05]} rotation={[0.1, 0, 1.2]}>
        <mesh>
          <capsuleGeometry args={[0.022, 0.62, 5, 8]} />
          <meshStandardMaterial color="#3a1e08" roughness={0.97} />
        </mesh>
        <mesh position={[0, 0.26, 0]} rotation={[0, 0, -0.68]}>
          <capsuleGeometry args={[0.015, 0.18, 4, 6]} />
          <meshStandardMaterial color="#3a1e08" roughness={0.97} />
        </mesh>
        <mesh position={[0, 0.26, 0]} rotation={[0, 0, 0.48]}>
          <capsuleGeometry args={[0.013, 0.14, 4, 6]} />
          <meshStandardMaterial color="#3a1e08" roughness={0.97} />
        </mesh>
      </group>

      {/* ════ HEAD ════ */}
      <mesh position={[0, 1.78, 0]} castShadow>
        <sphereGeometry args={[0.40, 36, 28]} />
        <meshStandardMaterial {...snow(0.08)} />
      </mesh>

      {/* ════ EYES — large round, ref shows them oval/big ════ */}
      {/* Left eye */}
      <group position={[-0.148, 1.86, 0.34]}>
        <mesh>
          <sphereGeometry args={[0.088, 16, 13]} />
          <meshStandardMaterial color="#ffffff" roughness={0.25} />
        </mesh>
        <mesh position={[0, 0, 0.052]}>
          <sphereGeometry args={[0.060, 13, 11]} />
          <meshStandardMaterial color="#1a2840" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0, 0.076]}>
          <sphereGeometry args={[0.036, 11, 9]} />
          <meshStandardMaterial {...pebble} />
        </mesh>
        {/* large eye shine — ref shows this very prominently */}
        <mesh position={[0.028, 0.028, 0.092]}>
          <sphereGeometry args={[0.020, 8, 7]} />
          <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={3.0} />
        </mesh>
        <mesh position={[-0.012, 0.008, 0.088]}>
          <sphereGeometry args={[0.011, 7, 6]} />
          <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={2.0} />
        </mesh>
      </group>
      {/* Right eye */}
      <group position={[0.148, 1.86, 0.34]}>
        <mesh>
          <sphereGeometry args={[0.088, 16, 13]} />
          <meshStandardMaterial color="#ffffff" roughness={0.25} />
        </mesh>
        <mesh position={[0, 0, 0.052]}>
          <sphereGeometry args={[0.060, 13, 11]} />
          <meshStandardMaterial color="#1a2840" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0, 0.076]}>
          <sphereGeometry args={[0.036, 11, 9]} />
          <meshStandardMaterial {...pebble} />
        </mesh>
        <mesh position={[0.028, 0.028, 0.092]}>
          <sphereGeometry args={[0.020, 8, 7]} />
          <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={3.0} />
        </mesh>
      </group>

      {/* ════ EYELASHES — ref shows thick upper lashes ════ */}
      {[[-0.148, 1.944, 0.36], [0.148, 1.944, 0.36]].map(([x, y, z], ei) =>
        [-0.055, -0.015, 0.025, 0.065].map((lx, li) => (
          <mesh key={`l${ei}${li}`} position={[x + lx * (ei === 0 ? 1 : -1), y, z]}
            rotation={[0.28, 0, (ei === 0 ? lx : -lx) * 6]}>
            <capsuleGeometry args={[0.007, li === 0 || li === 3 ? 0.040 : 0.052, 3, 4]} />
            <meshStandardMaterial color="#101018" roughness={0.9} />
          </mesh>
        ))
      )}

      {/* ════ CARROT NOSE — BIG, prominent, ref shows it large ════ */}
      <group position={[0, 1.78, 0.40]} rotation={[-Math.PI / 2, 0, 0]}>
        <mesh>
          <coneGeometry args={[0.060, 0.34, 14]} />
          <meshStandardMaterial color="#ff6200" emissive="#cc2800" emissiveIntensity={0.35} roughness={0.50} />
        </mesh>
        {/* carrot ridges for realism */}
        {[0.04, 0.10, 0.17, 0.24].map((y, i) => (
          <mesh key={i} position={[0, y, 0]}>
            <torusGeometry args={[0.055 - i * 0.010, 0.009, 7, 18]} />
            <meshStandardMaterial color="#e05500" roughness={0.65} />
          </mesh>
        ))}
      </group>

      {/* ════ MOUTH — pebble arc, ref shows open happy smile ════ */}
      {[
        [-0.100, 1.655, 0.340],
        [-0.065, 1.634, 0.364],
        [-0.022, 1.625, 0.374],
        [ 0.022, 1.625, 0.374],
        [ 0.065, 1.634, 0.364],
        [ 0.100, 1.655, 0.340],
      ].map((p, i) => (
        <mesh key={i} position={p}>
          <sphereGeometry args={[0.026, 10, 8]} />
          <meshStandardMaterial {...pebble} />
        </mesh>
      ))}
      {/* teeth — ref shows 2 little white teeth */}
      <mesh position={[-0.022, 1.628, 0.370]}>
        <boxGeometry args={[0.030, 0.028, 0.012]} />
        <meshStandardMaterial color="#f8ffff" roughness={0.3} />
      </mesh>
      <mesh position={[ 0.022, 1.628, 0.370]}>
        <boxGeometry args={[0.030, 0.028, 0.012]} />
        <meshStandardMaterial color="#f8ffff" roughness={0.3} />
      </mesh>

      {/* ════ HAIR — 3 uneven spikes on top ════ */}
      {[
        { p: [ 0.00, 2.18, 0.10], r: [0.22, 0, 0],    h: 0.22, rBase: 0.032 },
        { p: [-0.12, 2.15, 0.04], r: [0.12, 0, -0.38], h: 0.17, rBase: 0.026 },
        { p: [ 0.12, 2.15, 0.04], r: [0.12, 0,  0.38], h: 0.17, rBase: 0.026 },
      ].map((s, i) => (
        <mesh key={i} position={s.p} rotation={s.r}>
          <coneGeometry args={[s.rBase, s.h, 9]} />
          <meshStandardMaterial {...snow(0.06)} />
        </mesh>
      ))}

      {/* ════ FEET — two small snow lumps ════ */}
      <mesh position={[-0.22, -0.55, 0.08]}>
        <sphereGeometry args={[0.20, 18, 13]} />
        <meshStandardMaterial {...snow(0.04)} />
      </mesh>
      <mesh position={[ 0.22, -0.55, 0.08]}>
        <sphereGeometry args={[0.20, 18, 13]} />
        <meshStandardMaterial {...snow(0.04)} />
      </mesh>
      {/* foot shadow discs */}
      {[[-0.22, -0.72, 0.08],[0.22, -0.72, 0.08]].map((p, i) => (
        <mesh key={i} position={p} rotation={[Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.18, 14]} />
          <meshStandardMaterial color="#003355" transparent opacity={0.22} depthWrite={false} />
        </mesh>
      ))}

      {/* ════ ICY AURA — subtle glow ════ */}
      <mesh position={[0, 0.9, 0]}>
        <sphereGeometry args={[1.18, 14, 10]} />
        <meshStandardMaterial color="#a0e8ff" transparent opacity={0.038}
          side={THREE.BackSide} depthWrite={false} />
      </mesh>

      <pointLight position={[0, 1.8, 0.7]} color="#b0eeff" intensity={0.9} distance={3.5} decay={2} />
    </group>
  )
}