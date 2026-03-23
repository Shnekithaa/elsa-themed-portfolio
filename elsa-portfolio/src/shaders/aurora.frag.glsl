// aurora.frag.glsl
uniform float uTime;
uniform vec2  uResolution;

varying vec2 vUv;
varying vec3 vWorldPos;

// ── Noise helpers ─────────────────────────────────────────
vec3 mod289(vec3 x) { return x - floor(x * (1.0/289.0)) * 289.0; }
vec2 mod289(vec2 x) { return x - floor(x * (1.0/289.0)) * 289.0; }
vec3 permute(vec3 x) { return mod289(((x*34.0)+1.0)*x); }

float snoise(vec2 v) {
  const vec4 C = vec4(0.211324865, 0.366025404, -0.577350269, 0.024390244);
  vec2 i  = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1  = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod289(i);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);
  m = m * m; m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291 - 0.85373472 * (a0*a0 + h*h);
  vec3 g;
  g.x  = a0.x  * x0.x   + h.x  * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

// ── Aurora curtain ────────────────────────────────────────
vec3 aurora(vec2 uv, float t) {
  // Vertical bands — shimmer with time
  float wave1 = snoise(vec2(uv.x * 2.0 + t * 0.18, t * 0.08)) * 0.5 + 0.5;
  float wave2 = snoise(vec2(uv.x * 3.5 - t * 0.12, uv.y * 0.8 + t * 0.05)) * 0.5 + 0.5;
  float wave3 = snoise(vec2(uv.x * 1.2 + t * 0.06, uv.y * 1.4 - t * 0.10)) * 0.5 + 0.5;

  // Curtain mask — aurora lives in upper two-thirds
  float curtain = smoothstep(0.0, 0.55, uv.y) * smoothstep(1.0, 0.6, uv.y);

  // Undulation — the vertical drape
  float drape = pow(sin((uv.x + wave1 * 0.2) * 3.14159 * 2.5 + t * 0.3) * 0.5 + 0.5, 1.4);
  drape *= pow(sin((uv.x * 1.7 + wave2 * 0.3) * 3.14159 * 2.0 - t * 0.22) * 0.5 + 0.5, 1.8);

  float intensity = curtain * drape * (0.6 + wave3 * 0.4);

  // Colour bands — green to teal to blue to violet
  vec3 green  = vec3(0.05, 0.72, 0.42);
  vec3 teal   = vec3(0.02, 0.55, 0.78);
  vec3 blue   = vec3(0.05, 0.22, 0.78);
  vec3 violet = vec3(0.35, 0.08, 0.72);

  float t1 = fract(uv.x * 0.8 + wave1 * 0.25 + t * 0.04);
  float t2 = fract(uv.x * 1.3 + wave2 * 0.20 - t * 0.03);

  vec3 colA = mix(green,  teal,   smoothstep(0.0, 0.5, t1));
  colA      = mix(colA,   blue,   smoothstep(0.5, 0.8, t1));
  vec3 colB = mix(blue,   violet, smoothstep(0.0, 0.6, t2));
  vec3 col  = mix(colA, colB, wave3 * 0.5);

  return col * intensity;
}

void main() {
  vec2 uv = vUv;

  // Deep space base — near black navy
  vec3 space = mix(vec3(0.004, 0.004, 0.035), vec3(0.01, 0.02, 0.09),
               smoothstep(0.0, 1.0, uv.y));

  // Star field (cheap hash)
  vec2 sid = floor(uv * 380.0);
  float star = fract(sin(dot(sid, vec2(127.1, 311.7))) * 43758.5);
  float starMask = step(0.985, star);
  float starTwinkle = sin(uTime * (2.0 + star * 4.0)) * 0.5 + 0.5;
  vec3 stars = vec3(starMask * starTwinkle * 0.7);

  // Aurora
  vec3 aur = aurora(uv, uTime);

  // Compose
  vec3 col = space + stars * 0.5 + aur * 1.1;

  // Soft vignette
  float vig = 1.0 - 0.45 * pow(length((uv - 0.5) * vec2(1.2, 0.9)), 2.0);
  col *= vig;

  gl_FragColor = vec4(col, 1.0);
}
