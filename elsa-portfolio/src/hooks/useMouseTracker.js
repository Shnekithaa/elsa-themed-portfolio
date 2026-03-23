// ============================================================
// useMouseTracker — normalised mouse + velocity + spring lag
// ============================================================

import { useRef, useEffect } from 'react'
import { useSpring } from '@react-spring/web'

/**
 * Returns:
 *   mouse     — ref { x, y } raw  [-1, 1]
 *   spring    — { x, y } spring-lagged [-1, 1]
 *   velocity  — ref { x, y } per-frame delta
 *   clicks    — ref array of { x, y, time }
 */
export function useMouseTracker() {
  const rawMouse  = useRef({ x: 0, y: 0 })
  const velocity  = useRef({ x: 0, y: 0 })
  const prevMouse = useRef({ x: 0, y: 0 })
  const clicks    = useRef([])

  const [spring, api] = useSpring(() => ({
    x: 0, y: 0,
    config: {
      mass:      4,
      tension:   120,
      friction:  28,
    },
  }))

  useEffect(() => {
    const onMove = (e) => {
      const x =  (e.clientX / window.innerWidth)  * 2 - 1
      const y = -(e.clientY / window.innerHeight) * 2 + 1

      velocity.current.x  = x - prevMouse.current.x
      velocity.current.y  = y - prevMouse.current.y
      prevMouse.current   = { x, y }
      rawMouse.current    = { x, y }

      api.start({ x, y })
    }

    const onClick = (e) => {
      const x =  (e.clientX / window.innerWidth)  * 2 - 1
      const y = -(e.clientY / window.innerHeight) * 2 + 1
      clicks.current.push({ x, y, time: Date.now() })
      clicks.current = clicks.current.filter(c => Date.now() - c.time < 3000)
    }

    window.addEventListener('mousemove', onMove)
    window.addEventListener('click',     onClick)
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('click',     onClick)
    }
  }, [api])

  return { mouse: rawMouse, velocity, spring, clicks }
}