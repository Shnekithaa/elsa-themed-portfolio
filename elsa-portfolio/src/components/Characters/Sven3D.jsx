// ============================================================
// Sven3D — Reference-accurate procedural Sven
// Ref: tall reindeer, dark brown fur with lighter belly/face,
// massive branching antlers, leather harness, ice-skate hooves,
// big round happy eyes, giant red nose, open joyful mouth
// ============================================================
import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

export function Sven3D({ position = [4.2, -0.8, 1.4], rotation = [0, 0, 0] }) {
  const groupRef = useRef()
  const headRef  = useRef()
  const tailRef  = useRef()
  const legFLRef = useRef()
  const legFRRef = useRef()
  const legBLRef = useRef()
  const legBRRef = useRef()
  const phase    = useMemo(() => Math.random() * Math.PI * 2, [])

  useFrame(({ clock }) => {
    if (!groupRef.current) return
    const t = clock.getElapsedTime()
    groupRef.current.position.y = position[1] + Math.sin(t * 0.48 + phase) * 0.055
    groupRef.current.rotation.x = rotation[0]
    groupRef.current.rotation.y = rotation[1] + Math.sin(t * 0.28 + phase) * 0.08
    groupRef.current.rotation.z = rotation[2] + Math.sin(t * 0.32) * 0.03
    if (headRef.current) {
      headRef.current.rotation.x = Math.sin(t * 0.70 + phase) * 0.08
      headRef.current.rotation.y = Math.sin(t * 0.38 + phase) * 0.10
    }
    if (tailRef.current) tailRef.current.rotation.y = Math.sin(t * 2.4) * 0.42
    // subtle breathing — only on y to avoid fighting rotation prop
    const breathe = 1 + Math.sin(t * 0.9) * 0.010
    groupRef.current.scale.y = breathe
    const legSwing = Math.sin(t * 1.3) * 0.055
    if (legFLRef.current) legFLRef.current.rotation.x =  legSwing
    if (legFRRef.current) legFRRef.current.rotation.x = -legSwing * 0.8
    if (legBLRef.current) legBLRef.current.rotation.x = -legSwing
    if (legBRRef.current) legBRRef.current.rotation.x =  legSwing * 0.8
  })

  // Ref shows: dark taupe-brown body, lighter warm tan face/belly
  const furDark   = { color: '#6b4423', emissive: '#1e0a00', emissiveIntensity: 0.10, roughness: 0.88, metalness: 0.0 }
  const furMid    = { color: '#8a5c30', emissive: '#280e00', emissiveIntensity: 0.09, roughness: 0.86, metalness: 0.0 }
  const furLight  = { color: '#c49060', emissive: '#402010', emissiveIntensity: 0.08, roughness: 0.82, metalness: 0.0 }
  const furBelly  = { color: '#d8b080', emissive: '#502810', emissiveIntensity: 0.07, roughness: 0.78, metalness: 0.0 }
  const furFace   = { color: '#b07840', emissive: '#3a1800', emissiveIntensity: 0.09, roughness: 0.80, metalness: 0.0 }
  const antler    = { color: '#7a5020', emissive: '#200800', emissiveIntensity: 0.06, roughness: 0.93 }
  const leatherMat= { color: '#3a2010', emissive: '#100400', emissiveIntensity: 0.08, roughness: 0.92 }
  const hoofMat   = { color: '#141008', roughness: 0.96, metalness: 0.06 }
  const noseMat   = { color: '#e02828', emissive: '#aa0808', emissiveIntensity: 0.55, roughness: 0.45 }
  const eyeWhite  = { color: '#f2f8f2', roughness: 0.28 }

  // Reusable leg with upper/lower + hoof + skate blade
  const Leg = ({ lref, pos, rotX = 0 }) => (
    <group ref={lref} position={pos}>
      {/* upper leg */}
      <mesh rotation={[rotX, 0, 0]} castShadow>
        <capsuleGeometry args={[0.108, 0.46, 7, 12]} />
        <meshStandardMaterial {...furMid} />
      </mesh>
      {/* lower leg — narrower, slightly forward */}
      <mesh position={[0, -0.38, 0.04]}>
        <capsuleGeometry args={[0.082, 0.40, 6, 10]} />
        <meshStandardMaterial {...furDark} />
      </mesh>
      {/* pastern joint */}
      <mesh position={[0, -0.66, 0.06]}>
        <sphereGeometry args={[0.092, 14, 10]} />
        <meshStandardMaterial {...furDark} />
      </mesh>
      {/* hoof — split-hoof look */}
      <mesh position={[-0.04, -0.78, 0.06]}>
        <sphereGeometry args={[0.072, 12, 9]} />
        <meshStandardMaterial {...hoofMat} />
      </mesh>
      <mesh position={[0.04, -0.78, 0.06]}>
        <sphereGeometry args={[0.072, 12, 9]} />
        <meshStandardMaterial {...hoofMat} />
      </mesh>
      {/* ICE SKATE BLADE — ref clearly shows these */}
      <mesh position={[0, -0.88, 0.06]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.012, 0.012, 0.30, 8]} />
        <meshStandardMaterial color="#c8e8f8" emissive="#80c8ff" emissiveIntensity={0.4}
          metalness={0.95} roughness={0.08} />
      </mesh>
      {/* blade glow */}
      <pointLight position={[0, -0.88, 0.06]} color="#88ccff" intensity={0.3} distance={1.0} decay={2} />
    </group>
  )

  // Antler branch helper
  const AntlerBranch = ({ pos, rot, len, r = 0.028 }) => (
    <mesh position={pos} rotation={rot}>
      <capsuleGeometry args={[r, len, 5, 8]} />
      <meshStandardMaterial {...antler} />
    </mesh>
  )

  return (
    <group ref={groupRef} position={position} scale={0.95}>

      {/* ════ BODY — ref shows stocky, powerful torso ════ */}
      {/* Main body */}
      <mesh scale={[1.0, 0.76, 1.46]} castShadow>
        <sphereGeometry args={[0.80, 36, 24]} />
        <meshStandardMaterial {...furDark} />
      </mesh>
      {/* Belly — lighter patch on underside */}
      <mesh position={[0, -0.22, 0.48]} scale={[0.68, 0.48, 0.60]}>
        <sphereGeometry args={[0.80, 24, 16]} />
        <meshStandardMaterial {...furBelly} />
      </mesh>
      {/* Back ridge — darker */}
      <mesh position={[0, 0.30, -0.30]} scale={[0.32, 0.20, 1.20]}>
        <sphereGeometry args={[0.80, 18, 12]} />
        <meshStandardMaterial {...furMid} color="#4a2e14" />
      </mesh>
      {/* Rump — bigger at back */}
      <mesh position={[0, -0.05, -0.72]} scale={[0.90, 0.82, 0.88]}>
        <sphereGeometry args={[0.72, 28, 20]} />
        <meshStandardMaterial {...furDark} />
      </mesh>
      {/* Chest puff — lighter fur at front */}
      <mesh position={[0, 0.02, 0.72]} scale={[0.60, 0.62, 0.42]}>
        <sphereGeometry args={[0.72, 22, 16]} />
        <meshStandardMaterial {...furLight} />
      </mesh>

      {/* ════ NECK ════ */}
      <mesh position={[0, 0.42, 0.72]} rotation={[0.62, 0, 0]}>
        <capsuleGeometry args={[0.26, 0.50, 9, 16]} />
        <meshStandardMaterial {...furMid} />
      </mesh>
      {/* Neck front — lighter */}
      <mesh position={[0, 0.56, 0.86]} rotation={[0.62, 0, 0]} scale={[0.8, 1, 0.5]}>
        <capsuleGeometry args={[0.22, 0.40, 7, 12]} />
        <meshStandardMaterial {...furLight} />
      </mesh>
      {/* Mane along back of neck */}
      {[-0.06, 0, 0.06].map((x, i) => (
        <mesh key={i} position={[x, 0.60, 0.56]} rotation={[0.4, 0, x * 3]}>
          <capsuleGeometry args={[0.038, 0.36, 4, 7]} />
          <meshStandardMaterial color="#2e1404" roughness={0.97} />
        </mesh>
      ))}

      {/* ════ HARNESS — ref shows prominent leather straps ════ */}
      {/* main chest band */}
      <mesh position={[0, 0.10, 0.50]} rotation={[0.08, 0, 0]}>
        <torusGeometry args={[0.62, 0.028, 10, 48]} />
        <meshStandardMaterial {...leatherMat} />
      </mesh>
      {/* girth band - middle */}
      <mesh position={[0, 0.02, 0.10]} rotation={[0.02, 0, 0]}>
        <torusGeometry args={[0.66, 0.024, 10, 48]} />
        <meshStandardMaterial {...leatherMat} />
      </mesh>
      {/* vertical strap connecting them */}
      <mesh position={[0, 0.06, 0.62]} rotation={[0.35, 0, 0]}>
        <capsuleGeometry args={[0.022, 0.62, 5, 9]} />
        <meshStandardMaterial {...leatherMat} />
      </mesh>
      {/* side straps */}
      {[-1, 1].map((s, i) => (
        <mesh key={i} position={[s * 0.60, 0.06, 0.20]} rotation={[0.1, 0, s * 0.18]}>
          <capsuleGeometry args={[0.020, 0.44, 5, 8]} />
          <meshStandardMaterial {...leatherMat} />
        </mesh>
      ))}
      {/* buckles */}
      {[[-0.62, 0.10, 0.52], [0.62, 0.10, 0.52]].map((p, i) => (
        <mesh key={i} position={p}>
          <boxGeometry args={[0.048, 0.036, 0.020]} />
          <meshStandardMaterial color="#8a6020" metalness={0.7} roughness={0.3} />
        </mesh>
      ))}

      {/* ════ LEGS ════ */}
      <Leg lref={legFLRef} pos={[-0.32, -0.56,  0.44]} />
      <Leg lref={legFRRef} pos={[ 0.32, -0.56,  0.44]} />
      <Leg lref={legBLRef} pos={[-0.30, -0.54, -0.56]} />
      <Leg lref={legBRRef} pos={[ 0.30, -0.54, -0.56]} />

      {/* ════ TAIL ════ */}
      <group ref={tailRef} position={[0, 0.22, -1.10]}>
        <mesh rotation={[0.6, 0, 0]}>
          <sphereGeometry args={[0.14, 14, 11]} />
          <meshStandardMaterial color="#e8f4ff" roughness={0.50}
            emissive="#1a3860" emissiveIntensity={0.08} />
        </mesh>
        {[[-0.05, 0.08, 0.04],[0.05, 0.08, 0.04],[0, 0.12, 0],[0, 0.04, 0.06]].map((p, i) => (
          <mesh key={i} position={p}>
            <sphereGeometry args={[0.09, 10, 8]} />
            <meshStandardMaterial color="#f0f8ff" roughness={0.52}
              transparent opacity={0.90} />
          </mesh>
        ))}
      </group>

      {/* ════ HEAD ════ */}
      <group ref={headRef} position={[0, 0.92, 1.04]}>

        {/* Skull — ref shows large, blocky head */}
        <mesh castShadow>
          <sphereGeometry args={[0.40, 32, 24]} />
          <meshStandardMaterial {...furMid} />
        </mesh>
        {/* forehead bump / brow ridge */}
        <mesh position={[0, 0.26, 0.12]} scale={[0.80, 0.55, 0.72]}>
          <sphereGeometry args={[0.38, 22, 16]} />
          <meshStandardMaterial {...furDark} />
        </mesh>
        {/* Snout — ref shows elongated forward significantly */}
        <mesh position={[0, -0.08, 0.34]} scale={[0.92, 0.80, 1.20]}>
          <sphereGeometry args={[0.32, 26, 18]} />
          <meshStandardMaterial {...furFace} />
        </mesh>
        {/* Muzzle pad — lighter */}
        <mesh position={[0, -0.12, 0.56]} scale={[0.88, 0.72, 0.56]}>
          <sphereGeometry args={[0.30, 22, 16]} />
          <meshStandardMaterial {...furBelly} />
        </mesh>
        {/* Lower jaw — ref shows open mouth */}
        <mesh position={[0, -0.28, 0.46]} rotation={[0.25, 0, 0]} scale={[0.85, 0.60, 0.90]}>
          <sphereGeometry args={[0.28, 22, 14]} />
          <meshStandardMaterial {...furFace} />
        </mesh>

        {/* ── OPEN MOUTH interior ── */}
        <mesh position={[0, -0.22, 0.62]} rotation={[0.20, 0, 0]}>
          <sphereGeometry args={[0.14, 16, 12]} />
          <meshStandardMaterial color="#8a1818" roughness={0.85} />
        </mesh>
        {/* tongue */}
        <mesh position={[0, -0.30, 0.64]} rotation={[0.15, 0, 0]} scale={[0.8, 0.5, 1]}>
          <sphereGeometry args={[0.12, 14, 10]} />
          <meshStandardMaterial color="#e03040" emissive="#880010" emissiveIntensity={0.25} roughness={0.70} />
        </mesh>
        {/* upper teeth row */}
        {[-0.065, -0.022, 0.022, 0.065].map((tx, i) => (
          <mesh key={i} position={[tx, -0.10, 0.68]} rotation={[0.2, 0, 0]}>
            <boxGeometry args={[0.030, 0.038, 0.018]} />
            <meshStandardMaterial color="#f5f8f0" roughness={0.28} />
          </mesh>
        ))}

        {/* ── EYES — ref shows large, very expressive ── */}
        {[[-0.24, 0.12, 0.26], [0.24, 0.12, 0.26]].map(([ex, ey, ez], ei) => (
          <group key={ei} position={[ex, ey, ez]}>
            {/* white */}
            <mesh>
              <sphereGeometry args={[0.100, 17, 14]} />
              <meshStandardMaterial {...eyeWhite} />
            </mesh>
            {/* brown iris */}
            <mesh position={[0, 0, 0.060]}>
              <sphereGeometry args={[0.068, 14, 12]} />
              <meshStandardMaterial color="#6e3a10" roughness={0.38} />
            </mesh>
            {/* dark pupil */}
            <mesh position={[0, 0, 0.088]}>
              <sphereGeometry args={[0.042, 12, 10]} />
              <meshStandardMaterial color="#090610" roughness={0.48} />
            </mesh>
            {/* main shine — big dot */}
            <mesh position={[0.028, 0.032, 0.106]}>
              <sphereGeometry args={[0.024, 9, 8]} />
              <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={3.5} />
            </mesh>
            {/* secondary smaller shine */}
            <mesh position={[-0.012, 0.010, 0.102]}>
              <sphereGeometry args={[0.013, 8, 7]} />
              <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={2.0} />
            </mesh>
          </group>
        ))}

        {/* ── EYELASHES — very long like the ref ── */}
        {[[-0.24, 0.218, 0.28], [0.24, 0.218, 0.28]].map(([x, y, z], ei) =>
          [-0.06, -0.02, 0.02, 0.06, 0.10].map((lx, li) => (
            <mesh key={`e${ei}${li}`}
              position={[x + lx * (ei === 0 ? 1 : -1), y, z]}
              rotation={[0.35, 0, (ei === 0 ? lx : -lx) * 6.5]}>
              <capsuleGeometry args={[0.008, li === 0 || li === 4 ? 0.044 : 0.058, 3, 4]} />
              <meshStandardMaterial color="#101014" roughness={0.90} />
            </mesh>
          ))
        )}

        {/* ── BIG RED NOSE — ref shows it very large, round ── */}
        <mesh position={[0, -0.16, 0.60]}>
          <sphereGeometry args={[0.094, 18, 16]} />
          <meshStandardMaterial {...noseMat} />
        </mesh>
        {/* nose highlight — two spots like the ref */}
        <mesh position={[0.030, -0.132, 0.684]}>
          <sphereGeometry args={[0.026, 9, 8]} />
          <meshStandardMaterial color="#ff9090" emissive="#ffbbbb" emissiveIntensity={2.0} />
        </mesh>
        <mesh position={[-0.010, -0.148, 0.680]}>
          <sphereGeometry args={[0.014, 8, 7]} />
          <meshStandardMaterial color="#ffcccc" emissive="#ffdddd" emissiveIntensity={1.5} />
        </mesh>

        {/* ── NOSTRILS ── */}
        <mesh position={[-0.075, -0.24, 0.57]} rotation={[0.35, 0.1, 0]}>
          <sphereGeometry args={[0.038, 10, 9]} />
          <meshStandardMaterial color="#3a1408" roughness={0.95} />
        </mesh>
        <mesh position={[ 0.075, -0.24, 0.57]} rotation={[0.35, -0.1, 0]}>
          <sphereGeometry args={[0.038, 10, 9]} />
          <meshStandardMaterial color="#3a1408" roughness={0.95} />
        </mesh>

        {/* ── EARS ── */}
        {[-1, 1].map((s, i) => (
          <group key={i} position={[s * 0.36, 0.28, -0.02]} rotation={[0, 0, s * 0.32]}>
            <mesh>
              <sphereGeometry args={[0.118, 14, 11]} />
              <meshStandardMaterial {...furDark} />
            </mesh>
            <mesh position={[0, 0, 0.06]}>
              <sphereGeometry args={[0.076, 12, 9]} />
              <meshStandardMaterial color="#c47a55" roughness={0.72} />
            </mesh>
          </group>
        ))}

        {/* ── ANTLERS — ref shows MASSIVE branching antlers ── */}
        {[-1, 1].map((side, si) => (
          <group key={si} position={[side * 0.22, 0.42, -0.06]}>
            {/* Main shaft — thick, goes way up */}
            <mesh rotation={[0.12, side * 0.15, side * 0.28]}>
              <capsuleGeometry args={[0.048, 0.72, 7, 11]} />
              <meshStandardMaterial {...antler} />
            </mesh>
            {/* Brow tine — forward-pointing */}
            <mesh position={[side * 0.04, 0.14, 0.16]} rotation={[-0.55, 0, side * 0.60]}>
              <capsuleGeometry args={[0.032, 0.34, 5, 8]} />
              <meshStandardMaterial {...antler} />
            </mesh>
            {/* Bez tine — side pointing */}
            <mesh position={[side * 0.10, 0.30, 0.04]} rotation={[0.08, 0, side * 0.88]}>
              <capsuleGeometry args={[0.028, 0.32, 5, 8]} />
              <meshStandardMaterial {...antler} />
            </mesh>
            {/* Royal fork — splits at top */}
            <mesh position={[side * 0.06, 0.52, 0.02]} rotation={[-0.20, 0, side * 0.48]}>
              <capsuleGeometry args={[0.022, 0.38, 5, 7]} />
              <meshStandardMaterial {...antler} />
            </mesh>
            <mesh position={[side * 0.12, 0.52, -0.04]} rotation={[0.22, 0, side * 0.30]}>
              <capsuleGeometry args={[0.020, 0.36, 5, 7]} />
              <meshStandardMaterial {...antler} />
            </mesh>
            {/* Top tines — ref shows multiple at crown */}
            <mesh position={[side * 0.04, 0.68, 0.06]} rotation={[-0.12, 0, side * 0.68]}>
              <capsuleGeometry args={[0.016, 0.28, 4, 6]} />
              <meshStandardMaterial {...antler} />
            </mesh>
            <mesh position={[side * 0.14, 0.66, -0.02]} rotation={[0.10, 0, side * 0.20]}>
              <capsuleGeometry args={[0.016, 0.26, 4, 6]} />
              <meshStandardMaterial {...antler} />
            </mesh>
            <mesh position={[side * 0.20, 0.60, 0.04]} rotation={[-0.05, 0, side * 0.98]}>
              <capsuleGeometry args={[0.014, 0.22, 4, 6]} />
              <meshStandardMaterial {...antler} />
            </mesh>
            {/* Snow caps on tips */}
            {[
              [side * 0.20, 0.92, 0.08],
              [side * 0.28, 0.82, 0.02],
              [side * 0.08, 0.96, 0.10],
            ].map((p, i) => (
              <mesh key={i} position={p}>
                <sphereGeometry args={[0.042, 10, 8]} />
                <meshStandardMaterial color="#e8f6ff" roughness={0.44}
                  emissive="#1040a0" emissiveIntensity={0.08} />
              </mesh>
            ))}
          </group>
        ))}

      </group>{/* end headRef */}

      {/* ════ AURA ════ */}
      <mesh scale={[1.1, 1, 1.3]}>
        <sphereGeometry args={[1.20, 14, 10]} />
        <meshStandardMaterial color="#7a4a18" transparent opacity={0.03}
          side={THREE.BackSide} depthWrite={false} />
      </mesh>

      {/* ════ LIGHTS ════ */}
      <pointLight position={[0, 1.0, 1.0]} color="#ffd8a0" intensity={0.8} distance={4.5} decay={2} />
      <pointLight position={[0, 0.8, 1.5]} color="#ff5533" intensity={0.6} distance={2.0} decay={2} />
    </group>
  )
}


