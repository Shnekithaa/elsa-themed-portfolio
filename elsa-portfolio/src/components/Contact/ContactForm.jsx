// ============================================================
// ContactForm.jsx
//
// Three floating glass panes — each one an input field.
// Each pane is a MeshPhysicalMaterial glass plane with a
// Drei <Html> input embedded in it.
//
// Layout (stacked vertically, tilted slightly):
//   Pane 0 — Name
//   Pane 1 — Email
//   Pane 2 — Message (taller)
//   Button  — "Send to the Gale" with Bruni on top
//
// Animation:
//   Each pane bobs independently via a sine wave offset.
//   On shatter (dissolve), their positions explode outward
//   driven by the dissolveRef.
// ============================================================

import { useRef, useMemo, useState } from 'react'
import { useFrame }     from '@react-three/fiber'
import { Html }         from '@react-three/drei'
import * as THREE       from 'three'
import { BruniSpirit }  from './BruniSpirit'

// ── Individual glass pane ─────────────────────────────────────
function GlassPane({
  position, rotation, width, height, children,
  accent, dissolveRef, shardVelRef, phaseOffset = 0, isActive,
}) {
  const meshRef  = useRef()
  const matRef   = useRef()
  const originY  = position[1]
  const posRef   = useRef({ x: position[0], y: position[1], z: position[2] })

  // Shard explosion velocity (set at moment of dissolve)
  const vel = useMemo(() => ({
    x: (Math.random() - 0.5) * 4.5,
    y: 1.5 + Math.random() * 3.0,
    z: (Math.random() - 0.5) * 2.5,
    rx: (Math.random() - 0.5) * 0.15,
    ry: (Math.random() - 0.5) * 0.15,
  }), [])

  useFrame(({ clock }) => {
    if (!meshRef.current) return
    const t  = clock.getElapsedTime()
    const dv = dissolveRef?.current ?? 0

    if (dv > 0) {
      // Shatter: fly outward
      posRef.current.x += vel.x * dv * 0.055
      posRef.current.y += vel.y * dv * 0.055
      posRef.current.z += vel.z * dv * 0.055
      meshRef.current.rotation.x += vel.rx
      meshRef.current.rotation.z += vel.ry
      meshRef.current.position.set(posRef.current.x, posRef.current.y, posRef.current.z)
      if (matRef.current) matRef.current.opacity = Math.max(0, 0.70 - dv * 0.90)
    } else {
      // Floating bob
      posRef.current.y = originY + Math.sin(t * 0.75 + phaseOffset) * 0.045
      posRef.current.x = position[0] + Math.sin(t * 0.4 + phaseOffset) * 0.012
      meshRef.current.position.set(posRef.current.x, posRef.current.y, posRef.current.z)
      meshRef.current.rotation.z = Math.sin(t * 0.5 + phaseOffset) * 0.012
      meshRef.current.rotation.x = rotation[0] + Math.sin(t * 0.35 + phaseOffset) * 0.008
    }
  })

  return (
    <mesh
      ref={meshRef}
      position={[...position]}
      rotation={rotation}
    >
      <planeGeometry args={[width, height, 1, 1]} />
      <meshPhysicalMaterial
        ref={matRef}
        color="#0a1535"
        transmission={0.88}
        roughness={0.04}
        metalness={0}
        ior={1.5}
        thickness={0.4}
        transparent
        opacity={0.70}
        side={THREE.DoubleSide}
        depthWrite={false}
      />
      {children}
    </mesh>
  )
}

// ── Glass pane border glow lines ──────────────────────────────
function PaneBorder({ width, height, accent, active }) {
  const ei = active ? 0.9 : 0.22
  const segments = [
    // top, bottom, left, right
    { pos: [0, height/2, 0.001],  scale: [width, 0.012, 0.001] },
    { pos: [0,-height/2, 0.001],  scale: [width, 0.012, 0.001] },
    { pos: [-width/2, 0, 0.001],  scale: [0.012, height, 0.001] },
    { pos: [ width/2, 0, 0.001],  scale: [0.012, height, 0.001] },
  ]
  return (
    <>
      {segments.map((s, i) => (
        <mesh key={i} position={s.pos} scale={s.scale}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color={accent} emissive={accent}
            emissiveIntensity={ei} transparent opacity={0.80} />
        </mesh>
      ))}
      {/* Corner diamonds */}
      {[[-width/2, height/2], [width/2, height/2], [-width/2,-height/2], [width/2,-height/2]].map(([cx,cy],i)=>(
        <mesh key={`d${i}`} position={[cx, cy, 0.002]} rotation={[0,0,Math.PI/4]}>
          <boxGeometry args={[0.028, 0.028, 0.001]} />
          <meshStandardMaterial color={accent} emissive={accent}
            emissiveIntensity={1.2} transparent opacity={0.9} />
        </mesh>
      ))}
    </>
  )
}

// ── HTML input field ──────────────────────────────────────────
function FloatingInput({ type, placeholder, value, onChange, accent, multiline = false }) {
  const [focused, setFocused] = useState(false)
  const baseStyle = {
    background:     'rgba(4, 8, 28, 0.65)',
    border:         `1px solid ${focused ? accent+'99' : accent+'33'}`,
    borderRadius:   '2px',
    color:          '#e0f2fe',
    fontFamily:     '"Cormorant Garamond", serif',
    fontStyle:      'italic',
    fontSize:       '13px',
    letterSpacing:  '0.04em',
    outline:        'none',
    padding:        '8px 12px',
    width:          '220px',
    resize:         'none',
    backdropFilter: 'blur(8px)',
    caretColor:     accent,
    transition:     'border-color 0.2s ease',
    cursor:         'text',
  }

  return multiline
    ? <textarea
        value={value} onChange={onChange} placeholder={placeholder}
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        rows={4}
        style={{ ...baseStyle, display: 'block' }}
      />
    : <input
        type={type || 'text'}
        value={value} onChange={onChange} placeholder={placeholder}
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        style={{ ...baseStyle, display: 'block' }}
      />
}

// ── Main ContactForm ──────────────────────────────────────────
export function ContactForm({
  formData, onFormChange,
  onSend, sending, dissolveRef,
  bruniHovered, setBruniHovered,
  activeField, setActiveField,
}) {
  const ACCENT = '#67E8F9'

  return (
    <group position={[0, 0.2, 0]}>

      {/* ── Name pane ── */}
      <GlassPane
        position={[-0.02, 0.98, 0.5]}
        rotation={[0.04, -0.05, 0.01]}
        width={2.8} height={0.55}
        accent={ACCENT} dissolveRef={dissolveRef}
        phaseOffset={0} isActive={activeField === 'name'}
      >
        <PaneBorder width={2.8} height={0.55} accent={ACCENT} active={activeField === 'name'} />
        <Html center distanceFactor={1.6} zIndexRange={[300, 200]}
          style={{ pointerEvents: sending ? 'none' : 'auto' }}>
          <div style={{ display:'flex', flexDirection:'column', gap:'3px' }}>
            <span style={{ fontSize:'8px', letterSpacing:'0.35em', textTransform:'uppercase',
              color:ACCENT, fontFamily:'"Cinzel",serif', opacity:0.75 }}>❄ Name</span>
            <FloatingInput
              placeholder="Your name…"
              value={formData.name}
              onChange={e => onFormChange('name', e.target.value)}
              accent={ACCENT}
              onFocus={() => setActiveField('name')}
              onBlur={() => setActiveField(null)}
            />
          </div>
        </Html>
      </GlassPane>

      {/* ── Email pane ── */}
      <GlassPane
        position={[0.03, 0.28, 0.5]}
        rotation={[-0.03, 0.04, -0.008]}
        width={2.8} height={0.55}
        accent={ACCENT} dissolveRef={dissolveRef}
        phaseOffset={1.2} isActive={activeField === 'email'}
      >
        <PaneBorder width={2.8} height={0.55} accent={ACCENT} active={activeField === 'email'} />
        <Html center distanceFactor={1.6} zIndexRange={[300, 200]}
          style={{ pointerEvents: sending ? 'none' : 'auto' }}>
          <div style={{ display:'flex', flexDirection:'column', gap:'3px' }}>
            <span style={{ fontSize:'8px', letterSpacing:'0.35em', textTransform:'uppercase',
              color:ACCENT, fontFamily:'"Cinzel",serif', opacity:0.75 }}>❄ Email</span>
            <FloatingInput
              type="email"
              placeholder="your@email.com"
              value={formData.email}
              onChange={e => onFormChange('email', e.target.value)}
              accent={ACCENT}
            />
          </div>
        </Html>
      </GlassPane>

      {/* ── Message pane (taller) ── */}
      <GlassPane
        position={[-0.01, -0.65, 0.5]}
        rotation={[0.02, -0.03, 0.006]}
        width={2.8} height={1.0}
        accent={ACCENT} dissolveRef={dissolveRef}
        phaseOffset={2.4} isActive={activeField === 'message'}
      >
        <PaneBorder width={2.8} height={1.0} accent={ACCENT} active={activeField === 'message'} />
        <Html center distanceFactor={1.6} zIndexRange={[300, 200]}
          style={{ pointerEvents: sending ? 'none' : 'auto' }}>
          <div style={{ display:'flex', flexDirection:'column', gap:'3px' }}>
            <span style={{ fontSize:'8px', letterSpacing:'0.35em', textTransform:'uppercase',
              color:ACCENT, fontFamily:'"Cinzel",serif', opacity:0.75 }}>❄ Message</span>
            <FloatingInput
              placeholder="Write your message to the wind…"
              value={formData.message}
              onChange={e => onFormChange('message', e.target.value)}
              accent={ACCENT}
              multiline={true}
            />
          </div>
        </Html>
      </GlassPane>

      {/* ── Send button pane ── */}
      <GlassPane
        position={[0, -1.42, 0.5]}
        rotation={[0, 0, 0]}
        width={1.8} height={0.42}
        accent="#A78BFA" dissolveRef={dissolveRef}
        phaseOffset={3.1} isActive={bruniHovered}
      >
        <PaneBorder width={1.8} height={0.42} accent="#A78BFA" active={bruniHovered} />
        <Html center distanceFactor={1.6} zIndexRange={[400, 300]}
          style={{ pointerEvents: sending ? 'none' : 'auto' }}>
          <button
            onClick={onSend}
            onMouseEnter={() => setBruniHovered(true)}
            onMouseLeave={() => setBruniHovered(false)}
            style={{
              background:     bruniHovered ? 'rgba(124,58,237,0.25)' : 'rgba(88,28,220,0.15)',
              border:         `1px solid ${bruniHovered ? '#A78BFA' : '#7C3AED88'}`,
              borderRadius:   '2px',
              color:          '#DDD6FE',
              fontFamily:     '"Cinzel",serif',
              fontSize:       '10px',
              letterSpacing:  '0.38em',
              textTransform:  'uppercase',
              padding:        '9px 32px',
              cursor:         'none',
              width:          '220px',
              transition:     'all 0.25s ease',
              textShadow:     bruniHovered ? '0 0 12px #A78BFA' : 'none',
            }}
          >
            {sending ? 'Sending to the Gale…' : 'Send to the Gale'}
          </button>
        </Html>
      </GlassPane>

      {/* ── Bruni on button ── */}
      <BruniSpirit
        hovered={bruniHovered}
        sending={sending}
        position={[0, -1.14, 0.62]}
      />

    </group>
  )
}