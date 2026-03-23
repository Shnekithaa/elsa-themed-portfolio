// ============================================================
// AuroraBackground.jsx
//
// Full-screen quad with the Aurora Borealis fragment shader.
// Rendered on THREE.BackSide of a large sphere enclosing
// the scene, so it's always in the background regardless of
// camera orientation.
// ============================================================

import { useRef, useMemo } from 'react'
import { useFrame }         from '@react-three/fiber'
import * as THREE           from 'three'

// Inline shader strings — avoids glsl import config requirements
const AURORA_VERT = /* glsl */`
varying vec2 vUv;
varying vec3 vWorldPos;
void main() {
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

const AURORA_FRAG = /* glsl */`
uniform float uTime;
varying vec2 vUv;

// Simplex 2D noise
vec3 mod289v3(vec3 x){ return x - floor(x*(1./289.))*289.; }
vec2 mod289v2(vec2 x){ return x - floor(x*(1./289.))*289.; }
vec3 permute3(vec3 x){ return mod289v3(((x*34.)+1.)*x); }
float snoise(vec2 v){
  const vec4 C = vec4(0.211324865,0.366025404,-0.577350269,0.024390244);
  vec2 i  = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1  = x0.x > x0.y ? vec2(1.,0.) : vec2(0.,1.);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod289v2(i);
  vec3 p = permute3(permute3(i.y+vec3(0.,i1.y,1.))+i.x+vec3(0.,i1.x,1.));
  vec3 m = max(0.5-vec3(dot(x0,x0),dot(x12.xy,x12.xy),dot(x12.zw,x12.zw)),0.);
  m=m*m; m=m*m;
  vec3 xv = 2.*fract(p*C.www)-1.;
  vec3 h  = abs(xv)-0.5;
  vec3 ox = floor(xv+0.5);
  vec3 a0 = xv-ox;
  m *= 1.79284291-0.85373472*(a0*a0+h*h);
  vec3 g;
  g.x  = a0.x *x0.x  + h.x *x0.y;
  g.yz = a0.yz*x12.xz+ h.yz*x12.yw;
  return 130.*dot(m,g);
}

vec3 aurora(vec2 uv, float t){
  float w1 = snoise(vec2(uv.x*2.0+t*0.18, t*0.08))*0.5+0.5;
  float w2 = snoise(vec2(uv.x*3.5-t*0.12, uv.y*0.8+t*0.05))*0.5+0.5;
  float w3 = snoise(vec2(uv.x*1.2+t*0.06, uv.y*1.4-t*0.10))*0.5+0.5;
  float curtain = smoothstep(0.0,0.55,uv.y)*smoothstep(1.0,0.55,uv.y);
  float drape  = pow(sin((uv.x+w1*0.2)*6.2831*2.5+t*0.3)*0.5+0.5,1.4);
  drape *= pow(sin((uv.x*1.7+w2*0.3)*6.2831*2.0-t*0.22)*0.5+0.5,1.8);
  float intensity = curtain*drape*(0.55+w3*0.45);
  vec3 green  = vec3(0.05,0.72,0.42);
  vec3 teal   = vec3(0.02,0.55,0.78);
  vec3 blue   = vec3(0.05,0.22,0.78);
  vec3 violet = vec3(0.35,0.08,0.72);
  float t1 = fract(uv.x*0.8+w1*0.25+t*0.04);
  float t2 = fract(uv.x*1.3+w2*0.20-t*0.03);
  vec3 cA = mix(green, teal, smoothstep(0.,0.5,t1));
  cA = mix(cA, blue, smoothstep(0.5,0.8,t1));
  vec3 cB = mix(blue, violet, smoothstep(0.,0.6,t2));
  return mix(cA, cB, w3*0.5)*intensity;
}

void main(){
  vec2 uv = vUv;
  // Deep space
  vec3 space = mix(vec3(0.004,0.004,0.035), vec3(0.010,0.018,0.085),
               smoothstep(0.,1.,uv.y));
  // Stars
  vec2 sid = floor(uv*420.);
  float star = fract(sin(dot(sid,vec2(127.1,311.7)))*43758.5);
  float tw = sin(uTime*(2.0+star*4.5))*0.5+0.5;
  vec3 stars = vec3(step(0.986,star)*tw*0.75);
  // Aurora
  vec3 aur = aurora(uv, uTime);
  // Compose + vignette
  vec3 col  = space + stars*0.45 + aur*1.1;
  float vig = 1.0 - 0.42*pow(length((uv-0.5)*vec2(1.2,0.9)),2.0);
  col *= vig;
  gl_FragColor = vec4(col, 1.0);
}
`

export function AuroraBackground() {
  const matRef = useRef()

  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
  }), [])

  useFrame(({ clock }) => {
    if (matRef.current) {
      matRef.current.uniforms.uTime.value = clock.getElapsedTime()
    }
  })

  return (
    // Large sphere, BackSide — camera always inside it
    <mesh scale={[80, 80, 80]}>
      <sphereGeometry args={[1, 48, 32]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={AURORA_VERT}
        fragmentShader={AURORA_FRAG}
        uniforms={uniforms}
        side={THREE.BackSide}
        depthWrite={false}
      />
    </mesh>
  )
}