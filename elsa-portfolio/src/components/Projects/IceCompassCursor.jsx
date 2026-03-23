// ============================================================
// IceCompassCursor.jsx — standalone component
//
// A real ice compass:
//   • Outer bezel ring with 72 tick marks (major/minor)
//   • Cardinal labels N / E / S / W in runic ice style
//   • Rotating compass rose with 8-pointed star
//   • Needle that tracks actual mouse movement direction
//     (it points where you're going, like a real compass)
//   • Inner crystal gem at centre
//   • All in SVG — crisp at any DPI
//   • Colour shifts to focused project's accent
// ============================================================

import { useRef, useEffect } from 'react'

export function IceCompassCursor({ mousePos, isHovering, focusedAccent }) {
  const wrapRef    = useRef()
  const needleRef  = useRef()
  const roseRef    = useRef()

  const smoothPos  = useRef({ x: -200, y: -200 })
  const prevPos    = useRef({ x: -200, y: -200 })
  const needleAngle = useRef(0)         // current needle direction (degrees)
  const targetAngle = useRef(0)         // target from velocity
  const roseAngle   = useRef(0)         // slow rose spin
  const rafRef     = useRef()

  const accent = focusedAccent || '#67E8F9'
  const SIZE   = 64   // outer diameter px
  const HALF   = SIZE / 2

  useEffect(() => {
    const tick = () => {
      const raw = mousePos.current

      // Smooth cursor follow
      smoothPos.current.x += (raw.x - smoothPos.current.x) * 0.14
      smoothPos.current.y += (raw.y - smoothPos.current.y) * 0.14

      // Compute velocity direction
      const dx = smoothPos.current.x - prevPos.current.x
      const dy = smoothPos.current.y - prevPos.current.y
      const speed = Math.sqrt(dx * dx + dy * dy)

      if (speed > 0.5) {
        // atan2 gives angle in radians; convert to degrees; 0° = right, 90° = down
        // Compass: we want 0° = up (North), so subtract 90°
        const rawAngle = Math.atan2(dy, dx) * (180 / Math.PI) + 90
        // Shortest-path interpolation to avoid 360→0 wrap spinning
        let diff = rawAngle - targetAngle.current
        while (diff > 180)  diff -= 360
        while (diff < -180) diff += 360
        targetAngle.current += diff * 0.08
      }

      // Needle snaps toward target
      let needleDiff = targetAngle.current - needleAngle.current
      while (needleDiff > 180)  needleDiff -= 360
      while (needleDiff < -180) needleDiff += 360
      needleAngle.current += needleDiff * 0.10

      // Rose spins slowly, speeds up when moving
      roseAngle.current += 0.18 + speed * 0.08

      prevPos.current.x = smoothPos.current.x
      prevPos.current.y = smoothPos.current.y

      // Apply transforms
      if (wrapRef.current) {
        wrapRef.current.style.transform =
          `translate(${smoothPos.current.x - HALF}px, ${smoothPos.current.y - HALF}px)`
      }
      if (needleRef.current) {
        needleRef.current.style.transform = `rotate(${needleAngle.current}deg)`
        needleRef.current.style.transformOrigin = `${HALF}px ${HALF}px`
      }
      if (roseRef.current) {
        roseRef.current.style.transform = `rotate(${roseAngle.current}deg)`
        roseRef.current.style.transformOrigin = `${HALF}px ${HALF}px`
      }

      rafRef.current = requestAnimationFrame(tick)
    }

    rafRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafRef.current)
  }, [mousePos, accent])

  // Build tick marks: 72 ticks (every 5°), 8 major (every 45°), 16 medium (every 22.5°)
  const ticks = []
  const R_OUTER = HALF - 2
  const R_MAJOR = HALF - 8
  const R_MED   = HALF - 6
  const R_MINOR = HALF - 5

  for (let i = 0; i < 72; i++) {
    const angle = (i / 72) * 360
    const rad   = (angle * Math.PI) / 180
    const isMajor  = i % 9 === 0   // every 45°
    const isMedium = i % 4 === 0   // every 20°
    const rInner   = isMajor ? R_MAJOR : isMedium ? R_MED : R_MINOR

    ticks.push({
      x1: HALF + Math.cos(rad) * rInner,
      y1: HALF + Math.sin(rad) * rInner,
      x2: HALF + Math.cos(rad) * R_OUTER,
      y2: HALF + Math.sin(rad) * R_OUTER,
      isMajor,
      isMedium,
    })
  }

  // Cardinal positions (N/E/S/W at 0/90/180/270°)
  const cardinals = [
    { label: 'N', angle: 0   },
    { label: 'E', angle: 90  },
    { label: 'S', angle: 180 },
    { label: 'W', angle: 270 },
  ].map(c => {
    const rad = ((c.angle - 90) * Math.PI) / 180
    const R_LABEL = HALF - 13
    return {
      label: c.label,
      x: HALF + Math.cos(rad) * R_LABEL,
      y: HALF + Math.sin(rad) * R_LABEL,
      isNorth: c.label === 'N',
    }
  })

  return (
    <div
      ref={wrapRef}
      style={{
        position:      'fixed',
        top:           0,
        left:          0,
        width:         `${SIZE}px`,
        height:        `${SIZE}px`,
        pointerEvents: 'none',
        zIndex:        9999,
        willChange:    'transform',
      }}
    >
      <svg
        width={SIZE}
        height={SIZE}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        style={{ overflow: 'visible' }}
      >
        <defs>
          {/* Radial glow gradient */}
          <radialGradient id="compassGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%"   stopColor={accent} stopOpacity="0.20" />
            <stop offset="100%" stopColor={accent} stopOpacity="0.00" />
          </radialGradient>

          {/* Needle gradient — red tip / blue tail */}
          <linearGradient id="needleGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%"   stopColor={accent}  stopOpacity="1" />
            <stop offset="48%"  stopColor={accent}  stopOpacity="0.8" />
            <stop offset="52%"  stopColor="#1a1a3e" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#2a2a5a" stopOpacity="0.7" />
          </linearGradient>

          {/* Ice crystal gradient for bezel */}
          <linearGradient id="bezelGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%"   stopColor={accent} stopOpacity="0.55" />
            <stop offset="50%"  stopColor={accent} stopOpacity="0.15" />
            <stop offset="100%" stopColor={accent} stopOpacity="0.45" />
          </linearGradient>
        </defs>

        {/* Background glow halo */}
        <circle cx={HALF} cy={HALF} r={HALF - 1}
          fill="url(#compassGlow)" />

        {/* Outer bezel ring */}
        <circle cx={HALF} cy={HALF} r={R_OUTER}
          fill="none"
          stroke={`${accent}99`}
          strokeWidth="1.2" />

        {/* Inner bezel ring */}
        <circle cx={HALF} cy={HALF} r={HALF - 14}
          fill="rgba(4,8,28,0.72)"
          stroke={`${accent}44`}
          strokeWidth="0.6" />

        {/* Tick marks */}
        {ticks.map((t, i) => (
          <line key={i}
            x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2}
            stroke={t.isMajor ? `${accent}ee` : t.isMedium ? `${accent}99` : `${accent}55`}
            strokeWidth={t.isMajor ? 1.4 : t.isMedium ? 0.9 : 0.6}
          />
        ))}

        {/* Cardinal labels */}
        {cardinals.map(c => (
          <text key={c.label}
            x={c.x} y={c.y}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={c.isNorth ? '5.5' : '4.5'}
            fontWeight={c.isNorth ? '700' : '400'}
            fontFamily="'Cinzel', serif"
            letterSpacing="0"
            fill={c.isNorth ? accent : `${accent}bb`}
            style={{ filter: c.isNorth ? `drop-shadow(0 0 3px ${accent})` : 'none' }}
          >
            {c.label}
          </text>
        ))}

        {/* ── Rotating compass rose (8-pt star) ── */}
        <g ref={roseRef}>
          {/* 8 arms */}
          {Array.from({ length: 8 }, (_, i) => {
            const a = (i / 8) * Math.PI * 2
            const isCardinal = i % 2 === 0
            const rTip = isCardinal ? HALF - 17 : HALF - 20
            const rBase = 3.5
            const bAngle = a + Math.PI / 2
            return (
              <polygon key={i}
                points={`
                  ${HALF + Math.cos(a) * rTip},${HALF + Math.sin(a) * rTip}
                  ${HALF + Math.cos(a - 0.22) * rBase},${HALF + Math.sin(a - 0.22) * rBase}
                  ${HALF},${HALF}
                  ${HALF + Math.cos(a + 0.22) * rBase},${HALF + Math.sin(a + 0.22) * rBase}
                `}
                fill={isCardinal ? `${accent}88` : `${accent}44`}
                stroke={`${accent}66`}
                strokeWidth="0.4"
              />
            )
          })}
        </g>

        {/* ── Compass needle (velocity-tracking, separate layer) ── */}
        <g ref={needleRef}>
          {/* North point — bright accent */}
          <polygon
            points={`
              ${HALF},${HALF - 18}
              ${HALF - 3.5},${HALF + 2}
              ${HALF},${HALF + 5}
              ${HALF + 3.5},${HALF + 2}
            `}
            fill={accent}
            stroke={`${accent}cc`}
            strokeWidth="0.5"
            style={{ filter: `drop-shadow(0 0 4px ${accent})` }}
          />
          {/* South point — dark blue-grey */}
          <polygon
            points={`
              ${HALF},${HALF + 18}
              ${HALF - 3},${HALF + 2}
              ${HALF},${HALF - 5}
              ${HALF + 3},${HALF + 2}
            `}
            fill="#1a2655"
            stroke="#2a3880"
            strokeWidth="0.5"
          />
          {/* Centre pivot circle */}
          <circle cx={HALF} cy={HALF} r="2.8"
            fill="#0a1428"
            stroke={`${accent}cc`}
            strokeWidth="0.8" />
          <circle cx={HALF} cy={HALF} r="1.2"
            fill={accent}
            style={{ filter: `drop-shadow(0 0 3px ${accent})` }}
          />
        </g>

        {/* Scale up inner ring on hover */}
        <circle cx={HALF} cy={HALF} r="5"
          fill="none"
          stroke={isHovering ? `${accent}cc` : `${accent}44`}
          strokeWidth={isHovering ? "1.5" : "0.8"}
          style={{ transition: 'all 0.25s ease' }}
        />

        {/* "Explore" label arc — only on hover */}
        {isHovering && (
          <>
            <path id="topArc"
              d={`M ${HALF - 24},${HALF} A 24,24 0 0,1 ${HALF + 24},${HALF}`}
              fill="none"
            />
            <text fontSize="4.5" fontFamily="'Cormorant Garamond', serif"
              fontStyle="italic" fill={`${accent}99`} letterSpacing="2">
              <textPath href="#topArc" startOffset="50%" textAnchor="middle">
                EXPLORE
              </textPath>
            </text>
          </>
        )}
      </svg>
    </div>
  )
}