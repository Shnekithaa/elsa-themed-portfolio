import { useRef, useMemo, useEffect, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import textVert from '../../shaders/textEtch.vert.glsl'
import textFrag from '../../shaders/textEtch.frag.glsl'

export const ABOUT_SEGMENTS = [
  { id:0, title:'ORIGIN',    lines:['Elara Voss — Creative Developer',   'Raised on cold northern shores,'],          zPos:-6,  side:'left'  },
  { id:1, title:'CRAFT',     lines:['I build immersive 3D web experiences','where code, shaders & art converge.'],     zPos:-14, side:'right' },
  { id:2, title:'EDUCATION', lines:['B.Sc. Computer Science',            'Specialised in real-time graphics & UI.'],   zPos:-22, side:'left'  },
  { id:3, title:'PASSION',   lines:['WebGL · React Three Fiber · GSAP',  'Turning imagination into interaction.'],      zPos:-32, side:'right' },
  { id:4, title:'NOW',       lines:['Available for extraordinary projects.','Let\'s make something unforgettable.'],   zPos:-42, side:'left'  },
]

function makeTextTexture(title, lines) {
  const W = 1024, H = 480
  const c = document.createElement('canvas')
  c.width = W; c.height = H
  const ctx = c.getContext('2d')
  ctx.clearRect(0, 0, W, H)
  ctx.textAlign = 'center'

  // Title
  ctx.font = '500 36px "Cinzel", serif'
  ctx.shadowColor = 'rgba(100, 220, 255, 0.95)'; ctx.shadowBlur = 20
  ctx.fillStyle = '#ffffff'
  ctx.fillText(title, W/2, 78)
  ctx.shadowBlur = 5; ctx.fillText(title, W/2, 78); ctx.shadowBlur = 0

  // Divider
  const g = ctx.createLinearGradient(W*0.08, 0, W*0.92, 0)
  g.addColorStop(0, 'transparent')
  g.addColorStop(0.3, 'rgba(140,220,255,0.80)')
  g.addColorStop(0.7, 'rgba(140,220,255,0.80)')
  g.addColorStop(1, 'transparent')
  ctx.strokeStyle = g; ctx.lineWidth = 1.5
  ctx.beginPath(); ctx.moveTo(W*0.1, 100); ctx.lineTo(W*0.9, 100); ctx.stroke()
  ctx.fillStyle = 'rgba(140,220,255,0.85)'; ctx.font = '12px sans-serif'
  ctx.fillText('❄', W/2, 107)

  // Body lines
  ctx.font = 'italic 300 26px "Cormorant Garamond", serif'
  ctx.shadowColor = 'rgba(80,180,255,0.55)'; ctx.shadowBlur = 8
  ctx.fillStyle = 'rgba(220, 248, 255, 0.96)'
  lines.forEach((l, i) => ctx.fillText(l, W/2, 158 + i*52))
  ctx.shadowBlur = 0

  // Corners
  const corner = (x,y,dx,dy) => {
    ctx.beginPath(); ctx.moveTo(x, y+dy*20); ctx.lineTo(x,y); ctx.lineTo(x+dx*20, y)
    ctx.strokeStyle = 'rgba(140,220,255,0.65)'; ctx.lineWidth = 2; ctx.stroke()
    ctx.beginPath(); ctx.arc(x,y,3,0,Math.PI*2)
    ctx.fillStyle = 'rgba(180,235,255,0.75)'; ctx.fill()
  }
  corner(18,18,1,1); corner(W-18,18,-1,1); corner(18,H-18,1,-1); corner(W-18,H-18,-1,-1)

  const t = new THREE.CanvasTexture(c); t.needsUpdate = true; return t
}

function TextPanel({ segment, isActive, isHovering, onHover, onUnhover }) {
  const meshRef = useRef()
  const vibRef  = useRef(0)
  const side    = segment.side === 'left' ? -1 : 1
  const texture = useMemo(() => makeTextTexture(segment.title, segment.lines), [segment])
  const uniforms = useMemo(() => ({
    uTextMask:  { value: texture },
    uReveal:    { value: 0 },
    uGlow:      { value: 0 },
    uTime:      { value: 0 },
    uGlowColor: { value: new THREE.Color('#60c8ff') },
  }), [texture])

  useFrame(({ clock }) => {
    uniforms.uTime.value = clock.getElapsedTime()
    uniforms.uReveal.value += ((isActive ? 1 : 0) - uniforms.uReveal.value) * 0.022
    uniforms.uGlow.value  += ((isActive ? (isHovering ? 1 : 0.6) : 0) - uniforms.uGlow.value) * 0.04
    uniforms.uGlowColor.value.lerp(new THREE.Color(isHovering ? '#00e5ff' : '#60c8ff'), 0.08)
    if (meshRef.current) {
      if (isHovering && isActive) {
        vibRef.current += 0.15
        meshRef.current.position.x = side * 2.85 + Math.sin(vibRef.current * 18) * 0.007
      } else {
        meshRef.current.position.x = side * 2.85
      }
    }
  })

  return (
    <mesh ref={meshRef} position={[side*2.85, 0.25, segment.zPos]}
      rotation={[0, side*-0.32, 0]} onPointerEnter={onHover} onPointerLeave={onUnhover}>
      <planeGeometry args={[3.8, 1.9, 1, 1]} />
      <shaderMaterial vertexShader={textVert} fragmentShader={textFrag}
        uniforms={uniforms} transparent depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
  )
}

export function EtchedText({ activeSegments, onSegmentHover }) {
  const [hovering, setHovering] = useState(null)
  useEffect(() => { onSegmentHover?.(hovering) }, [hovering, onSegmentHover])
  return (
    <group>
      {ABOUT_SEGMENTS.map(seg => (
        <TextPanel key={seg.id} segment={seg}
          isActive={activeSegments?.includes(seg.id)}
          isHovering={hovering === seg.id}
          onHover={() => setHovering(seg.id)}
          onUnhover={() => setHovering(null)} />
      ))}
    </group>
  )
}