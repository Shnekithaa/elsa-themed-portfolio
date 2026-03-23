// ============================================================
// ProjectCard.jsx — standalone interactive card component
//
// Interactions:
//
// 1. 3D HOLOGRAPHIC TILT
//    The card rotates in 3D following the cursor within its
//    bounds. Uses CSS perspective + rotateX/rotateY.
//    A specular "sheen" gradient sweeps across the face as the
//    tilt changes — like light catching a faceted ice surface.
//    The sheen is cyan-to-violet iridescent, matching the theme.
//
// 2. ICE CRACK REVEAL
//    When the card first appears, 8 SVG crack lines animate
//    from zero length to full, radiating from the globe-side
//    edge. They look like the card is crystallising out of
//    frozen air. They fade after 2s, leaving just a faint trace.
//
// 3. FROST BREATH
//    On hover, a CSS keyframe spawns tiny circle particles that
//    drift upward from the bottom — condensation on cold glass.
//
// 4. TECH PILL HOVER
//    Each pill lifts with a glow + shows a tiny ❄ prefix.
//    Pills stagger their entrance (each 40ms apart).
//
// 5. LINK BUTTON
//    Full-width on hover, with a ripple effect on click.
// ============================================================

import { useRef, useState, useEffect, useCallback } from 'react'
import { Html } from '@react-three/drei'

// ── Stagger reveal ────────────────────────────────────────────
function useStaggeredReveal(visible, count, stepMs = 75) {
  const [revealed, setRevealed] = useState(0)
  useEffect(() => {
    if (!visible) { setRevealed(0); return }
    const timers = Array.from({ length: count }, (_, i) =>
      setTimeout(() => setRevealed(i + 1), i * stepMs + 60)
    )
    return () => timers.forEach(clearTimeout)
  }, [visible, count, stepMs])
  return revealed
}

// ── SVG crack lines ───────────────────────────────────────────
function CrackLines({ accent, side, animate }) {
  const cracks = [
    { x1: side === 'left' ? '100%' : '0%', y1: '35%',  x2: '55%', y2: '20%', delay: 0   },
    { x1: side === 'left' ? '100%' : '0%', y1: '50%',  x2: '40%', y2: '55%', delay: 80  },
    { x1: side === 'left' ? '100%' : '0%', y1: '65%',  x2: '60%', y2: '80%', delay: 140 },
    { x1: side === 'left' ? '95%'  : '5%', y1: '30%',  x2: '30%', y2: '15%', delay: 50  },
    { x1: side === 'left' ? '90%'  : '10%',y1: '70%',  x2: '25%', y2: '85%', delay: 200 },
    { x1: side === 'left' ? '85%'  : '15%',y1: '45%',  x2: '50%', y2: '35%', delay: 120 },
    { x1: side === 'left' ? '80%'  : '20%',y1: '60%',  x2: '65%', y2: '75%', delay: 170 },
    { x1: side === 'left' ? '75%'  : '25%',y1: '40%',  x2: '20%', y2: '50%', delay: 90  },
  ]

  return (
    <svg style={{
      position: 'absolute', inset: 0, width: '100%', height: '100%',
      pointerEvents: 'none', zIndex: 0, overflow: 'visible',
    }}>
      {cracks.map((c, i) => (
        <line key={i}
          x1={c.x1} y1={c.y1} x2={c.x2} y2={c.y2}
          stroke={accent}
          strokeWidth="0.6"
          strokeLinecap="round"
          opacity={animate ? 0.35 : 0}
          style={{
            transition: `opacity 0.4s ease ${c.delay}ms, stroke-dashoffset 0.6s ease ${c.delay}ms`,
            strokeDasharray: '200',
            strokeDashoffset: animate ? '0' : '200',
          }}
        />
      ))}
      {/* Small diamond chips at crack tips */}
      {cracks.slice(0, 4).map((c, i) => (
        <circle key={`chip-${i}`}
          cx={c.x2} cy={c.y2} r="1.5"
          fill={accent}
          opacity={animate ? 0.55 : 0}
          style={{ transition: `opacity 0.3s ease ${c.delay + 300}ms` }}
        />
      ))}
    </svg>
  )
}

// ── Frost breath particles ────────────────────────────────────
function FrostBreath({ accent, active }) {
  const count = 12
  return (
    <div style={{
      position: 'absolute', bottom: 0, left: 0, right: 0,
      height: '60px', overflow: 'hidden', pointerEvents: 'none', zIndex: 0,
    }}>
      {Array.from({ length: count }, (_, i) => {
        const left    = 5 + (i / count) * 90
        const delay   = (i * 0.18).toFixed(2)
        const size    = 2 + Math.random() * 3
        const dur     = (1.8 + Math.random() * 1.4).toFixed(2)
        return (
          <div key={i} style={{
            position:     'absolute',
            bottom:       `${Math.random() * 8}px`,
            left:         `${left}%`,
            width:        `${size}px`,
            height:       `${size}px`,
            borderRadius: '50%',
            background:   accent,
            opacity:      active ? 0 : 0,
            boxShadow:    `0 0 4px ${accent}`,
            animation:    active
              ? `frostRise ${dur}s ease-out ${delay}s infinite`
              : 'none',
          }} />
        )
      })}
      <style>{`
        @keyframes frostRise {
          0%   { transform: translateY(0) scale(1);   opacity: 0.55; }
          70%  { opacity: 0.20; }
          100% { transform: translateY(-55px) scale(0.3); opacity: 0; }
        }
      `}</style>
    </div>
  )
}

// ── Iridescent sheen layer ────────────────────────────────────
// Moves with mouse position relative to card
function IridescentSheen({ mouseX, mouseY, active }) {
  const gx = active ? `${mouseX}%` : '50%'
  const gy = active ? `${mouseY}%` : '50%'
  return (
    <div style={{
      position:      'absolute',
      inset:         0,
      borderRadius:  '4px',
      background: `
        radial-gradient(circle 180px at ${gx} ${gy},
          rgba(167,243,208,0.12) 0%,
          rgba(103,232,249,0.09) 30%,
          rgba(129,140,248,0.07) 60%,
          transparent 80%
        )
      `,
      mixBlendMode:  'screen',
      pointerEvents: 'none',
      transition:    'background 0.05s linear',
      zIndex:        2,
    }} />
  )
}

// ── Main ProjectCard ──────────────────────────────────────────
export function ProjectCard({ project, visible, side }) {
  const cardRef     = useRef()
  const revealed    = useStaggeredReveal(visible, 6, 75)
  const [hovered,   setHovered]   = useState(false)
  const [tilt,      setTilt]      = useState({ x: 0, y: 0 })
  const [mouse,     setMouse]     = useState({ x: 50, y: 50 })
  const [crackAnim, setCrackAnim] = useState(false)
  const [ripple,    setRipple]    = useState(null)
  const [hovPill,   setHovPill]   = useState(null)

  // Fire crack animation once when card becomes visible
  useEffect(() => {
    if (visible) {
      const t = setTimeout(() => setCrackAnim(true), 200)
      // Fade cracks after 2.5s
      const t2 = setTimeout(() => setCrackAnim(false), 2700)
      return () => { clearTimeout(t); clearTimeout(t2) }
    } else {
      setCrackAnim(false)
    }
  }, [visible])

  // 3D tilt from mouse
  const onMouseMove = useCallback((e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const px   = (e.clientX - rect.left)  / rect.width   // 0–1
    const py   = (e.clientY - rect.top)   / rect.height  // 0–1
    // Tilt: ±12° on each axis
    setTilt({ x: (py - 0.5) * -14, y: (px - 0.5) * 14 })
    setMouse({ x: px * 100, y: py * 100 })
  }, [])

  const onMouseLeave = useCallback(() => {
    setHovered(false)
    setTilt({ x: 0, y: 0 })
    setMouse({ x: 50, y: 50 })
  }, [])

  // Ripple on link click
  const onLinkClick = useCallback((e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    setRipple({ x: e.clientX - rect.left, y: e.clientY - rect.top, key: Date.now() })
    setTimeout(() => setRipple(null), 600)
  }, [])

  const isLeft   = side === 'left'
  const cardSide = isLeft ? 'right' : 'left'

  if (!visible) return null

  const liftY = revealed >= 3 ? '-14px' : '4px'
  const { x: tx, y: ty } = tilt

  return (
    <Html
      position={[isLeft ? -1.05 : 1.05, 0.35, 0]}
      zIndexRange={[500, 400]}
      style={{ pointerEvents: revealed >= 1 ? 'auto' : 'none', userSelect: 'none' }}
      occlude={false}
    >
      <div style={{
        width: '320px', position: 'absolute',
        [cardSide]: '0px', top: '-90px',
        fontFamily: '"Cinzel", serif',
        opacity:    revealed >= 1 ? 1 : 0,
        transform:  `translateY(${liftY})`,
        transition: 'opacity 0.4s ease, transform 0.7s cubic-bezier(0.22,1,0.36,1)',
        // 3D perspective container
        perspective: '900px',
      }}>

        {/* ── The card itself — transforms in 3D ── */}
        <div
          ref={cardRef}
          style={{
            transform:        `rotateX(${tx}deg) rotateY(${ty}deg) scale(${hovered ? 1.025 : 1.0})`,
            transition:       hovered
              ? 'transform 0.08s linear'
              : 'transform 0.5s cubic-bezier(0.22,1,0.36,1)',
            transformStyle:   'preserve-3d',
            position:         'relative',
          }}
          onMouseEnter={() => setHovered(true)}
          onMouseMove={onMouseMove}
          onMouseLeave={onMouseLeave}
        >
          {/* Card shell */}
          <div style={{
            background:     'rgba(4, 9, 32, 0.94)',
            border:         `1px solid ${hovered ? project.accent+'44' : 'rgba(255,255,255,0.08)'}`,
            borderTop:      `1px solid ${project.accent}${hovered ? '99' : '44'}`,
            [isLeft ? 'borderRight' : 'borderLeft']:
              `2px solid ${project.accent}${hovered ? 'cc' : '77'}`,
            borderRadius:   '4px',
            padding:        '20px 22px 18px',
            backdropFilter: 'blur(28px)',
            boxShadow: hovered
              ? `0 0 70px ${project.accent}28, 0 28px 70px rgba(0,0,0,0.80), 0 0 0 1px ${project.accent}22`
              : `0 0 40px ${project.accent}14, 0 20px 50px rgba(0,0,0,0.65)`,
            position:       'relative',
            overflow:       'hidden',
            transition:     'box-shadow 0.35s ease, border-color 0.35s ease',
            cursor:         'none',
          }}>

            {/* Crack SVG layer */}
            <CrackLines accent={project.accent} side={side} animate={crackAnim} />

            {/* Iridescent sheen */}
            <IridescentSheen mouseX={mouse.x} mouseY={mouse.y} active={hovered} />

            {/* Frost breath particles at bottom */}
            <FrostBreath accent={project.accent} active={hovered} />

            {/* Base corner glow */}
            <div style={{
              position: 'absolute', inset: 0,
              background: `radial-gradient(ellipse 70% 50% at ${isLeft ? '100%' : '0%'} 0%,
                ${project.accent}${hovered ? '20' : '12'} 0%, transparent 70%)`,
              transition: 'background 0.4s ease',
              pointerEvents: 'none', zIndex: 1,
            }} />

            {/* Content */}
            <div style={{ position: 'relative', zIndex: 3 }}>

              {/* Category — step 1 */}
              <div style={{
                display: 'inline-flex', alignItems: 'center', gap: '6px',
                marginBottom: '10px',
                opacity:   revealed >= 1 ? 1 : 0,
                transform: revealed >= 1 ? 'none' : 'translateY(8px)',
                transition:'opacity 0.3s ease, transform 0.4s ease',
              }}>
                <div style={{
                  width: '5px', height: '5px', borderRadius: '50%',
                  background: project.accent,
                  boxShadow: `0 0 8px ${project.accent}, 0 0 16px ${project.accent}55`,
                  flexShrink: 0,
                  animation: hovered ? 'dotPulse 1.4s ease-in-out infinite' : 'none',
                }} />
                <span style={{
                  fontSize: '9px', letterSpacing: '0.32em', textTransform: 'uppercase',
                  color: project.accent, fontFamily: '"Cormorant Garamond", serif',
                  fontStyle: 'italic', opacity: 0.90,
                }}>
                  {project.subtitle}
                </span>
              </div>

              {/* Title — step 2 */}
              <h3 style={{
                margin: '0 0 10px', fontSize: '23px', fontWeight: '300',
                letterSpacing: '0.06em', lineHeight: 1.0, color: '#f0f9ff',
                textShadow: hovered
                  ? `0 0 30px ${project.accent}99, 0 0 60px ${project.accent}44`
                  : `0 0 18px ${project.accent}55`,
                opacity:   revealed >= 2 ? 1 : 0,
                transform: revealed >= 2 ? 'none' : 'translateY(10px)',
                transition:'opacity 0.35s ease 0.05s, transform 0.45s ease 0.05s, text-shadow 0.3s ease',
              }}>
                {project.title}
              </h3>

              {/* Crystalline divider line — step 3 */}
              <div style={{ position: 'relative', marginBottom: '12px' }}>
                <div style={{
                  height: '1px',
                  background: `linear-gradient(90deg, ${project.accent}99, ${project.accent}33, transparent)`,
                  width: revealed >= 3 ? '100%' : '0%',
                  transition: 'width 1.0s cubic-bezier(0.22,1,0.36,1)',
                }} />
                {/* Diamond ornament that slides in */}
                <div style={{
                  position: 'absolute', right: '0', top: '-3px',
                  width: '6px', height: '6px',
                  background: project.accent,
                  transform: 'rotate(45deg)',
                  opacity: revealed >= 3 ? 0.70 : 0,
                  boxShadow: `0 0 6px ${project.accent}`,
                  transition: 'opacity 0.4s ease 0.8s',
                }} />
              </div>

              {/* Description — step 4 */}
              <p style={{
                margin: '0 0 14px', fontSize: '12.5px', lineHeight: 1.75,
                color: 'rgba(210,235,255,0.82)',
                fontFamily: '"Cormorant Garamond", serif',
                fontStyle: 'italic', fontWeight: '300', letterSpacing: '0.01em',
                opacity:   revealed >= 4 ? 1 : 0,
                transform: revealed >= 4 ? 'none' : 'translateY(6px)',
                transition:'opacity 0.35s ease, transform 0.45s ease',
              }}>
                {project.description}
              </p>

              {/* Tech pills — step 5, each staggered */}
              <div style={{
                display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '16px',
                opacity:   revealed >= 5 ? 1 : 0,
                transform: revealed >= 5 ? 'none' : 'translateY(5px)',
                transition:'opacity 0.3s ease, transform 0.4s ease',
              }}>
                {project.tech.map((t, ti) => (
                  <span
                    key={t}
                    onMouseEnter={() => setHovPill(ti)}
                    onMouseLeave={() => setHovPill(null)}
                    style={{
                      padding:       '4px 10px',
                      border:        `1px solid ${hovPill === ti ? project.accent+'88' : project.accent+'30'}`,
                      borderRadius:  '2px',
                      fontSize:      '9.5px',
                      letterSpacing: '0.16em',
                      textTransform: 'uppercase',
                      color:         hovPill === ti ? project.accent : 'rgba(180,215,255,0.72)',
                      background:    hovPill === ti ? `${project.accent}1a` : 'transparent',
                      fontFamily:    '"Cormorant Garamond", serif',
                      fontStyle:     'italic',
                      cursor:        'none',
                      transform:     hovPill === ti ? 'translateY(-2px)' : 'none',
                      boxShadow:     hovPill === ti ? `0 4px 12px ${project.accent}22, 0 0 0 1px ${project.accent}33` : 'none',
                      transition:    'all 0.20s ease',
                      display:       'inline-flex',
                      alignItems:    'center',
                      gap:           '4px',
                    }}
                  >
                    {hovPill === ti && (
                      <span style={{ fontSize: '8px', opacity: 0.85 }}>❄</span>
                    )}
                    {t}
                  </span>
                ))}
              </div>

              {/* Link button — step 6 */}
              <div style={{
                opacity:   revealed >= 6 ? 1 : 0,
                transform: revealed >= 6 ? 'none' : 'translateY(5px)',
                transition:'opacity 0.3s ease, transform 0.4s ease',
              }}>
                <a
                  href={project.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={onLinkClick}
                  style={{
                    display:        'flex',
                    alignItems:     'center',
                    justifyContent: 'space-between',
                    padding:        '10px 14px',
                    background:     `${project.accent}14`,
                    border:         `1px solid ${project.accent}44`,
                    borderRadius:   '3px',
                    fontSize:       '9px',
                    letterSpacing:  '0.32em',
                    textTransform:  'uppercase',
                    color:          project.accent,
                    textDecoration: 'none',
                    pointerEvents:  'all',
                    cursor:         'none',
                    position:       'relative',
                    overflow:       'hidden',
                    fontFamily:     '"Cormorant Garamond", serif',
                    fontStyle:      'italic',
                    transition:     'background 0.25s ease, border-color 0.25s ease, padding 0.3s ease',
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.background   = `${project.accent}26`
                    e.currentTarget.style.borderColor  = `${project.accent}88`
                    e.currentTarget.style.paddingRight = '10px'
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.background   = `${project.accent}14`
                    e.currentTarget.style.borderColor  = `${project.accent}44`
                    e.currentTarget.style.paddingRight = '14px'
                  }}
                >
                  <span>Open Project</span>
                  <span style={{ display:'flex', alignItems:'center', gap:'5px' }}>
                    <svg width="11" height="11" viewBox="0 0 11 11" fill="none">
                      <path d="M1 10L10 1M10 1H4M10 1V7"
                        stroke={project.accent} strokeWidth="1.3"
                        strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </span>

                  {/* Click ripple */}
                  {ripple && (
                    <div key={ripple.key} style={{
                      position:     'absolute',
                      left:         ripple.x,
                      top:          ripple.y,
                      width:        '8px',
                      height:       '8px',
                      borderRadius: '50%',
                      background:   project.accent,
                      transform:    'translate(-50%, -50%) scale(0)',
                      opacity:      0.6,
                      animation:    'rippleOut 0.55s ease-out forwards',
                      pointerEvents:'none',
                    }} />
                  )}
                </a>
              </div>
            </div>
          </div>

          {/* Corner brackets — sharpen on hover */}
          {[
            { top:'-4px', left:'-4px',   borderTop:'1px solid', borderLeft:'1px solid' },
            { top:'-4px', right:'-4px',  borderTop:'1px solid', borderRight:'1px solid' },
            { bottom:'-4px', left:'-4px',  borderBottom:'1px solid', borderLeft:'1px solid' },
            { bottom:'-4px', right:'-4px', borderBottom:'1px solid', borderRight:'1px solid' },
          ].map((s, i) => (
            <div key={i} style={{
              position: 'absolute',
              width:    hovered ? '14px' : '10px',
              height:   hovered ? '14px' : '10px',
              borderColor: `${project.accent}${hovered ? 'bb' : '44'}`,
              transition: 'all 0.3s ease',
              ...s,
            }} />
          ))}
        </div>

        <style>{`
          @keyframes dotPulse {
            0%,100% { transform: scale(1);   opacity: 1; }
            50%      { transform: scale(1.8); opacity: 0.55; }
          }
          @keyframes rippleOut {
            to { transform: translate(-50%,-50%) scale(28); opacity: 0; }
          }
        `}</style>
      </div>
    </Html>
  )
}