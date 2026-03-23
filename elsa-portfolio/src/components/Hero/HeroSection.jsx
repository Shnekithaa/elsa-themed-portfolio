// ============================================================
// HeroSection — 100vh, no scroll interception
// CRITICAL: removed onWheel / e.preventDefault() that was
// hijacking scroll and skipping the About sticky journey
// ============================================================
import { useRef, useEffect } from 'react'
import { useSpring } from '@react-spring/web'
import { HeroScene } from './HeroScene'
import { HeroTitle } from './HeroTitle'
import styles from './HeroSection.module.css'

export function HeroSection() {
  const mouseRef    = useRef({ x: 0, y: 0 })
  const velocityRef = useRef({ x: 0, y: 0 })
  const clicksRef   = useRef([])
  const prevMouse   = useRef({ x: 0, y: 0 })

  const [{ x: springX, y: springY }, api] = useSpring(() => ({
    x: 0, y: 0,
    config: { mass: 1, tension: 380, friction: 28 },
  }))

  // Hide native cursor
  useEffect(() => {
    const style = document.createElement('style')
    style.textContent = `*, html, body, canvas { cursor: none !important; }`
    document.head.appendChild(style)
    const kill = () => {
      document.querySelectorAll('canvas').forEach(c => { c.style.cursor = 'none' })
      document.body.style.cursor = 'none'
    }
    kill()
    const t1 = setTimeout(kill, 200)
    const t2 = setTimeout(kill, 600)
    return () => { style.remove(); clearTimeout(t1); clearTimeout(t2) }
  }, [])

  const handleMouseMove = (e) => {
    const x =  (e.clientX / window.innerWidth)  * 2 - 1
    const y = -(e.clientY / window.innerHeight) * 2 + 1
    velocityRef.current = { x: x - prevMouse.current.x, y: y - prevMouse.current.y }
    prevMouse.current   = { x, y }
    mouseRef.current    = { x, y }
    api.start({ x, y })
  }

  const handleClick = (e) => {
    const x =  (e.clientX / window.innerWidth)  * 2 - 1
    const y = -(e.clientY / window.innerHeight) * 2 + 1
    clicksRef.current.push({ x, y, time: Date.now() })
    if (clicksRef.current.length > 20) clicksRef.current.shift()
  }

  return (
    <section
      className={styles.section}
      onMouseMove={handleMouseMove}
      onClick={handleClick}
      style={{ cursor: 'none' }}
    >
      <HeroScene
        mouseRef={mouseRef}
        velocityRef={velocityRef}
        clicksRef={clicksRef}
        springX={springX}
        springY={springY}
      />
      <HeroTitle />
      <div className={styles.vignette} aria-hidden="true" />
    </section>
  )
}