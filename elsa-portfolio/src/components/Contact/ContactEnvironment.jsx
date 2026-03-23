// ============================================================
// ContactEnvironment.jsx
//
// The mountain peak environment:
//   • Starfield — InstancedMesh of 1800 billboarded point stars
//   • Snow ground — subtle reflective plane
//   • Mountain ridges — simple angular geometry silhouettes
//   • Ice Palace glyph — a dim glowing outline on the horizon
//     that brightens during the "send" animation
//   • North Star — directional light + bright point on horizon
// ============================================================

import { useRef, useMemo } from 'react'
import { useFrame }        from '@react-three/fiber'
import * as THREE          from 'three'

// ── Night sky shader ──────────────────────────────────────────
const SKY_VERT = /* glsl */`varying vec2 vUv;
void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`

const SKY_FRAG = /* glsl */`
uniform float uTime;
varying vec2 vUv;

float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }

void main(){
  // Deep midnight — violet-navy gradient
  vec3 top    = vec3(0.018, 0.008, 0.055);
  vec3 bottom = vec3(0.005, 0.005, 0.025);
  vec3 sky    = mix(bottom, top, smoothstep(0.0, 1.0, vUv.y));

  // Stars
  vec2 sid  = floor(vUv * 480.0);
  float s   = fract(sin(dot(sid, vec2(127.1,311.7))) * 43758.5);
  float tw  = sin(uTime * (1.8 + s * 5.0)) * 0.5 + 0.5;
  float sm  = step(0.985, s);
  sky      += vec3(sm * tw * 0.9);

  // Subtle violet nebula cloud
  float nx = sin(vUv.x * 3.1 + uTime * 0.04) * 0.5 + 0.5;
  float ny = sin(vUv.y * 2.2 + uTime * 0.03) * 0.5 + 0.5;
  float neb = nx * ny * smoothstep(0.35, 0.65, vUv.y) * 0.06;
  sky += vec3(0.30, 0.05, 0.55) * neb;

  // Vignette
  float vig = 1.0 - 0.55 * pow(length((vUv - 0.5) * 1.2), 2.0);
  sky *= vig;

  gl_FragColor = vec4(sky, 1.0);
}
`

// ── Sky dome ──────────────────────────────────────────────────
function StarryDome() {
  const matRef   = useRef()
  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), [])
  useFrame(({ clock }) => {
    if (matRef.current) matRef.current.uniforms.uTime.value = clock.getElapsedTime()
  })
  return (
    <mesh scale={[90, 90, 90]}>
      <sphereGeometry args={[1, 48, 32]} />
      <shaderMaterial ref={matRef} vertexShader={SKY_VERT} fragmentShader={SKY_FRAG}
        uniforms={uniforms} side={THREE.BackSide} depthWrite={false} />
    </mesh>
  )
}

// ── Snow ground ───────────────────────────────────────────────
function SnowGround() {
  return (
    <>
      {/* Main ground plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.5, 0]}>
        <planeGeometry args={[60, 60, 1, 1]} />
        <meshPhysicalMaterial
          color="#08102a"
          roughness={0.7}
          metalness={0.0}
          transparent
          opacity={0.95}
        />
      </mesh>
      {/* Reflective ice sheen on ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.48, 0]}>
        <planeGeometry args={[30, 30]} />
        <meshPhysicalMaterial
          color="#0a1535"
          metalness={0.85}
          roughness={0.08}
          transparent
          opacity={0.55}
          envMapIntensity={1.5}
        />
      </mesh>
      {/* Snow surface glow ring around vortex base */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.47, 0]}>
        <ringGeometry args={[0.8, 3.5, 64]} />
        <meshBasicMaterial
          color="#A78BFA"
          transparent
          opacity={0.08}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
    </>
  )
}

// ── Mountain silhouettes ──────────────────────────────────────
function MountainRidges() {
  // Simple angular peaks as extruded triangles
  const peaks = [
    { x: -18, z: -22, w: 14, h: 9,  rot: 0.1  },
    { x:  16, z: -20, w: 12, h: 7,  rot: -0.08 },
    { x: -8,  z: -28, w: 20, h: 13, rot: 0.05  },
    { x:  6,  z: -25, w: 16, h: 10, rot: -0.04 },
    { x:  28, z: -18, w: 10, h: 6,  rot: 0.12  },
    { x: -26, z: -16, w: 9,  h: 5,  rot: -0.10 },
  ]

  const triShape = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(-0.5, 0); s.lineTo(0, 1); s.lineTo(0.5, 0); s.closePath()
    return s
  }, [])

  return (
    <group position={[0, -1.5, 0]}>
      {peaks.map((p, i) => (
        <mesh key={i}
          position={[p.x, 0, p.z]}
          rotation={[0, p.rot, 0]}
          scale={[p.w, p.h, 2]}
        >
          <extrudeGeometry args={[triShape, { depth: 0.5, bevelEnabled: false }]} />
          <meshStandardMaterial
            color="#05091c"
            roughness={0.9}
            metalness={0.0}
            side={THREE.FrontSide}
          />
        </mesh>
      ))}
    </group>
  )
}

// ── Ice Palace silhouette on horizon ──────────────────────────
// Brightens during the "send" animation sweep
export function IcePalaceSilhouette({ glowRef }) {
  const matRefs = useRef([])

  useFrame(() => {
    const g = glowRef?.current ?? 0
    matRefs.current.forEach(m => {
      if (m) m.emissiveIntensity = 0.08 + g * 1.4
    })
  })

  // Simple palace outline: central tower + two side spires
  const spires = [
    { x: 0,    h: 2.8, w: 0.28 },  // main
    { x:-0.55, h: 1.8, w: 0.18 },
    { x: 0.55, h: 1.8, w: 0.18 },
    { x:-1.0,  h: 1.2, w: 0.14 },
    { x: 1.0,  h: 1.2, w: 0.14 },
  ]

  return (
    <group position={[0, -0.8, -45]}>
      {spires.map((s, i) => (
        <mesh key={i} position={[s.x * 2, s.h * 0.5, 0]}
          ref={el => matRefs.current[i] = el?.material}>
          <boxGeometry args={[s.w, s.h, 0.12]} />
          <meshStandardMaterial
            color="#3b1f78"
            emissive="#7C3AED"
            emissiveIntensity={0.08}
            transparent
            opacity={0.75}
          />
        </mesh>
      ))}
      {/* Horizontal base */}
      <mesh position={[0, 0.08, 0]}
        ref={el => matRefs.current[5] = el?.material}>
        <boxGeometry args={[4.8, 0.16, 0.12]} />
        <meshStandardMaterial
          color="#3b1f78"
          emissive="#7C3AED"
          emissiveIntensity={0.08}
          transparent
          opacity={0.65}
        />
      </mesh>
      {/* Glow behind palace */}
      <mesh position={[0, 1.0, -0.5]}>
        <planeGeometry args={[6, 4]} />
        <meshBasicMaterial
          color="#6D28D9"
          transparent
          opacity={0.04}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  )
}

// ── North Star point light ────────────────────────────────────
function NorthStar() {
  const ref = useRef()
  useFrame(({ clock }) => {
    if (!ref.current) return
    ref.current.intensity = 3.2 + Math.sin(clock.getElapsedTime() * 0.4) * 0.3
  })
  return (
    <>
      {/* Directional key light from upper-right */}
      <directionalLight
        color="#C4B5FD"
        intensity={1.8}
        position={[8, 14, 6]}
        castShadow={false}
      />
      {/* North star point glyph */}
      <pointLight
        ref={ref}
        color="#F5F3FF"
        intensity={3.2}
        position={[0, 22, -40]}
        distance={80}
        decay={1}
      />
      {/* Ambient fill — violet + cyan */}
      <ambientLight color="#1E1B4B" intensity={0.35} />
      <hemisphereLight
        color="#4338CA"
        groundColor="#0F172A"
        intensity={0.45}
      />
    </>
  )
}

// ── Full environment ──────────────────────────────────────────
export function ContactEnvironment({ glowRef }) {
  return (
    <>
      <StarryDome />
      <NorthStar />
      <SnowGround />
      <MountainRidges />
      <IcePalaceSilhouette glowRef={glowRef} />
    </>
  )
}