// iridescence.frag.glsl
// Physically-inspired thin-film iridescence + transmission tint

uniform float uTime;
uniform float uReveal;
uniform float uDim;        // 0 = full bright, 1 = dimmed (other branches)
uniform float uHighlight;  // 1 = this branch is hovered
uniform vec3  uBaseColor;  // arm colour

varying vec3 vNormal;
varying vec3 vViewDir;
varying vec2 vUv;

// ── Iridescent thin-film spectrum ─────────────────────────
vec3 iridescence(float cosTheta, float shift) {
  // Map fresnel angle to hue cycle — like Newton's rings
  float phase = (1.0 - cosTheta) * 6.2831 * 1.8 + shift + uTime * 0.25;
  // RGB from sinusoidal colour bands (tight dispersion)
  float r = 0.5 + 0.5 * cos(phase);
  float g = 0.5 + 0.5 * cos(phase + 2.094);
  float b = 0.5 + 0.5 * cos(phase + 4.189);
  return vec3(r, g, b);
}

void main() {
  // Fresnel — strength at grazing edges
  float cosTheta = abs(dot(normalize(vNormal), normalize(vViewDir)));
  float fresnel  = pow(1.0 - cosTheta, 3.5);

  // Thin-film iridescence colour
  float shift = vUv.x * 2.8 + vUv.y * 1.4;
  vec3  iriCol = iridescence(cosTheta, shift);

  // Ice base — very pale cyan tinted
  vec3 base = uBaseColor * (0.65 + 0.35 * cosTheta);

  // Mix iridescence at edges
  vec3 col = mix(base, iriCol, fresnel * 0.72);

  // Transmission fake — bright where normals face camera
  float transmit = pow(cosTheta, 0.7) * 0.35;
  col += uBaseColor * transmit;

  // Highlight pulse on hover
  if (uHighlight > 0.5) {
    float pulse = 0.5 + 0.5 * sin(uTime * 6.0);
    col = mix(col, vec3(0.85, 0.95, 1.0), pulse * 0.4);
    col += iriCol * 0.3;
  }

  // Dim non-hovered branches
  col = mix(col, col * 0.18, uDim);

  // Reveal fade-in from scroll
  float alpha = uReveal * (0.70 + fresnel * 0.30);

  gl_FragColor = vec4(col, alpha);
}
