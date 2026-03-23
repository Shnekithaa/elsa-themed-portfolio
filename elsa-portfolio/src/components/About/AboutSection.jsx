// ============================================================
// AboutSection — JavaScript-driven fixed positioning
//
// Strategy: Instead of relying on CSS sticky (which breaks
// with many ancestor configurations), we use a simpler approach:
//
//   • Outer div is 500vh — creates the scroll space
//   • Inner div is position:fixed when in view, static otherwise
//   • JavaScript scroll listener handles show/hide/progress
//
// This works 100% regardless of ancestor overflow settings.
// ============================================================
import { useRef, useEffect, useState, useCallback } from 'react'
import { AboutScene }     from './AboutScene'
import { ABOUT_SEGMENTS } from './EtchedText'
import styles             from './AboutSection.module.css'

function playFrostSound() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)()
    const freqs = [880, 1320, 2200, 3300]
    freqs.forEach((freq, i) => {
      const osc  = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, ctx.currentTime)
      osc.frequency.exponentialRampToValueAtTime(freq * 0.5, ctx.currentTime + 0.4)
      gain.gain.setValueAtTime(0.06 / (i + 1), ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5)
      osc.start(ctx.currentTime + i * 0.02)
      osc.stop(ctx.currentTime + 0.6)
    })
    const bufSize = ctx.sampleRate * 0.15
    const buf     = ctx.createBuffer(1, bufSize, ctx.sampleRate)
    const data    = buf.getChannelData(0)
    for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * 0.3
    const noise     = ctx.createBufferSource()
    const noiseGain = ctx.createGain()
    const filter    = ctx.createBiquadFilter()
    noise.buffer = buf
    filter.type = 'highpass'
    filter.frequency.value = 4000
    noise.connect(filter)
    filter.connect(noiseGain)
    noiseGain.connect(ctx.destination)
    noiseGain.gain.setValueAtTime(0.15, ctx.currentTime)
    noiseGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15)
    noise.start()
  } catch (e) { /* audio unavailable */ }
}

export function AboutSection() {
  const outerRef    = useRef()
  const panelRef    = useRef()
  const progressRef = useRef(0)
  const textGlowRef = useRef(new Array(6).fill(0))
  const whiteoutRef = useRef(0)

  const [visible,         setVisible]         = useState(false)
  const [whiteoutOpacity, setWhiteoutOpacity] = useState(0)
  const [activeLabel,     setActiveLabel]     = useState('')
  const [dotOpacities,    setDotOpacities]    = useState(new Array(6).fill(0.3))

  const onScroll = useCallback(() => {
    const el = outerRef.current
    if (!el) return

    const rect    = el.getBoundingClientRect()
    const elH     = el.offsetHeight        // 500vh
    const winH    = window.innerHeight

    // Is the outer div currently in the viewport scroll zone?
    const inZone  = rect.top <= 0 && rect.bottom >= winH

    setVisible(inZone)

    if (!inZone) return

    // Progress: 0 when we just entered, 1 when about to leave
    const scrolled = -rect.top                      // how far past the top edge
    const travelH  = elH - winH
    const p        = Math.min(Math.max(scrolled / travelH, 0), 1)

    progressRef.current = p

    const newGlows  = new Array(6).fill(0)
    const newDotOps = new Array(6).fill(0.3)
    let   label     = ''

    ABOUT_SEGMENTS.forEach((seg, i) => {
      const segP = Math.abs(seg.zPos) / 60
      const dist = Math.abs(p - segP)
      const glow = Math.max(0, 1 - dist * 7)
      newGlows[i]  = glow
      newDotOps[i] = 0.28 + glow * 0.72
      if (glow > 0.45) label = seg.title
    })

    textGlowRef.current = newGlows
    setDotOpacities([...newDotOps])
    if (label) setActiveLabel(label)

    const wo = p > 0.92 ? Math.min((p - 0.92) / 0.08, 1) : 0
    whiteoutRef.current = wo
    setWhiteoutOpacity(wo)
  }, [])

  useEffect(() => {
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [onScroll])

  return (
    // Outer: 500vh tall — this is what creates the scroll space
    <div ref={outerRef} className={styles.outer}>

      {/* Panel: fixed to viewport while outer is in scroll zone */}
      <div
        ref={panelRef}
        className={styles.panel}
        style={{ display: visible ? 'block' : 'none' }}
      >
        <AboutScene
          progressRef={progressRef}
          textGlowRef={textGlowRef}
          whiteoutRef={whiteoutRef}
          onWhiteout={() => {}}
        />

        <GlassCards progressRef={progressRef} />

        <div className={styles.sectionLabel}>
          <span className={styles.labelEyebrow}>❄ Chapter II</span>
          <span className={styles.labelTitle}>Ahtohallan</span>
          <span className={styles.labelSub}>The Memory River</span>
        </div>

        {activeLabel && (
          <div className={styles.memoryIndicator} key={activeLabel}>
            <span className={styles.memoryDot} />
            <span className={styles.memoryText}>{activeLabel}</span>
          </div>
        )}

        <div className={styles.progressTrack}>
          {ABOUT_SEGMENTS.map((_, i) => (
            <div
              key={i}
              className={styles.progressDot}
              style={{
                opacity:   dotOpacities[i],
                transform: `scale(${dotOpacities[i] > 0.75 ? 1.5 : 1})`,
              }}
            />
          ))}
        </div>

        <div className={styles.whiteout} style={{ opacity: whiteoutOpacity }} />

        <div className={styles.scrollHint}>
          <div className={styles.scrollLine} />
          <span>dive deeper</span>
        </div>
      </div>

    </div>
  )
}

function GlassCards({ progressRef }) {
  const [cards,   setCards]   = useState([])
  const [burstId, setBurstId] = useState(null)
  const rafRef = useRef()

  useEffect(() => {
    const tick = () => {
      const p   = progressRef.current
      const vis = ABOUT_SEGMENTS.map(seg => {
        const segP    = Math.abs(seg.zPos) / 60
        const dist    = Math.abs(p - segP)
        const opacity = Math.max(0, 1 - dist * 8)
        const blur    = Math.max(0, dist * 20)
        return { ...seg, opacity, blur }
      }).filter(s => s.opacity > 0.01)
      setCards(vis)
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafRef.current)
  }, [progressRef])

  return (
    <div className={styles.cardsLayer}>
      {cards.map(seg => (
        <GlassCard
          key={seg.id}
          seg={seg}
          isBursting={burstId === seg.id}
          onHover={() => { setBurstId(seg.id); playFrostSound() }}
          onLeave={() => setBurstId(null)}
        />
      ))}
    </div>
  )
}

function GlassCard({ seg, isBursting, onHover, onLeave }) {
  const isLeft = seg.side === 'left'
  // Re-key the burst elements so animation re-triggers each focus
  const burstKey = isBursting ? Date.now() : 0

  return (
    <div
      className={[
        styles.glassCard,
        isLeft ? styles.cardLeft : styles.cardRight,
        seg.opacity > 0.7 ? styles.cardActive : '',
        isBursting ? styles.cardBurst : '',
      ].join(' ')}
      style={{
        opacity:    seg.opacity,
        filter:     `blur(${seg.blur}px)`,
        transition: 'filter 0.5s ease, opacity 0.5s ease',
      }}
      onMouseEnter={onHover}
      onMouseLeave={onLeave}
      onFocus={onHover}
      onBlur={onLeave}
    >
      {/* Frost crack burst — triggers on focus/hover */}
      {isBursting && (
        <div key={burstKey}>
          {/* Frosted glass overlay */}
          <div className={styles.frostOverlay} />
          {/* Radiating crack lines */}
          <div className={styles.burstWrap}>
            {Array.from({ length: 12 }, (_, i) => (
              <div key={i} className={styles.shard} style={{ '--i': i }} />
            ))}
          </div>
        </div>
      )}

      <div className={styles.cardInner}>
        <p className={styles.cardEyebrow}>{seg.title}</p>
        <div className={styles.cardDivider} />
        {seg.lines.map((line, i) => (
          <p key={i} className={i === 0 ? styles.cardTitle : styles.cardBody}>
            {line}
          </p>
        ))}
      </div>
      <span className={`${styles.corner} ${styles.cTL}`} />
      <span className={`${styles.corner} ${styles.cTR}`} />
      <span className={`${styles.corner} ${styles.cBL}`} />
      <span className={`${styles.corner} ${styles.cBR}`} />
    </div>
  )
}