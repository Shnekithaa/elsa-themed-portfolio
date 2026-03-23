// ============================================================
// FROST ETCHING — FRAGMENT
// Reveals text as if carved into frozen glass
// ============================================================

uniform float     uReveal;      // 0 → 1 driven by GSAP
uniform sampler2D uTextMask;    // baked text alpha
uniform float     uTime;

varying vec2 vUv;

// Simple noise for frost cracks
float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f*f*(3.0-2.0*f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

void main() {
  vec2 uv = vUv;

  // Frost crack overlay
  float crack = noise(uv * 24.0 + uTime * 0.1)
              * noise(uv * 8.0  - uTime * 0.05);
  float crackMask = smoothstep(0.35, 0.65, crack);

  // Etching direction: left-to-right reveal driven by uReveal
  float revealEdge = uv.x - uReveal;
  float revealMask = smoothstep(0.0, -0.08, revealEdge);

  // Sparkle at the reveal front
  float sparkle = noise(uv * 40.0 + uTime * 2.0);
  float sparkleEdge = smoothstep(0.0, -0.04, revealEdge)
                    * smoothstep(-0.10, -0.04, revealEdge);
  vec3 sparkleColor = vec3(0.8, 0.97, 1.0) * sparkle * sparkleEdge * 3.0;

  // Base ice text colors
  vec3 iceText   = vec3(0.72, 0.93, 0.99);
  vec3 rimLight  = vec3(0.50, 0.93, 0.98);
  vec3 deepFrost = vec3(0.0,  0.49, 0.74);

  // Crack lines are darker (etched grooves)
  vec3 color = mix(iceText, deepFrost, crackMask * 0.4);
  color += rimLight * 0.15;
  color += sparkleColor;

  // Alpha: text mask * reveal mask
  float textAlpha = texture2D(uTextMask, uv).a;
  float alpha = textAlpha * revealMask;

  // Subtle refraction shimmer
  float shimmer = sin(uv.y * 60.0 + uTime * 3.0) * 0.03 + 1.0;
  color *= shimmer;

  gl_FragColor = vec4(color, alpha);
}