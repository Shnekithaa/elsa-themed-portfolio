// ============================================================
// WATER SURFACE — FRAGMENT SHADER
// Water-to-Ice colour + specular transition
// ============================================================

uniform float uTime;
uniform vec3  uCameraPos;

varying vec2  vUv;
varying float vElevation;
varying float vFreeze;
varying vec3  vNormal;
varying vec3  vWorldPos;

// ── Color helpers ──────────────────────────────────────────
vec3 waterColor(float elevation) {
  vec3 deep    = vec3(0.0,  0.04, 0.18);   // #000428
  vec3 surface = vec3(0.0,  0.31, 0.57);   // #004e92
  vec3 crest   = vec3(0.16, 0.71, 0.96);   // cyan glint
  float t = clamp(elevation * 2.5 + 0.5, 0.0, 1.0);
  vec3 base = mix(deep, surface, t);
  return mix(base, crest, smoothstep(0.6, 1.0, t));
}

vec3 iceColor(float elevation, vec3 normal) {
  vec3 iceBase   = vec3(0.78, 0.95, 1.0);   // pale frost
  vec3 iceDeep   = vec3(0.0,  0.55, 0.75);  // deep cyan shadow
  vec3 rimLight  = vec3(0.50, 0.93, 0.98);  // #80deea

  // Facet shading — sharp normal variation = facet highlight
  float facet = abs(normal.x) + abs(normal.y);
  facet = smoothstep(0.3, 0.9, facet);

  // Elevation tint
  float et = clamp(elevation * 3.0 + 0.5, 0.0, 1.0);
  vec3 c = mix(iceDeep, iceBase, et);
  c = mix(c, rimLight, facet * 0.6);
  return c;
}

// ── Specular / Fresnel ─────────────────────────────────────
float specular(vec3 normal, vec3 viewDir, vec3 lightDir, float shininess) {
  vec3 halfVec = normalize(viewDir + lightDir);
  return pow(max(dot(normal, halfVec), 0.0), shininess);
}

float fresnel(vec3 normal, vec3 viewDir, float power) {
  return pow(1.0 - abs(dot(normal, viewDir)), power);
}

void main() {
  vec3 viewDir  = normalize(uCameraPos - vWorldPos);
  vec3 lightDir = normalize(vec3(0.5, 1.0, 0.8));
  vec3 n        = normalize(vNormal);

  // ── Base colours ──
  vec3 water = waterColor(vElevation);
  vec3 ice   = iceColor(vElevation, n);
  vec3 base  = mix(water, ice, vFreeze);

  // ── Specular ──
  float waterSpec = specular(n, viewDir, lightDir, 32.0)  * 0.4;
  float iceSpec   = specular(n, viewDir, lightDir, 256.0) * 1.2; // ice = very shiny
  float spec = mix(waterSpec, iceSpec, vFreeze);

  // ── Fresnel rim ──
  float fr = fresnel(n, viewDir, 3.0);
  vec3  rimCol = mix(vec3(0.0, 0.6, 0.9), vec3(0.5, 0.93, 0.98), vFreeze);

  // ── Assemble ──
  vec3 color = base + spec + rimCol * fr * 0.5;

  // ── Subtle scanline / depth vignette ──
  float vignette = 1.0 - length(vUv - 0.5) * 0.8;
  color *= vignette;

  // ── Edge glow on ice ──
  float edgeGlow = smoothstep(0.7, 1.0, vFreeze) * fr * 0.4;
  color += vec3(0.5, 0.93, 0.98) * edgeGlow;

  gl_FragColor = vec4(color, 1.0);
}
