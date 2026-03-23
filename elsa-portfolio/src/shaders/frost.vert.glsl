// ============================================================
// FROST ETCHING — VERTEX (pass-through + UV for mask)
// ============================================================
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}