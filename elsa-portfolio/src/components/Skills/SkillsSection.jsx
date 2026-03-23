// ============================================================
// SkillsSection.jsx — updated for redesigned snowflake
//
// Changes:
//   • Panel always visible when in scroll zone
//   • A scroll-progress arc indicator in bottom-right
//   • Phase labels updated to match size-growth narrative
//   • Camera eases back as snowflake grows (it expands toward you)
//   • Arm legend highlights based on which arms are visible
// ============================================================

import { useRef, useEffect, useState, useCallback } from 'react'
import { Canvas, useFrame, useThree }               from '@react-three/fiber'
import { Float }                                     from '@react-three/drei'
import * as THREE                                    from 'three'

import { SnowflakeFractal }  from './SnowflakeFractal'
import { AuroraBackground }  from './AuroraBackground'
import { DissolveParticles } from './DissolveParticles'
import { WispCursor }        from '../About/WispCursor'
import { SKILL_ARMS }        from './skillsData'
import styles                from './SkillsSection.module.css'

// ── Cursor-driven PointLight ──────────────────────────────────
function CursorLight({ mouseRef }) {
  const lightRef = useRef()
  const smooth   = useRef(new THREE.Vector3(0, 0, 4))
  const { camera } = useThree()
  useFrame(() => {
    if (!lightRef.current) return
    const ndc   = new THREE.Vector3(mouseRef.current.x, mouseRef.current.y, 0.5)
    const world = ndc.unproject(camera)
    const dir   = world.sub(camera.position).normalize()
    const tgt   = camera.position.clone().addScaledVector(dir, 4.0)
    smooth.current.lerp(tgt, 0.09)
    lightRef.current.position.copy(smooth.current)
  })
  return <pointLight ref={lightRef} color="#A5F3FC" intensity={7.0} distance={11} decay={2} />
}

// ── Camera — eases back as snowflake grows ────────────────────
function CameraRig({ progressRef }) {
  const { camera } = useThree()
  const smooth = useRef(0)
  useFrame(() => {
    smooth.current += (progressRef.current - smooth.current) * 0.055
    const p = smooth.current
    // As snowflake grows larger, camera pulls back to frame it
    camera.position.set(
      Math.sin(p * 0.25) * 0.4,
      Math.cos(p * 0.18) * 0.2,
      8.0 - p * 0.5     // slight pull-back as it grows
    )
    camera.lookAt(0, 0, 0)
  })
  return null
}

// ── 3D Scene ──────────────────────────────────────────────────
function SkillsScene({ progressRef, dissolveRef, mouseRef, keyboardEnabled, interactionEnabled }) {
  const [reveal,   setReveal]   = useState(0)
  const [dissolve, setDissolve] = useState(0)
  useFrame(() => {
    setReveal(progressRef.current)
    setDissolve(dissolveRef.current)
  })
  return (
    <>
      <AuroraBackground />
      <ambientLight intensity={0.07} color="#0a1428" />
      <pointLight color="#1e40af" intensity={2.5} position={[0,4,2]}   distance={20} decay={2} />
      <pointLight color="#4c1d95" intensity={2.0} position={[-4,-2,1]} distance={18} decay={2} />
      <pointLight color="#0e7490" intensity={1.8} position={[4,-2,1]}  distance={18} decay={2} />
      <CursorLight mouseRef={mouseRef} />
      <CameraRig   progressRef={progressRef} />
      <Float speed={0.5} rotationIntensity={0.08} floatIntensity={0.08}>
        <SnowflakeFractal
          revealProgress={reveal}
          dissolveProgress={dissolve}
          keyboardEnabled={keyboardEnabled}
          interactionEnabled={interactionEnabled}
        />
      </Float>
      <DissolveParticles dissolveProgress={dissolve} />
      <WispCursor isHovering={false} />
    </>
  )
}

// ── Scroll arc indicator (SVG) ────────────────────────────────
function ScrollArc({ progress }) {
  const r  = 28
  const c  = 36
  const circ = 2 * Math.PI * r
  const dash = circ * Math.min(progress, 0.98)

  return (
    <svg width={c*2} height={c*2} style={{ display:'block', transform:'rotate(-90deg)' }}>
      <circle cx={c} cy={c} r={r} fill="none"
        stroke="rgba(165,243,252,0.10)" strokeWidth="1" />
      <circle cx={c} cy={c} r={r} fill="none"
        stroke="rgba(165,243,252,0.75)" strokeWidth="1.5"
        strokeDasharray={`${dash} ${circ}`}
        strokeLinecap="round"
        style={{ transition:'stroke-dasharray 0.1s linear', filter:'drop-shadow(0 0 4px rgba(165,243,252,0.6))' }}
      />
      <circle cx={c} cy={c} r={3} fill="rgba(165,243,252,0.80)"
        style={{ filter:'drop-shadow(0 0 4px rgba(165,243,252,0.9))' }}
      />
    </svg>
  )
}

// ── SkillsSection ─────────────────────────────────────────────
export function SkillsSection() {
  const outerRef    = useRef()
  const progressRef = useRef(0)
  const dissolveRef = useRef(0)
  const mouseRef    = useRef({ x: 0, y: 0 })

  const [visible,  setVisible]  = useState(false)
  const [progress, setProgress] = useState(0)
  const [phase,    setPhase]    = useState('')
  const [dotOps,   setDotOps]   = useState(new Array(6).fill(0.3))
  const [interactionReady, setInteractionReady] = useState(false)

  // Mouse tracking
  useEffect(() => {
    const mv = (e) => {
      mouseRef.current.x =  (e.clientX / window.innerWidth)  * 2 - 1
      mouseRef.current.y = -(e.clientY / window.innerHeight) * 2 + 1
    }
    window.addEventListener('mousemove', mv)
    return () => window.removeEventListener('mousemove', mv)
  }, [])

  // Scroll detection
  const onScroll = useCallback(() => {
    const el = outerRef.current
    if (!el) return
    const rect  = el.getBoundingClientRect()
    const elH   = el.offsetHeight
    const winH  = window.innerHeight
    const inZone = rect.top <= 0 && rect.bottom >= winH
    setVisible(inZone)
    if (!inZone) return

    const p = Math.min(Math.max(-rect.top / (elH - winH), 0), 1)
    progressRef.current = p
    setProgress(p)

    if      (p < 0.08) setPhase('A seed crystal in the dark…')
    else if (p < 0.28) setPhase('The first branches emerge…')
    else if (p < 0.52) setPhase('Geometry crystallises from nothing…')
    else if (p < 0.80) setPhase('Hover any arm to reveal a skill')
    else               setPhase('Dissolving into the cosmos…')

    dissolveRef.current = p > 0.85 ? (p - 0.85) / 0.15 : 0

    const newDots = SKILL_ARMS.map((_, i) => {
      const armP = (i / SKILL_ARMS.length) * 0.80
      return Math.max(0.22, 1 - Math.abs(p - armP) * 5)
    })
    setDotOps(newDots)
  }, [])

  useEffect(() => {
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [onScroll])

  useEffect(() => {
    if (!visible) {
      setInteractionReady(false)
      return
    }

    const onKeyDown = (event) => {
      const isActivateKey = event.key === 'Enter' || event.key === ' '
      if (!isActivateKey || interactionReady) return
      event.preventDefault()
      setInteractionReady(true)
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [visible, interactionReady])

  return (
    <div ref={outerRef} className={styles.outer}>
      <div className={styles.panel} style={{ display: visible ? 'block' : 'none' }}>

        {/* Canvas */}
        <Canvas
          className={styles.canvas}
          camera={{ position:[0,0,8], fov:65, near:0.1, far:200 }}
          gl={{
            antialias:true, alpha:false, powerPreference:'high-performance',
            toneMapping:THREE.ACESFilmicToneMapping, toneMappingExposure:0.85,
            outputColorSpace:THREE.SRGBColorSpace,
          }}
          onCreated={({ gl, scene }) => {
            gl.setClearColor(0x050914, 1)
            scene.background = new THREE.Color(0x050914)
          }}
          dpr={[1,1.5]}
          style={{ position:'absolute', inset:0, background:'#050914' }}
        >
          <SkillsScene
            progressRef={progressRef}
            dissolveRef={dissolveRef}
            mouseRef={mouseRef}
            keyboardEnabled={visible && interactionReady}
            interactionEnabled={interactionReady}
          />
        </Canvas>

        {/* Section header */}
        <div className={styles.sectionLabel}>
          <span className={styles.labelEyebrow}>❄ Chapter III</span>
          <span className={styles.labelTitle}>The Fractal Garden</span>
          <span className={styles.labelSub}>Crystallised skills & expertise</span>
        </div>

        {/* Arm legend */}
        <div className={styles.armLegend}>
          {SKILL_ARMS.map((arm, i) => (
            <div key={arm.id} className={styles.armLegendItem} style={{ opacity: dotOps[i] }}>
              <div className={styles.armDot} style={{
                background: arm.color,
                boxShadow:  `0 0 ${dotOps[i] > 0.7 ? 10 : 5}px ${arm.color}`,
                transform:  `scale(${dotOps[i] > 0.7 ? 1.5 : 1})`,
              }} />
              <span className={styles.armLegendLabel}>{arm.label}</span>
            </div>
          ))}
        </div>

        {/* Phase label */}
        {phase && (
          <div className={styles.phaseLabel} key={phase}>{phase}</div>
        )}

        {!interactionReady && (
          <div className={styles.keyboardGuide}>
            <span className={styles.guideTitle}>Controls</span>
            <div className={styles.keyRow}>
              <span className={styles.keyCap}>←</span>
              <span className={styles.keyCap}>→</span>
              <span>Switch arm</span>
            </div>
            <div className={styles.keyRow}>
              <span className={styles.keyCap}>↑</span>
              <span className={styles.keyCap}>↓</span>
              <span>Switch skill</span>
            </div>
            <div className={styles.keyRow}>
              <span className={styles.keyCap}>Esc</span>
              <span>Close panel</span>
            </div>
            <div className={styles.guideActions}>
              <span className={styles.guideText}>Press Enter to start</span>
              <button
                type="button"
                className={styles.guideButton}
                onClick={() => setInteractionReady(true)}
              >
                OK
              </button>
            </div>
          </div>
        )}

        {interactionReady && (
          <div className={styles.navigationHint}>
            <span>Hover shards or use arrow keys</span>
            <span>Esc closes the active skill panel</span>
          </div>
        )}

        {/* Scroll arc + progress */}
        <div style={{
          position:'absolute', bottom:'clamp(1.2rem,2.5vh,2rem)',
          right:'clamp(1.2rem,2.5vw,2rem)',
          display:'flex', flexDirection:'column', alignItems:'center',
          gap:'0.3rem', zIndex:20, pointerEvents:'none',
        }}>
          <ScrollArc progress={progress} />
          <span style={{
            fontFamily:'"Cinzel",serif', fontSize:'0.46rem',
            letterSpacing:'0.30em', textTransform:'uppercase',
            color:'rgba(165,243,252,0.45)',
          }}>
            {Math.round(progress * 100)}%
          </span>
        </div>

        {/* Scroll hint (only early) */}
        {progress < 0.15 && (
          <div className={styles.scrollHint}>
            <div className={styles.scrollLine} />
            <span>scroll to grow</span>
          </div>
        )}
      </div>
    </div>
  )
}