// WispCursor — bright, always-visible ice cursor for About section
import { useRef, useMemo, useEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

const TAU = Math.PI * 2
const TRAIL = 16

// Build snowflake line geometry
function buildFlake(scale, spokes, branches) {
  const pos = []
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * TAU
    const ax = Math.cos(a) * scale, ay = Math.sin(a) * scale
    pos.push(0, 0, 0, ax, ay, 0)
    for (let b = 1; b <= branches; b++) {
      const t   = b / (branches + 1)
      const bx  = Math.cos(a) * scale * t
      const by  = Math.sin(a) * scale * t
      const len = scale * 0.25 * (1 - t * 0.3)
      const pa  = a + Math.PI / 2
      pos.push(bx, by, 0, bx + Math.cos(pa)*len, by + Math.sin(pa)*len, 0)
      pos.push(bx, by, 0, bx - Math.cos(pa)*len, by - Math.sin(pa)*len, 0)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  return g
}

function buildCircle(r, segs) {
  const pos = []
  for (let i = 0; i < segs; i++) {
    const a0 = (i / segs) * TAU, a1 = ((i+1) / segs) * TAU
    pos.push(Math.cos(a0)*r, Math.sin(a0)*r, 0, Math.cos(a1)*r, Math.sin(a1)*r, 0)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  return g
}

export function WispCursor({ isHovering = false }) {
  const groupRef     = useRef()
  const flakeInRef   = useRef()
  const flakeOutRef  = useRef()
  const halo1Ref     = useRef()
  const halo2Ref     = useRef()
  const gemRef       = useRef()
  const gemGlowRef   = useRef()
  const trailRef     = useRef()
  const light1Ref    = useRef()
  const { camera }   = useThree()

  const mouse  = useRef({ x: 0, y: 0 })
  const smooth = useRef({ x: 0, y: 0 })
  const history = useRef([])

  const trailPos    = useMemo(() => new Float32Array(TRAIL * 3), [])
  const trailColors = useMemo(() => new Float32Array(TRAIL * 3).fill(1), [])

  // Geometries
  const flakeInGeo  = useMemo(() => buildFlake(0.18, 6, 3), [])
  const flakeOutGeo = useMemo(() => buildFlake(0.30, 12, 2), [])
  const halo1Geo    = useMemo(() => buildCircle(0.38, 64), [])
  const halo2Geo    = useMemo(() => buildCircle(0.50, 64), [])

  useEffect(() => {
    const onMove = (e) => {
      mouse.current.x =  (e.clientX / window.innerWidth)  * 2 - 1
      mouse.current.y = -(e.clientY / window.innerHeight) * 2 + 1
    }
    window.addEventListener('mousemove', onMove)
    return () => window.removeEventListener('mousemove', onMove)
  }, [])

  const curCol  = useRef(new THREE.Color('#60d8ff'))
  const colIce  = useMemo(() => new THREE.Color('#60d8ff'), [])
  const colHov  = useMemo(() => new THREE.Color('#00ffff'), [])

  useFrame(({ clock }) => {
    if (!groupRef.current) return
    const t = clock.getElapsedTime()

    // Smooth mouse follow
    smooth.current.x += (mouse.current.x - smooth.current.x) * 0.12
    smooth.current.y += (mouse.current.y - smooth.current.y) * 0.12

    // Robust unproject — place cursor at fixed depth in front of camera
    const DEPTH = 3.0  // world units in front of camera
    const ndcVec = new THREE.Vector3(smooth.current.x, smooth.current.y, 0.5)
    const worldPos = ndcVec.unproject(camera)
    const camDir = worldPos.clone().sub(camera.position).normalize()
    const wp = camera.position.clone().addScaledVector(camDir, DEPTH)

    // Gentle drift
    wp.x += Math.sin(t * 0.7) * 0.025
    wp.y += Math.sin(t * 1.1) * 0.025
    groupRef.current.position.copy(wp)

    // Colour lerp
    curCol.current.lerp(isHovering ? colHov : colIce, 0.10)
    const cc = curCol.current

    // Gem pulse
    if (gemRef.current) {
      gemRef.current.rotation.x = t * 1.2
      gemRef.current.rotation.y = t * 1.7
      gemRef.current.rotation.z = t * 0.6
      const pulse = 1 + Math.sin(t * 6) * 0.15
      gemRef.current.scale.setScalar(pulse)
      if (gemRef.current.material) {
        gemRef.current.material.color.copy(cc)
        gemRef.current.material.emissive.copy(cc)
        gemRef.current.material.emissiveIntensity = 4.0 + Math.sin(t*5)*1.2
      }
    }
    if (gemGlowRef.current?.material) {
      gemGlowRef.current.material.color.copy(cc)
      gemGlowRef.current.material.opacity = 0.35 + Math.sin(t*3)*0.15
      const gs = 1 + Math.sin(t*2.5)*0.18
      gemGlowRef.current.scale.setScalar(gs)
    }

    // Snowflakes rotate
    if (flakeInRef.current)  flakeInRef.current.rotation.z  =  t * 0.45
    if (flakeOutRef.current) flakeOutRef.current.rotation.z = -t * 0.65

    // Halos breathe
    if (halo1Ref.current?.material) {
      halo1Ref.current.material.opacity = 0.75 + Math.sin(t*2.8)*0.20
    }
    if (halo2Ref.current?.material) {
      halo2Ref.current.material.opacity = 0.40 + Math.sin(t*1.9+1)*0.18
      halo2Ref.current.rotation.z = t * 0.12
    }

    // Light
    if (light1Ref.current) {
      light1Ref.current.color.copy(cc)
      light1Ref.current.intensity = (isHovering ? 5.0 : 3.5) + Math.sin(t*4)*0.8
    }

    // Trail
    history.current.unshift({ x: wp.x, y: wp.y, z: wp.z })
    if (history.current.length > TRAIL) history.current.pop()
    history.current.forEach((p, i) => {
      trailPos[i*3]   = p.x
      trailPos[i*3+1] = p.y
      trailPos[i*3+2] = p.z
      const f = 1 - i / TRAIL
      trailColors[i*3]   = isHovering ? 0.0 : 0.3*f
      trailColors[i*3+1] = (isHovering ? 0.9 : 0.7)*f
      trailColors[i*3+2] = f
    })
    if (trailRef.current) {
      trailRef.current.geometry.attributes.position.needsUpdate = true
      trailRef.current.geometry.attributes.color.needsUpdate    = true
    }
  })

  return (
    <group ref={groupRef}>
      {/* Trail */}
      <points ref={trailRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" array={trailPos}    count={TRAIL} itemSize={3}/>
          <bufferAttribute attach="attributes-color"    array={trailColors} count={TRAIL} itemSize={3}/>
        </bufferGeometry>
        <pointsMaterial vertexColors size={0.028} sizeAttenuation transparent opacity={0.85}
          blending={THREE.AdditiveBlending} depthWrite={false}/>
      </points>

      {/* Outer halo */}
      <lineSegments ref={halo2Ref} geometry={halo2Geo}>
        <lineBasicMaterial color="#29b6f6" transparent opacity={0.40}/>
      </lineSegments>

      {/* Main halo — bright white */}
      <lineSegments ref={halo1Ref} geometry={halo1Geo}>
        <lineBasicMaterial color="#ffffff" transparent opacity={0.80}/>
      </lineSegments>

      {/* Outer snowflake */}
      <lineSegments ref={flakeOutRef} geometry={flakeOutGeo}>
        <lineBasicMaterial color="#a0e8ff" transparent opacity={0.65}/>
      </lineSegments>

      {/* Inner snowflake — full white */}
      <lineSegments ref={flakeInRef} geometry={flakeInGeo}>
        <lineBasicMaterial color="#ffffff" transparent opacity={1.0}/>
      </lineSegments>

      {/* Gem glow sphere */}
      <mesh ref={gemGlowRef}>
        <sphereGeometry args={[0.075, 14, 12]}/>
        <meshBasicMaterial color="#60d8ff" transparent opacity={0.40}
          blending={THREE.AdditiveBlending} depthWrite={false}/>
      </mesh>

      {/* Central gem */}
      <mesh ref={gemRef}>
        <octahedronGeometry args={[0.042, 0]}/>
        <meshStandardMaterial color="#60d8ff" emissive="#60d8ff"
          emissiveIntensity={4.0} metalness={1.0} roughness={0.0}/>
      </mesh>

      {/* Lights */}
      <pointLight ref={light1Ref} color="#60d8ff" intensity={3.5} distance={5.0} decay={2}/>
      <pointLight color="#ffffff" intensity={1.2} distance={2.0} decay={2}/>
    </group>
  )
}