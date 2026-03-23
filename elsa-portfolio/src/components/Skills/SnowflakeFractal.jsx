// ============================================================
// SnowflakeFractal.jsx — REDESIGNED
//
// Core design changes:
//   1. SIZE: Snowflake starts at scale 0.04 (tiny seed crystal)
//      and grows to scale 1.0 as scroll progresses — dramatic.
//   2. SKILL REVEAL: Instead of a small tooltip, hovering a shard
//      causes the entire screen to dim, the hovered arm bursts
//      forward (z: +2.0), scales up, and a large cinematic panel
//      appears fixed in screen-space showing skill name, category,
//      and a glowing ice-crack progress bar.
//   3. CRYSTAL SHARDS: Each arm tip has an OctahedronGeometry
//      "crystal" that pulses and is the hover target.
//   4. GROWTH ANIMATION: Scale interpolates smoothly, segments
//      appear depth-by-depth with staggered opacity.
// ============================================================

import { useRef, useMemo, useState, useCallback, useEffect } from 'react'
import { useFrame }   from '@react-three/fiber'
import { Html }       from '@react-three/drei'
import * as THREE     from 'three'
import { SKILL_ARMS } from './skillsData'

const DEG60 = Math.PI / 3

// ── Fractal math ──────────────────────────────────────────────
function buildArmSegs(startV2, endV2, depth, maxDepth, out = []) {
  out.push({ start: startV2.clone(), end: endV2.clone(), depth })
  if (depth >= maxDepth) return out
  const dir  = endV2.clone().sub(startV2)
  const len  = dir.length()
  const ang  = Math.atan2(dir.y, dir.x)
  const bLen = len * (depth === 0 ? 0.42 : 0.38)
  const tPos = depth === 0 ? [0.28, 0.50, 0.70] : [0.38, 0.62]
  tPos.forEach(t => {
    const origin = startV2.clone().lerp(endV2, t)
    ;[DEG60, -DEG60].forEach(offset => {
      const a   = ang + offset
      const tip = new THREE.Vector2(origin.x + Math.cos(a)*bLen, origin.y + Math.sin(a)*bLen)
      buildArmSegs(origin, tip, depth+1, maxDepth, out)
    })
  })
  return out
}

function buildAll(maxDepth) {
  return SKILL_ARMS.flatMap((arm, i) => {
    const base = i * DEG60 + Math.PI / 6
    return [0, Math.PI].map(flip => {
      const a   = base + flip
      const tip = new THREE.Vector2(Math.cos(a)*2.5, Math.sin(a)*2.5)
      return { arm, segs: buildArmSegs(new THREE.Vector2(0,0), tip, 0, maxDepth) }
    })
  })
}

function depthThick(d) { return Math.max(0.007, 0.052 - d*0.011) }

// ── Iridescence ShaderMaterial ────────────────────────────────
const IRI_VERT = /* glsl */`
varying vec3 vNormal; varying vec3 vViewDir; varying vec2 vUv;
void main(){
  vUv=uv;
  vec4 wp=modelMatrix*vec4(position,1.0);
  vViewDir=normalize(cameraPosition-wp.xyz);
  vNormal=normalize(normalMatrix*normal);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
}`

const IRI_FRAG = /* glsl */`
uniform float uTime; uniform float uReveal; uniform float uDim;
uniform float uHighlight; uniform vec3 uColor;
varying vec3 vNormal; varying vec3 vViewDir; varying vec2 vUv;
vec3 iriSpectrum(float c,float ph){
  float p=(1.0-c)*12.566+ph+uTime*0.28;
  return vec3(0.5+0.5*cos(p),0.5+0.5*cos(p+2.094),0.5+0.5*cos(p+4.189));
}
void main(){
  vec3 N=normalize(vNormal); vec3 V=normalize(vViewDir);
  float cosT=abs(dot(N,V)); float fres=pow(1.0-cosT,3.0);
  vec3 base=uColor*(0.45+0.55*cosT);
  vec3 iri=iriSpectrum(cosT,vUv.x*3.2+vUv.y*1.6);
  vec3 col=mix(base,iri,fres*0.68);
  col+=uColor*pow(cosT,0.5)*0.25;
  if(uHighlight>0.5){
    float p2=0.5+0.5*sin(uTime*7.0);
    col=mix(col,vec3(0.88,0.97,1.0),p2*0.52);
    col+=iri*0.35; col+=uColor*0.2;
  }
  col=mix(col,col*0.08,uDim);
  float alpha=uReveal*(0.72+fres*0.28);
  gl_FragColor=vec4(col,alpha);
}`

function createArmMaterial(color) {
  return new THREE.ShaderMaterial({
    vertexShader: IRI_VERT, fragmentShader: IRI_FRAG,
    uniforms: {
      uTime:{ value:0 }, uReveal:{ value:0 }, uDim:{ value:0 },
      uHighlight:{ value:0 }, uColor:{ value: new THREE.Color(color) },
    },
    transparent: true, side: THREE.DoubleSide, depthWrite: false,
  })
}

// ── CINEMATIC SKILL PANEL (HTML overlay, full-screen feel) ───
function CinematicSkillPanel({ arm, skill, onClose }) {
  const [mounted, setMounted] = useState(false)
  const [barWidth, setBarWidth] = useState(0)

  useEffect(() => {
    const t1 = setTimeout(() => setMounted(true), 20)
    const t2 = setTimeout(() => setBarWidth(Math.round(skill.proficiency * 100)), 200)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [skill.id])

  const pct = Math.round(skill.proficiency * 100)

  return (
    <Html
      fullscreen
      zIndexRange={[500, 400]}
      style={{ pointerEvents: 'none' }}
    >
      {/* Dark vignette overlay */}
      <div style={{
        position: 'fixed', inset: 0,
        background: 'radial-gradient(ellipse 60% 60% at 50% 50%, transparent 0%, rgba(2,4,20,0.82) 100%)',
        opacity: mounted ? 1 : 0,
        transition: 'opacity 0.4s ease',
        pointerEvents: 'none',
      }} />

      {/* Main panel — positioned bottom-centre, large and dramatic */}
      <div style={{
        position:   'fixed',
        bottom:     'clamp(2rem, 6vh, 4rem)',
        left:       '50%',
        transform:  `translateX(-50%) translateY(${mounted ? '0' : '30px'})`,
        width:      'clamp(360px, 52vw, 680px)',
        opacity:    mounted ? 1 : 0,
        transition: 'transform 0.55s cubic-bezier(0.34,1.56,0.64,1), opacity 0.4s ease',
        pointerEvents: 'none',
      }}>
        {/* Card */}
        <div style={{
          background:     'linear-gradient(160deg, rgba(8,16,52,0.97) 0%, rgba(4,8,32,0.99) 100%)',
          border:         `1px solid ${arm.color}44`,
          borderTop:      `2px solid ${arm.color}88`,
          borderRadius:   '2px',
          padding:        'clamp(1.4rem,3vw,2.2rem) clamp(1.6rem,3.5vw,2.8rem)',
          backdropFilter: 'blur(24px)',
          boxShadow: `
            0 0 60px ${arm.accentColor}30,
            0 0 120px ${arm.accentColor}18,
            inset 0 1px 0 ${arm.color}22,
            0 -1px 0 0 ${arm.color}44
          `,
          position: 'relative',
          overflow: 'hidden',
        }}>

          {/* Background glow blob */}
          <div style={{
            position: 'absolute', inset: 0,
            background: `radial-gradient(ellipse 70% 120% at 50% 120%, ${arm.accentColor}18 0%, transparent 70%)`,
            pointerEvents: 'none',
          }} />

          {/* Ice crack texture overlay */}
          <div style={{
            position: 'absolute', inset: 0,
            backgroundImage: `
              repeating-linear-gradient(
                23deg, transparent, transparent 40px,
                ${arm.color}06 40px, ${arm.color}06 41px
              ),
              repeating-linear-gradient(
                -47deg, transparent, transparent 55px,
                ${arm.color}04 55px, ${arm.color}04 56px
              )
            `,
            pointerEvents: 'none',
          }} />

          <div style={{ position: 'relative', zIndex: 1 }}>
            {/* Row: category badge + skill name */}
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '1rem', marginBottom: '0.9rem', flexWrap: 'wrap' }}>
              {/* Category badge */}
              <span style={{
                fontFamily:    '"Cormorant Garamond", serif',
                fontSize:      'clamp(0.55rem, 1.1vw, 0.70rem)',
                letterSpacing: '0.40em',
                textTransform: 'uppercase',
                fontStyle:     'italic',
                color:         arm.color,
                opacity:       0.75,
                flexShrink:    0,
              }}>
                ❄ {arm.label}
              </span>

              {/* Divider line */}
              <div style={{
                flex:       1,
                height:     '1px',
                minWidth:   '20px',
                background: `linear-gradient(90deg, ${arm.color}55, transparent)`,
              }} />
            </div>

            {/* Skill name — HUGE */}
            <h2 style={{
              fontFamily:    '"Cinzel", serif',
              fontSize:      'clamp(2.2rem, 5.5vw, 4.2rem)',
              fontWeight:    '300',
              letterSpacing: '0.08em',
              color:         '#f0f9ff',
              margin:        '0 0 0.15rem',
              lineHeight:    1.0,
              textShadow:    `0 0 30px ${arm.color}88, 0 0 60px ${arm.color}44`,
            }}>
              {skill.label}
            </h2>

            {/* Proficiency number */}
            <div style={{
              display:     'flex',
              alignItems:  'baseline',
              gap:         '0.5rem',
              marginBottom:'1.4rem',
            }}>
              <span style={{
                fontFamily:    '"Cinzel", serif',
                fontSize:      'clamp(2.8rem, 6vw, 4.8rem)',
                fontWeight:    '300',
                color:         arm.color,
                lineHeight:    1.0,
                textShadow:    `0 0 20px ${arm.color}cc`,
                transition:    'all 0.5s ease',
              }}>
                {pct}
              </span>
              <span style={{
                fontFamily:    '"Cormorant Garamond", serif',
                fontSize:      'clamp(1rem, 2vw, 1.4rem)',
                fontStyle:     'italic',
                color:         `${arm.color}99`,
                marginBottom:  '0.3rem',
              }}>
                %
              </span>
              <span style={{
                fontFamily:    '"Cormorant Garamond", serif',
                fontSize:      'clamp(0.65rem, 1.2vw, 0.85rem)',
                fontStyle:     'italic',
                color:         'rgba(186,230,253,0.45)',
                marginLeft:    '0.3rem',
                marginBottom:  '0.2rem',
              }}>
                proficiency
              </span>
            </div>

            {/* Progress bar — ice crack filling with light */}
            <div style={{ marginBottom: '1.2rem' }}>
              {/* Track */}
              <div style={{
                width:        '100%',
                height:       '6px',
                background:   'rgba(255,255,255,0.06)',
                borderRadius: '1px',
                overflow:     'hidden',
                position:     'relative',
              }}>
                {/* Fill */}
                <div style={{
                  position:     'absolute',
                  top: 0, left: 0, bottom: 0,
                  width:        `${barWidth}%`,
                  background:   `linear-gradient(90deg, ${arm.accentColor}, #818cf8 50%, ${arm.color})`,
                  boxShadow:    `0 0 12px ${arm.accentColor}, 0 0 24px ${arm.accentColor}88`,
                  borderRadius: '1px',
                  transition:   'width 1.1s cubic-bezier(0.34,1.56,0.64,1)',
                }} />
                {/* Crack segments */}
                {Array.from({ length: 8 }).map((_, ci) => (
                  <div key={ci} style={{
                    position:  'absolute',
                    top: 0, bottom: 0,
                    left:      `${(ci+1) * (100/9)}%`,
                    width:     '1px',
                    background:'rgba(200,240,255,0.18)',
                    transform: `rotate(${ci % 2 === 0 ? 15 : -15}deg)`,
                  }} />
                ))}
                {/* Shimmer sweep */}
                <div style={{
                  position:   'absolute',
                  top: 0, bottom: 0,
                  width:      '30%',
                  background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.15), transparent)',
                  animation:  'shimmer 2.5s ease-in-out infinite',
                  left:       '-30%',
                }} />
              </div>

              {/* Skill list for this category — all shown with relative brightness */}
              <div style={{
                display:       'flex',
                gap:           '0.6rem',
                marginTop:     '0.8rem',
                flexWrap:      'wrap',
              }}>
                {arm.skills.map(s => (
                  <div key={s.id} style={{
                    fontFamily:    '"Cormorant Garamond", serif',
                    fontStyle:     'italic',
                    fontSize:      'clamp(0.62rem, 1.1vw, 0.78rem)',
                    letterSpacing: '0.06em',
                    color:         s.id === skill.id ? arm.color : 'rgba(186,230,253,0.38)',
                    borderBottom:  s.id === skill.id ? `1px solid ${arm.color}88` : '1px solid transparent',
                    paddingBottom: '1px',
                    transition:    'color 0.3s ease',
                    fontWeight:    s.id === skill.id ? '600' : '300',
                    textShadow:    s.id === skill.id ? `0 0 12px ${arm.color}` : 'none',
                  }}>
                    {s.label}
                  </div>
                ))}
              </div>
            </div>

            {/* Bottom divider */}
            <div style={{
              height:     '1px',
              background: `linear-gradient(90deg, transparent, ${arm.color}44 30%, ${arm.color}66 50%, ${arm.color}44 70%, transparent)`,
              marginBottom: '0.75rem',
            }} />

            {/* Instruction hint */}
            <p style={{
              fontFamily:    '"Cormorant Garamond", serif',
              fontSize:      'clamp(0.50rem, 0.9vw, 0.62rem)',
              letterSpacing: '0.28em',
              textTransform: 'uppercase',
              fontStyle:     'italic',
              color:         'rgba(165,243,252,0.28)',
              margin:        0,
              textAlign:     'center',
            }}>
              move to another shard or use arrow keys
            </p>
          </div>
        </div>

        {/* Corner brackets */}
        {[
          { top:'-4px', left:'-4px', borderTop:'1px solid', borderLeft:'1px solid' },
          { top:'-4px', right:'-4px', borderTop:'1px solid', borderRight:'1px solid' },
          { bottom:'-4px', left:'-4px', borderBottom:'1px solid', borderLeft:'1px solid' },
          { bottom:'-4px', right:'-4px', borderBottom:'1px solid', borderRight:'1px solid' },
        ].map((cs, ci) => (
          <div key={ci} style={{
            position:'absolute', width:'18px', height:'18px',
            borderColor:`${arm.color}88`, ...cs,
          }} />
        ))}
      </div>

      <style>{`
        @keyframes shimmer {
          0%   { left: -30%; }
          60%  { left: 120%; }
          100% { left: 120%; }
        }
      `}</style>
    </Html>
  )
}

// ── Crystal shard at arm tip (hover target) ───────────────────
const OCT_GEO = new THREE.OctahedronGeometry(0.08, 0)

function CrystalShard({ position, color, isHovered, isAnyHovered }) {
  const ref    = useRef()
  const scaleT = useRef(1)

  useFrame(({ clock }) => {
    if (!ref.current) return
    const t = clock.getElapsedTime()
    const pulse = 1.0 + Math.sin(t * 3.2) * 0.12
    const target = isHovered ? 2.8 : (isAnyHovered ? 0.6 : 1.0)
    scaleT.current += (target - scaleT.current) * 0.12
    ref.current.scale.setScalar(pulse * scaleT.current)
    ref.current.rotation.y = t * 1.4
    ref.current.rotation.x = t * 0.9
  })

  return (
    <mesh ref={ref} position={position} geometry={OCT_GEO}>
      <meshPhysicalMaterial
        color={color}
        emissive={color}
        emissiveIntensity={isHovered ? 3.0 : 0.6}
        roughness={0.0}
        metalness={0.2}
        transmission={isHovered ? 0.0 : 0.5}
        transparent
        opacity={isAnyHovered && !isHovered ? 0.3 : 1.0}
      />
    </mesh>
  )
}

// ── Single arm group ──────────────────────────────────────────
const SHARED_BOX = new THREE.BoxGeometry(1, 1, 1)
const HIT_GEO = new THREE.SphereGeometry(0.18, 16, 16)

function ArmGroup({ arm, segs, mat, isHovered, isAnyHovered, onPointerOver, onPointerOut, onPointerMove, rootScaleRef }) {
  const ref = useRef()
  const zRef = useRef(0)
  const hitRootRef = useRef()

  // Crystal positions (tips of outermost segments)
  const crystalPositions = useMemo(() => {
    const tips = segs.filter(s => s.depth === Math.max(...segs.map(s2=>s2.depth)))
    return tips.slice(0, 6).map(s => new THREE.Vector3(s.end.x, s.end.y, 0))
  }, [segs])

  const transforms = useMemo(() => segs.map(seg => {
    const s   = new THREE.Vector3(seg.start.x, seg.start.y, 0)
    const e   = new THREE.Vector3(seg.end.x,   seg.end.y,   0)
    const mid = s.clone().add(e).multiplyScalar(0.5)
    const dir = e.clone().sub(s)
    const len = dir.length()
    if (len < 0.001) return null
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1,0,0), dir.normalize())
    return { mid, q, len, thick: depthThick(seg.depth) }
  }).filter(Boolean), [segs])

  useFrame(() => {
    if (!ref.current) return
    const target = isHovered ? 2.0 : 0
    zRef.current += (target - zRef.current) * 0.08
    ref.current.position.z = zRef.current

    // Keep hover targets practical even when the snowflake is very small.
    if (hitRootRef.current && rootScaleRef?.current) {
      const rootScale = Math.max(0.04, rootScaleRef.current)
      const hitScale = THREE.MathUtils.clamp(0.55 / rootScale, 1, 12)
      hitRootRef.current.scale.setScalar(hitScale)
    }
  })

  return (
    <group ref={ref} onPointerOver={onPointerOver} onPointerOut={onPointerOut} onPointerMove={onPointerMove}>
      {transforms.map((tr, i) => (
        <mesh key={i} geometry={SHARED_BOX} material={mat}
          position={tr.mid} quaternion={tr.q} scale={[tr.len, tr.thick, tr.thick]} />
      ))}
      {/* Crystal shards at arm tips */}
      {crystalPositions.map((pos, ci) => (
        <CrystalShard
          key={ci}
          position={pos}
          color={arm.color}
          isHovered={isHovered}
          isAnyHovered={isAnyHovered}
        />
      ))}

      {/* Invisible hit spheres make hover usable when the fractal is tiny on screen. */}
      <group ref={hitRootRef}>
        {crystalPositions.map((pos, ci) => (
          <mesh
            key={`hit-${ci}`}
            geometry={HIT_GEO}
            position={pos}
            onPointerOver={onPointerOver}
            onPointerMove={onPointerMove}
            onPointerOut={onPointerOut}
          >
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

// ── Main SnowflakeFractal ─────────────────────────────────────
export function SnowflakeFractal({ revealProgress = 0, dissolveProgress = 0, keyboardEnabled = true, interactionEnabled = true }) {
  const rootRef  = useRef()
  const scaleRef = useRef(0.04)  // starts tiny
  const [hovered, setHovered] = useState(null)

  const materials = useMemo(() => {
    const m = {}
    SKILL_ARMS.forEach(arm => { m[arm.id] = createArmMaterial(arm.color) })
    return m
  }, [])

  const maxDepth = useMemo(() => {
    if (revealProgress < 0.08) return 0
    if (revealProgress < 0.30) return 1
    if (revealProgress < 0.55) return 2
    return 3
  }, [revealProgress])

  const armGroups = useMemo(() => buildAll(maxDepth), [maxDepth])

  useFrame(({ clock }) => {
    const t   = clock.getElapsedTime()
    const p   = revealProgress
    const any = !!hovered

    // Smooth scale: tiny seed → huge fractal
    // Target scale: 0.04 at p=0, up to 1.8 at p=1 (dramatic size arc)
    const targetScale = 0.04 + Math.pow(p, 0.6) * 1.76
    scaleRef.current += (targetScale - scaleRef.current) * 0.06

    SKILL_ARMS.forEach((arm, i) => {
      const mat   = materials[arm.id]
      mat.uniforms.uTime.value = t
      const delay  = (i / SKILL_ARMS.length) * 0.15
      const reveal = Math.min(1, Math.max(0, (p - delay) / (1.0 - delay)))
      mat.uniforms.uReveal.value = reveal
      const isThis = hovered?.arm.id === arm.id
      mat.uniforms.uDim.value      += ((any && !isThis ? 0.90 : 0) - mat.uniforms.uDim.value) * 0.07
      mat.uniforms.uHighlight.value = isThis ? 1 : 0
    })

    if (rootRef.current) {
      rootRef.current.rotation.z = t * 0.042
      rootRef.current.scale.setScalar(
        dissolveProgress > 0
          ? scaleRef.current * Math.max(0.01, 1 - dissolveProgress * 0.5)
          : scaleRef.current
      )
      if (dissolveProgress > 0) {
        rootRef.current.rotation.x = dissolveProgress * 0.9
      }
    }
  })

  const onHover = useCallback((arm, e) => {
    if (!interactionEnabled) return
    e.stopPropagation()
    const idx   = Math.floor(Math.abs(e.point.x + e.point.y) * 10) % arm.skills.length
    const skill = arm.skills[idx] || arm.skills[0]
    setHovered({ arm, skill, point: e.point })
  }, [interactionEnabled])

  const onUnhover = useCallback((e) => {
    e?.stopPropagation()
    setHovered(null)
  }, [])

  useEffect(() => {
    if (!interactionEnabled) {
      setHovered(null)
    }
  }, [interactionEnabled])

  useEffect(() => {
    if (!keyboardEnabled) return

    const onKeyDown = (event) => {
      const { key } = event
      const isArrow = key === 'ArrowLeft' || key === 'ArrowRight' || key === 'ArrowUp' || key === 'ArrowDown'
      const isAction = key === 'Enter' || key === ' '
      const isEscape = key === 'Escape'
      if (!isArrow && !isAction && !isEscape) return

      event.preventDefault()

      if (isEscape) {
        setHovered(null)
        return
      }

      const currentArmIndex = hovered ? SKILL_ARMS.findIndex((arm) => arm.id === hovered.arm.id) : 0
      const safeArmIndex = currentArmIndex < 0 ? 0 : currentArmIndex
      const currentSkillIndex = hovered
        ? hovered.arm.skills.findIndex((skill) => skill.id === hovered.skill.id)
        : 0
      const safeSkillIndex = currentSkillIndex < 0 ? 0 : currentSkillIndex

      let nextArmIndex = safeArmIndex
      let nextSkillIndex = safeSkillIndex

      if (key === 'ArrowRight') {
        nextArmIndex = (safeArmIndex + 1) % SKILL_ARMS.length
      } else if (key === 'ArrowLeft') {
        nextArmIndex = (safeArmIndex - 1 + SKILL_ARMS.length) % SKILL_ARMS.length
      } else if (key === 'ArrowDown') {
        const arm = SKILL_ARMS[safeArmIndex]
        nextSkillIndex = (safeSkillIndex + 1) % arm.skills.length
      } else if (key === 'ArrowUp') {
        const arm = SKILL_ARMS[safeArmIndex]
        nextSkillIndex = (safeSkillIndex - 1 + arm.skills.length) % arm.skills.length
      } else if (isAction && !hovered) {
        nextArmIndex = 0
        nextSkillIndex = 0
      }

      const nextArm = SKILL_ARMS[nextArmIndex]
      const boundedSkillIndex = Math.min(nextSkillIndex, nextArm.skills.length - 1)
      const nextSkill = nextArm.skills[boundedSkillIndex] || nextArm.skills[0]
      setHovered({ arm: nextArm, skill: nextSkill, point: null })
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [hovered, keyboardEnabled])

  return (
    <group ref={rootRef}>
      {/* Centre gem */}
      <mesh rotation={[Math.PI/2, 0, 0]}>
        <cylinderGeometry args={[0.14, 0.14, 0.04, 6]} />
        <meshPhysicalMaterial
          color="#E0F2FE" emissive="#7dd3fc" emissiveIntensity={0.5}
          transmission={0.85} roughness={0.04} transparent
          opacity={Math.min(1, revealProgress * 4)}
        />
      </mesh>

      {/* Arm groups */}
      {armGroups.map(({ arm, segs }, gi) => (
        <ArmGroup
          key={`${arm.id}-${gi}-${maxDepth}`}
          arm={arm}
          segs={segs}
          mat={materials[arm.id]}
          isHovered={hovered?.arm.id === arm.id}
          isAnyHovered={!!hovered}
          onPointerOver={(e) => onHover(arm, e)}
          onPointerMove={(e) => onHover(arm, e)}
          onPointerOut={onUnhover}
          rootScaleRef={scaleRef}
        />
      ))}

      {/* Cinematic skill panel */}
      {hovered && (
        <CinematicSkillPanel
          key={hovered.skill.id}
          arm={hovered.arm}
          skill={hovered.skill}
          point={hovered.point}
        />
      )}
    </group>
  )
}