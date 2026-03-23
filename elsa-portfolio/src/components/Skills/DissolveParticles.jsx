// ============================================================
// DissolveParticles.jsx — snowflake exit rain
//
// Fix: only renders when dissolveProgress > 0.02 to prevent
// particles showing at page load. Particles are lazy-initialized.
// ============================================================

import { useRef, useMemo } from 'react'
import { useFrame }        from '@react-three/fiber'
import * as THREE          from 'three'

const COUNT = 2200

function makeSprite() {
  const S   = 32
  const c   = document.createElement('canvas')
  c.width = c.height = S
  const ctx = c.getContext('2d')
  const cx = S / 2, cy = S / 2, r = S * 0.38
  ctx.strokeStyle = 'rgba(190,235,255,0.92)'
  ctx.lineWidth   = 1.1
  ctx.lineCap     = 'round'
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2
    ctx.beginPath(); ctx.moveTo(cx, cy)
    ctx.lineTo(cx + Math.cos(a)*r, cy + Math.sin(a)*r); ctx.stroke()
    ;[0.45, 0.70].forEach(t => {
      const bx = cx + Math.cos(a)*r*t, by = cy + Math.sin(a)*r*t
      const pa = a + Math.PI / 2, bl = r * 0.26
      ctx.beginPath()
      ctx.moveTo(bx - Math.cos(pa)*bl, by - Math.sin(pa)*bl)
      ctx.lineTo(bx + Math.cos(pa)*bl, by + Math.sin(pa)*bl)
      ctx.stroke()
    })
  }
  return new THREE.CanvasTexture(c)
}

export function DissolveParticles({ dissolveProgress = 0 }) {
  const ref    = useRef()
  const sprite = useMemo(() => makeSprite(), [])

  // Particle data
  const data = useMemo(() => {
    const pos   = new Float32Array(COUNT * 3)
    const vel   = new Float32Array(COUNT * 3)
    const phase = new Float32Array(COUNT)
    for (let i = 0; i < COUNT; i++) {
      const r   = Math.random() * 2.6
      const ang = Math.random() * Math.PI * 2
      pos[i*3]   = Math.cos(ang) * r
      pos[i*3+1] = Math.sin(ang) * r
      pos[i*3+2] = (Math.random() - 0.5) * 0.3
      vel[i*3]   = Math.cos(ang) * (0.6 + Math.random() * 1.2) * 0.035
      vel[i*3+1] = (Math.sin(ang) * 0.4 + Math.random() * 0.7) * 0.035
      vel[i*3+2] = (Math.random() - 0.5) * 0.02
      phase[i]   = Math.random()
    }
    return { pos, vel, phase }
  }, [])

  useFrame(({ clock }) => {
    if (!ref.current || dissolveProgress <= 0.02) return
    const t   = clock.getElapsedTime()
    const arr = ref.current.geometry.attributes.position.array

    for (let i = 0; i < COUNT; i++) {
      const delay  = data.phase[i] * 0.35
      const local  = Math.max(0, dissolveProgress - delay) / (1 - delay)
      if (local <= 0) continue
      data.vel[i*3+1] -= 0.00065  // gravity
      arr[i*3]   = data.pos[i*3]   + data.vel[i*3]   * local * 18
      arr[i*3+1] = data.pos[i*3+1] + data.vel[i*3+1] * local * 18
      arr[i*3+2] = data.pos[i*3+2] + data.vel[i*3+2] * local * 10
      // Wind drift
      arr[i*3] += Math.sin(t * 0.55 + data.phase[i] * 6.28) * 0.0005
    }
    ref.current.geometry.attributes.position.needsUpdate = true
  })

  // Don't mount at all until dissolve begins
  if (dissolveProgress <= 0.02) return null

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(data.pos.slice(), 3))

  const opacity = Math.min(1, dissolveProgress * 4) *
                  (1 - Math.max(0, (dissolveProgress - 0.72) / 0.28))

  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial
        map={sprite}
        size={0.055}
        sizeAttenuation
        transparent
        opacity={opacity}
        alphaTest={0.01}
        color="#C7F2FF"
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </points>
  )
}