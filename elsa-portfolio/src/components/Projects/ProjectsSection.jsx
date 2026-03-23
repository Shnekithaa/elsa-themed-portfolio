// ============================================================
// ProjectsSection.jsx — REDESIGNED
//
// New additions:
//   1. ICE COMPASS CURSOR — a custom DOM cursor that replaces the
//      OS arrow. Rotates to always point "forward" (down-right).
//      Shows a circular orbit ring and a directional arrow head.
//      Changes accent color when hovering a globe card link.
//
//   2. END-OF-PATH SCENE — instead of blindingly bright aurora
//      domination, the path ends with a quiet "twilight gate":
//      a muted dark-indigo arch with faint star-trails, cooler
//      temperature lighting, and the text "The path ends here"
//      in a smaller, quieter typeface.
//
//   3. TYPOGRAPHY — section header uses a cooler palette.
//      The end-gate uses "Cormorant Garamond" italic instead of
//      bold Cinzel, feeling wistful rather than triumphant.
//
//   4. CURSOR HIDE — the native OS cursor is hidden with
//      `cursor: none` on the outer div.
// ============================================================

import { useRef, useEffect, useState, useCallback, useMemo } from 'react'
import { Canvas, useFrame, useThree }                         from '@react-three/fiber'
import { Html }                                               from '@react-three/drei'
import * as THREE                                             from 'three'

import { PROJECTS }              from './projectsData'
import { SnowflakeFloor }        from './SnowflakeFloor'
import { VolumetricFog }         from './VolumetricFog'
import { SnowGlobe }             from './SnowGlobe'
import { IceCompassCursor }      from './IceCompassCursor'
import {
  ObservatoryCameraRig,
  buildGlobePositions,
}                                from './ObservatoryCameraRig'
import styles                    from './ProjectsSection.module.css'

// ── Inlined Aurora ────────────────────────────────────────────
const AURORA_VERT = /* glsl */`varying vec2 vUv;
void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`

const AURORA_FRAG = /* glsl */`
uniform float uTime;
varying vec2 vUv;
vec3 mod289v3(vec3 x){return x-floor(x*(1./289.))*289.;}
vec2 mod289v2(vec2 x){return x-floor(x*(1./289.))*289.;}
vec3 permute3(vec3 x){return mod289v3(((x*34.)+1.)*x);}
float snoise(vec2 v){
  const vec4 C=vec4(0.211324865,0.366025404,-0.577350269,0.024390244);
  vec2 i=floor(v+dot(v,C.yy)); vec2 x0=v-i+dot(i,C.xx);
  vec2 i1=x0.x>x0.y?vec2(1.,0.):vec2(0.,1.);
  vec4 x12=x0.xyxy+C.xxzz; x12.xy-=i1; i=mod289v2(i);
  vec3 p=permute3(permute3(i.y+vec3(0.,i1.y,1.))+i.x+vec3(0.,i1.x,1.));
  vec3 m=max(0.5-vec3(dot(x0,x0),dot(x12.xy,x12.xy),dot(x12.zw,x12.zw)),0.);
  m=m*m; m=m*m;
  vec3 xv=2.*fract(p*C.www)-1.; vec3 h=abs(xv)-0.5;
  vec3 ox=floor(xv+0.5); vec3 a0=xv-ox;
  m*=1.79284291-0.85373472*(a0*a0+h*h);
  vec3 g; g.x=a0.x*x0.x+h.x*x0.y; g.yz=a0.yz*x12.xz+h.yz*x12.yw;
  return 130.*dot(m,g);
}
vec3 aurora(vec2 uv,float t){
  float w1=snoise(vec2(uv.x*2.+t*0.18,t*0.08))*0.5+0.5;
  float w2=snoise(vec2(uv.x*3.5-t*0.12,uv.y*0.8+t*0.05))*0.5+0.5;
  float w3=snoise(vec2(uv.x*1.2+t*0.06,uv.y*1.4-t*0.10))*0.5+0.5;
  float curtain=smoothstep(0.,0.55,uv.y)*smoothstep(1.,0.55,uv.y);
  float drape=pow(sin((uv.x+w1*0.2)*6.2831*2.5+t*0.3)*0.5+0.5,1.4);
  drape*=pow(sin((uv.x*1.7+w2*0.3)*6.2831*2.-t*0.22)*0.5+0.5,1.8);
  float intensity=curtain*drape*(0.45+w3*0.35);  // reduced intensity
  vec3 green=vec3(0.04,0.55,0.35),teal=vec3(0.02,0.42,0.65);
  vec3 blue=vec3(0.04,0.18,0.62),violet=vec3(0.28,0.06,0.58);
  float t1=fract(uv.x*0.8+w1*0.25+t*0.04);
  float t2=fract(uv.x*1.3+w2*0.20-t*0.03);
  vec3 cA=mix(green,teal,smoothstep(0.,0.5,t1)); cA=mix(cA,blue,smoothstep(0.5,0.8,t1));
  vec3 cB=mix(blue,violet,smoothstep(0.,0.6,t2));
  return mix(cA,cB,w3*0.5)*intensity;
}
void main(){
  vec2 uv=vUv;
  // Darker base — deepest midnight
  vec3 space=mix(vec3(0.003,0.003,0.022),vec3(0.007,0.012,0.060),smoothstep(0.,1.,uv.y));
  vec2 sid=floor(uv*420.);
  float star=fract(sin(dot(sid,vec2(127.1,311.7)))*43758.5);
  float tw=sin(uTime*(2.+star*4.5))*0.5+0.5;
  vec3 stars=vec3(step(0.988,star)*tw*0.55);  // dimmer stars
  vec3 aur=aurora(uv,uTime);
  vec3 col=space+stars*0.40+aur*0.85;  // aurora dialled back
  float vig=1.-0.50*pow(length((uv-0.5)*vec2(1.2,0.9)),2.0); // stronger vignette
  col*=vig;
  gl_FragColor=vec4(col,1.0);
}`

function AuroraBackground() {
  const matRef   = useRef()
  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), [])
  useFrame(({ clock }) => {
    if (matRef.current) matRef.current.uniforms.uTime.value = clock.getElapsedTime()
  })
  return (
    <mesh scale={[80, 80, 80]}>
      <sphereGeometry args={[1, 48, 32]} />
      <shaderMaterial ref={matRef} vertexShader={AURORA_VERT} fragmentShader={AURORA_FRAG}
        uniforms={uniforms} side={THREE.BackSide} depthWrite={false} />
    </mesh>
  )
}

// ── End-of-path twilight gate ─────────────────────────────────
// A quiet arch at the far end of the corridor — dark, restful,
// not competing with the globes.
function TwilightGate({ pathLength }) {
  const gateRef = useRef()
  const z       = -(pathLength - 2)

  useFrame(({ clock }) => {
    if (!gateRef.current) return
    const t  = clock.getElapsedTime()
    // Very slow breathing
    gateRef.current.children.forEach((child, i) => {
      if (child.material?.emissiveIntensity !== undefined) {
        child.material.emissiveIntensity = 0.08 + Math.sin(t * 0.4 + i) * 0.04
      }
    })
  })

  return (
    <group ref={gateRef} position={[0, 0, z]}>
      {/* Arch left pillar */}
      <mesh position={[-1.8, 0.5, 0]}>
        <boxGeometry args={[0.12, 3.0, 0.12]} />
        <meshStandardMaterial color="#0a1235" emissive="#1e3a5f"
          emissiveIntensity={0.08} roughness={0.4} metalness={0.5} />
      </mesh>
      {/* Arch right pillar */}
      <mesh position={[1.8, 0.5, 0]}>
        <boxGeometry args={[0.12, 3.0, 0.12]} />
        <meshStandardMaterial color="#0a1235" emissive="#1e3a5f"
          emissiveIntensity={0.08} roughness={0.4} metalness={0.5} />
      </mesh>
      {/* Arch top */}
      <mesh position={[0, 2.05, 0]}>
        <boxGeometry args={[3.72, 0.12, 0.12]} />
        <meshStandardMaterial color="#0a1235" emissive="#1e3a5f"
          emissiveIntensity={0.08} roughness={0.4} metalness={0.5} />
      </mesh>
      {/* Faint inner glow plane */}
      <mesh position={[0, 0.5, 0.06]}>
        <planeGeometry args={[3.48, 2.82]} />
        <meshBasicMaterial color="#060d2a" transparent opacity={0.55}
          side={THREE.DoubleSide} />
      </mesh>
      {/* Very dim arch glow */}
      <pointLight color="#2a4a8a" intensity={1.2} distance={8} decay={2} position={[0, 1, 0.5]} />
      {/* End gate HTML label */}
      <Html position={[0, -0.85, 0.1]} center zIndexRange={[200, 100]}
        style={{ pointerEvents: 'none', userSelect: 'none' }}>
        <div style={{ textAlign: 'center', width: '240px' }}>
          <p style={{
            fontFamily:    '"Cormorant Garamond", serif',
            fontStyle:     'italic',
            fontWeight:    '300',
            fontSize:      '11px',
            letterSpacing: '0.30em',
            textTransform: 'uppercase',
            color:         'rgba(148, 180, 220, 0.45)',
            margin:        0,
          }}>
            the path ends here
          </p>
          <div style={{
            width: '80px', height: '1px', margin: '6px auto 0',
            background: 'linear-gradient(90deg, transparent, rgba(148,180,220,0.28), transparent)',
          }} />
        </div>
      </Html>
    </group>
  )
}

// ── Cursor light ──────────────────────────────────────────────
function CursorLight({ mouseRef }) {
  const lightRef = useRef()
  const smooth   = useRef(new THREE.Vector3(0, 1, 2))
  const { camera } = useThree()
  useFrame(() => {
    if (!lightRef.current) return
    const ndc   = new THREE.Vector3(mouseRef.current.x, mouseRef.current.y, 0.5)
    const world = ndc.unproject(camera)
    const dir   = world.sub(camera.position).normalize()
    const tgt   = camera.position.clone().addScaledVector(dir, 3.5)
    smooth.current.lerp(tgt, 0.09)
    lightRef.current.position.copy(smooth.current)
  })
  return <pointLight ref={lightRef} color="#C7F2FF" intensity={5.0} distance={9} decay={2} />
}

// ── Corridor accent lights ────────────────────────────────────
function CorridorLights({ projects }) {
  return (
    <>
      {projects.map((proj, i) => (
        <pointLight key={proj.id} color={proj.accent} intensity={2.8}
          position={[(i % 2 === 0 ? -1 : 1) * 4.5, 2.5, -(i * 12 + 6)]}
          distance={13} decay={2} />
      ))}
    </>
  )
}

// ── Scene ─────────────────────────────────────────────────────
function ObservatoryScene({ scrollRef, mouseRef, projects, onFocusChange, focusedIndex }) {
  const globePositions = useMemo(() => buildGlobePositions(projects), [projects])
  const pathLength     = projects.length * 12 + 16

  return (
    <>
      <AuroraBackground />
      <ambientLight intensity={0.055} color="#04071a" />
      <pointLight color="#1a3580" intensity={1.8} position={[0, 4, 2]}  distance={22} decay={2} />
      <pointLight color="#3b1f78" intensity={1.5} position={[-5, 3,-8]} distance={20} decay={2} />
      <CorridorLights projects={projects} />
      <CursorLight mouseRef={mouseRef} />
      <ObservatoryCameraRig scrollRef={scrollRef} onFocusChange={onFocusChange} projects={projects} />
      <SnowflakeFloor scrollRef={scrollRef} pathLength={pathLength} />
      <VolumetricFog  pathLength={pathLength} count={projects.length * 55} />
      <TwilightGate   pathLength={pathLength} />

      {projects.map((project, i) => {
        const gp = globePositions[i]
        return (
          <SnowGlobe key={project.id} project={project}
            position={gp.position} side={gp.side} focused={focusedIndex === i} />
        )
      })}
    </>
  )
}

// ── ProjectsSection ───────────────────────────────────────────
export function ProjectsSection({ projects = PROJECTS }) {
  const outerRef   = useRef()
  const scrollRef  = useRef(0)
  const mouseRef   = useRef({ x: 0, y: 0 })
  const mousePosRef = useRef({ x: -999, y: -999 })  // raw pixel pos for cursor

  const [visible,      setVisible]      = useState(false)
  const [progress,     setProgress]     = useState(0)
  const [focusedIndex, setFocusedIndex] = useState(-1)
  const [isHovering,   setIsHovering]   = useState(false)

  // Mouse tracking — two separate refs: NDC for 3D, pixel for cursor
  useEffect(() => {
    const mv = (e) => {
      mouseRef.current.x    =  (e.clientX / window.innerWidth)  * 2 - 1
      mouseRef.current.y    = -(e.clientY / window.innerHeight) * 2 + 1
      mousePosRef.current.x =   e.clientX
      mousePosRef.current.y =   e.clientY
    }
    window.addEventListener('mousemove', mv)
    return () => window.removeEventListener('mousemove', mv)
  }, [])

  // Scroll detection
  const onScroll = useCallback(() => {
    const el = outerRef.current
    if (!el) return
    const rect   = el.getBoundingClientRect()
    const elH    = el.offsetHeight
    const winH   = window.innerHeight
    const inZone = rect.top <= 0 && rect.bottom >= winH
    setVisible(inZone)
    if (!inZone) return
    const p = Math.min(Math.max(-rect.top / (elH - winH), 0), 1)
    scrollRef.current = p
    setProgress(p)
  }, [])

  useEffect(() => {
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [onScroll])

  const focusedProject = focusedIndex >= 0 ? projects[focusedIndex] : null

  return (
    <div
      ref={outerRef}
      className={styles.outer}
      // Hide native cursor within the section
      style={{ cursor: visible ? 'none' : 'auto' }}
    >
      <div className={styles.panel} style={{ display: visible ? 'block' : 'none' }}>

        <Canvas
          className={styles.canvas}
          camera={{ position: [0, 1.2, 4], fov: 68, near: 0.1, far: 300 }}
          gl={{
            antialias: true, alpha: false, powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 0.82,
            outputColorSpace: THREE.SRGBColorSpace,
          }}
          onCreated={({ gl, scene }) => {
            gl.setClearColor(0x020812, 1)
            scene.background = new THREE.Color(0x020812)
          }}
          dpr={[1, 1.5]}
          style={{ position: 'absolute', inset: 0, background: '#020812', cursor: 'none' }}
          onPointerOver={() => setIsHovering(true)}
          onPointerOut={()  => setIsHovering(false)}
        >
          <ObservatoryScene
            scrollRef={scrollRef} mouseRef={mouseRef}
            projects={projects} onFocusChange={setFocusedIndex} focusedIndex={focusedIndex}
          />
        </Canvas>

        {/* ── Ice Compass Cursor ── */}
        {visible && (
          <IceCompassCursor
            mousePos={mousePosRef}
            isHovering={isHovering || !!focusedProject}
            focusedAccent={focusedProject?.accent}
          />
        )}

        {/* Section header — cooler palette */}
        <div className={styles.sectionLabel}>
          <span className={styles.labelEyebrow}>❄ Chapter IV</span>
          <span className={styles.labelTitle}>The Observatory</span>
          <span className={styles.labelSub}>Of Time & Memory</span>
        </div>

        {/* Focused project name (top right) */}
        {focusedProject && (
          <div className={styles.focusTitle} key={focusedProject.id}>
            <span className={styles.focusTitleLabel}>{focusedProject.subtitle}</span>
            <span className={styles.focusTitleName}
              style={{ textShadow: `0 0 16px ${focusedProject.accent}66` }}>
              {focusedProject.title}
            </span>
          </div>
        )}

        {/* Globe counter */}
        <div className={styles.globeCounter}>
          {projects.map((proj, i) => (
            <div key={proj.id}
              className={`${styles.globeDot} ${focusedIndex === i ? styles.globeDotActive : ''}`}
              style={focusedIndex === i ? {
                background: proj.accent, borderColor: proj.accent,
                boxShadow: `0 0 10px ${proj.accent}`,
              } : {}}
            />
          ))}
        </div>

        {/* Thaw indicator */}
        {focusedProject && (
          <div className={styles.thawIndicator} key={`thaw-${focusedProject.id}`}>
            <span className={styles.thawDot}
              style={{ background: focusedProject.accent, boxShadow: `0 0 10px ${focusedProject.accent}` }} />
            <span className={styles.thawText}>Memory crystallising…</span>
          </div>
        )}

        {/* Project counter */}
        {focusedIndex >= 0 && (
          <div className={styles.projectLabel} key={`counter-${focusedIndex}`}>
            {String(focusedIndex + 1).padStart(2, '0')} / {String(projects.length).padStart(2, '0')}
          </div>
        )}

        {/* Scroll hint */}
        {progress < 0.10 && (
          <div className={styles.scrollHint}>
            <div className={styles.scrollLine} />
            <span>walk the observatory</span>
          </div>
        )}
      </div>
    </div>
  )
}