// iridescence.vert.glsl
// Passes world-space normal and view direction for iridescent edge shimmer

varying vec3 vNormal;
varying vec3 vViewDir;
varying vec2 vUv;
varying float vReveal;   // driven by uReveal uniform per arm

uniform float uReveal;   // 0–1 scroll-driven growth
uniform float uArmAngle; // radians — which arm direction

void main() {
  vUv = uv;
  vec4 worldPos = modelMatrix * vec4(position, 1.0);
  vViewDir = normalize(cameraPosition - worldPos.xyz);
  vNormal  = normalize(normalMatrix * normal);
  vReveal  = uReveal;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
