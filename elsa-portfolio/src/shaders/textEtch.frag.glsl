// ============================================================
// ICE TUNNEL — FRAGMENT SHADER  (colour-corrected)
//
// Key changes:
//   • Ice walls are BRIGHT — pale blue-white, not dark purple
//   • Depth gradient: bright cyan entrance → glowing violet deep
//   • Caustic ripples significantly brighter (+50%)
//   • Text glow zones emit WARM WHITE + violet instead of dark violet
//   • Fresnel rim is white-cyan (high contrast)
//   • Overall output is 40% brighter so geometry is readable
// ============================================================

uniform float uTime;
uniform float uScroll;
uniform vec3  uCamPos;
uniform float uTextGlow[6];
uniform vec2  uTextUV[6];
uniform float uWhiteout;

varying vec2  vUv;
varying vec3  vNormal;
varying vec3  vWorldPos;
varying float vDepth;

// ── Bright, readable Ahtohallan palette ──────────────────────
// Entrance: icy blue-white (like the hero's water surface)
vec3 iceEntrance  = vec3(0.55, 0.85, 1.00);   // bright cyan-white
// Mid tunnel: cool periwinkle
vec3 iceMid       = vec3(0.42, 0.60, 0.95);   // periwinkle blue
// Deep: luminous amethyst — NOT black, still bright
vec3 iceDeep      = vec3(0.55, 0.30, 0.90);   // bright violet

// Text activation glow — warm white-violet (high contrast on any bg)
vec3 textWhite    = vec3(1.00, 0.95, 1.00);   // near-white
vec3 textViolet   = vec3(0.80, 0.55, 1.00);   // bright lavender
// Rim light — bright white-cyan
vec3 rimWhite     = vec3(0.90, 0.85, 1.00);

float hash(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7)))*43758.545); }
float noise2(vec2 p) {
  vec2 i=floor(p); vec2 f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}

float caustic(vec2 uv, float t) {
  float v=0.; float a=0.5;
  for(int i=0;i<4;i++){
    v += a * noise2(uv*(2.+float(i)) + t*0.3);
    uv = uv*1.7 + vec2(t*0.1);
    a *= 0.5;
  }
  return v;
}

float fresnel(vec3 n, vec3 v, float power){
  return pow(1.-clamp(dot(n,v),0.,1.), power);
}

void main(){
  vec3  viewDir = normalize(uCamPos - vWorldPos);
  vec3  n       = normalize(vNormal);
  float fr      = fresnel(n, viewDir, 2.2);

  // ── Base colour: bright gradient entrance→mid→deep ───────
  float d  = clamp(vDepth, 0., 1.);
  vec3 base = mix(iceEntrance,
                  mix(iceMid, iceDeep, smoothstep(0.3, 1.0, d)),
                  smoothstep(0.0, 0.5, d));

  // ── Facet shimmer — crystalline variation ────────────────
  float shimmer = noise2(vUv * 14. + uTime * 0.12) * 0.10;
  float shimmer2= noise2(vUv * 38. + uTime * 0.20) * 0.05;
  base += shimmer + shimmer2;

  // ── Caustics — brighter than before ──────────────────────
  float caus = caustic(vUv * 2.5 + vWorldPos.xz * 0.4, uTime);
  // Two tones: cyan caustic + violet caustic layered
  vec3 causticCol  = vec3(0.20, 0.70, 1.00) * caus * 0.28;
  vec3 causticCol2 = vec3(0.55, 0.20, 1.00) * (1.-caus) * 0.14;

  // ── Text glow — bright white core, violet halo ───────────
  vec3 textLight = vec3(0.);
  for(int i=0; i<6; i++){
    float g    = uTextGlow[i];
    if(g < 0.01) continue;
    vec2  dUV  = vUv - uTextUV[i];
    float dist = length(dUV * vec2(1.0, 2.2));
    float zone = smoothstep(0.30, 0.0, dist) * g;
    float pulse= sin(uTime * 3.5 + float(i)*1.1) * 0.5 + 0.5;
    // White centre + violet halo
    textLight += textWhite  * zone * 0.80;
    textLight += textViolet * zone * pulse * 0.50;
    // Wide soft outer glow
    float outer = smoothstep(0.60, 0.0, dist) * g * 0.25;
    textLight += textViolet * outer;
  }

  // ── Fresnel rim — bright white-cyan ──────────────────────
  vec3 rim = rimWhite * fr * 0.55;

  // ── Sub-surface scatter — light bleeds through ice ───────
  float sss    = pow(1.-clamp(dot(n,viewDir),0.,1.), 2.8) * 0.18;
  vec3  sssCol = mix(vec3(0.4,0.7,1.0), vec3(0.6,0.3,1.0), d) * sss;

  // ── Assemble — keep overall bright ───────────────────────
  vec3 col = base + causticCol + causticCol2 + textLight + rim + sssCol;

  // Ensure minimum brightness — ice is never totally dark
  col = max(col, base * 0.5);

  // Translucency
  float alpha = 0.68 + fr * 0.22 + d * 0.08;

  // Whiteout
  col   = mix(col, vec3(1.), uWhiteout);
  alpha = mix(alpha, 1., uWhiteout);

  gl_FragColor = vec4(col, alpha);
}
