// ============================================================
// SnowflakeFloor.jsx
//
// A massive procedural snowflake map stretched along the Z axis
// as the camera path "floor". Built from:
//   • A tiled InstancedMesh of hexagonal facets that pulse.
//   • Six large Koch-arm extrusions as raised ridges.
//   • A reflective base plane with a custom ripple shader.
// ============================================================

import { useRef, useMemo } from 'react'
import { useFrame }        from '@react-three/fiber'
import * as THREE          from 'three'

// ── Ripple floor shader ───────────────────────────────────────
const FLOOR_VERT = /* glsl */`
uniform float uTime;
uniform float uScroll;
varying vec2  vUv;
varying float vRipple;

float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }

void main(){
  vUv = uv;
  vec3 pos = position;
  // Subtle ripple displacement on Y
  float d    = length(pos.xz) * 0.08;
  float wave = sin(d - uTime * 1.2 + uScroll * 6.28) * 0.018;
  wave      += sin(d * 1.7 + uTime * 0.8) * 0.010;
  pos.y     += wave;
  vRipple    = wave * 30.0 + 0.5;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
`

const FLOOR_FRAG = /* glsl */`
uniform float uTime;
uniform vec3  uColor;
varying vec2  vUv;
varying float vRipple;

// Simple hex grid SDF
float hexDist(vec2 p){
  p = abs(p);
  return max(dot(p, normalize(vec2(1.0, 1.732))), p.x);
}

vec2 hexCoord(vec2 uv){
  vec2 s = vec2(1.0, 1.732);
  vec2 a = mod(uv, s) - s * 0.5;
  vec2 b = mod(uv - s*0.5, s) - s*0.5;
  return dot(a,a) < dot(b,b) ? a : b;
}

void main(){
  vec2 uv   = vUv * 42.0;
  vec2 hc   = hexCoord(uv);
  float hex = hexDist(hc);
  float edge = smoothstep(0.48, 0.46, hex);   // hex cell edge glow
  float grid = (1.0 - edge) * 0.06 + edge * 0.0;

  // Snowflake arm veins running along the floor
  float dist = length(vUv - 0.5);
  float vein = 0.0;
  for(int i=0;i<6;i++){
    float a = float(i) * 1.0472; // 60 deg
    vec2 dir = vec2(cos(a), sin(a));
    float proj = abs(dot(vUv - 0.5, dir));
    float perp = abs(dot(vUv - 0.5, vec2(-dir.y, dir.x)));
    vein += smoothstep(0.004, 0.0, perp) * smoothstep(0.55, 0.0, dist);
  }

  // Pulse on ripple
  float pulse = vRipple * 0.3 + 0.7;

  vec3 baseCol = uColor * 0.08;
  vec3 hexCol  = uColor * (0.18 + vein * 0.55) * pulse;
  vec3 veinCol = uColor * vein * 1.2 * (0.6 + 0.4*sin(uTime*1.5 + dist*8.0));

  vec3 col = baseCol + hexCol + veinCol;
  float alpha = 0.85 + edge * 0.1;

  gl_FragColor = vec4(col, alpha * 0.72);
}
`

// ── Hex facet pulse (instanced small hexagons) ────────────────
const FACET_VERT = /* glsl */`
attribute float aPulseOffset;
uniform float uTime;
varying float vGlow;

void main(){
  float pulse = sin(uTime * 1.8 + aPulseOffset) * 0.5 + 0.5;
  vGlow = pulse;
  vec3 pos = position;
  pos.y += pulse * 0.012;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
`
const FACET_FRAG = /* glsl */`
uniform vec3 uColor;
varying float vGlow;
void main(){
  float alpha = 0.12 + vGlow * 0.22;
  gl_FragColor = vec4(uColor * (0.6 + vGlow * 0.6), alpha);
}
`

export function SnowflakeFloor({ scrollRef, pathLength = 60 }) {
  const floorMatRef  = useRef()
  const facetMatRef  = useRef()
  const facetMeshRef = useRef()

  // Floor uniforms
  const floorUniforms = useMemo(() => ({
    uTime:   { value: 0 },
    uScroll: { value: 0 },
    uColor:  { value: new THREE.Color('#A5F3FC') },
  }), [])

  // Facet instanced mesh — hex tiles along the path
  const FACET_COUNT = 420
  const { facetPositions, pulseOffsets } = useMemo(() => {
    const cols = 18
    const rows = Math.ceil(FACET_COUNT / cols)
    const pos  = new THREE.Object3D()
    const dummy = new THREE.Matrix4()
    const offsets = new Float32Array(FACET_COUNT)
    const positions = []

    for (let i = 0; i < FACET_COUNT; i++) {
      const col = i % cols
      const row = Math.floor(i / cols)
      const x   = (col - cols/2) * 1.85 + (row % 2) * 0.92
      const z   = row * -1.6 - 2
      const s   = 0.35 + Math.random() * 0.25
      positions.push({ x, y: -0.02, z, s })
      offsets[i] = Math.random() * Math.PI * 2
    }
    return { facetPositions: positions, pulseOffsets: offsets }
  }, [])

  // Facet geometry — thin hexagonal prism
  const facetGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.5, 0.5, 0.04, 6)
    // Attach pulse offsets
    g.setAttribute('aPulseOffset', new THREE.InstancedBufferAttribute(pulseOffsets, 1))
    return g
  }, [pulseOffsets])

  const facetMat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader:   FACET_VERT,
    fragmentShader: FACET_FRAG,
    uniforms: {
      uTime:  { value: 0 },
      uColor: { value: new THREE.Color('#A5F3FC') },
    },
    transparent: true,
    depthWrite:  false,
    side:        THREE.DoubleSide,
  }), [])

  // Set instance matrices once
  useMemo(() => {
    if (!facetMeshRef.current) return
    const dummy = new THREE.Object3D()
    facetPositions.forEach((p, i) => {
      dummy.position.set(p.x, p.y, p.z)
      dummy.scale.setScalar(p.s)
      dummy.updateMatrix()
      facetMeshRef.current.setMatrixAt(i, dummy.matrix)
    })
    facetMeshRef.current.instanceMatrix.needsUpdate = true
  })

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    const s = scrollRef?.current ?? 0
    if (floorMatRef.current) {
      floorMatRef.current.uniforms.uTime.value   = t
      floorMatRef.current.uniforms.uScroll.value = s
    }
    if (facetMat) {
      facetMat.uniforms.uTime.value = t
    }
  })

  return (
    <group>
      {/* ── Main floor plane with snowflake shader ── */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.4, -pathLength / 2]}>
        <planeGeometry args={[22, pathLength, 48, 48]} />
        <shaderMaterial
          ref={floorMatRef}
          vertexShader={FLOOR_VERT}
          fragmentShader={FLOOR_FRAG}
          uniforms={floorUniforms}
          transparent
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* ── Hex facet tiles (instanced) ── */}
      <instancedMesh
        ref={facetMeshRef}
        args={[facetGeo, facetMat, FACET_COUNT]}
        rotation={[0, 0, 0]}
      />

      {/* ── Reflective mirror plane beneath ── */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.45, -pathLength / 2]}>
        <planeGeometry args={[22, pathLength]} />
        <meshPhysicalMaterial
          color="#020814"
          metalness={0.9}
          roughness={0.05}
          transparent
          opacity={0.6}
          envMapIntensity={1.2}
        />
      </mesh>
    </group>
  )
}