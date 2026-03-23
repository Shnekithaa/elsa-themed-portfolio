// ============================================================
// ICE TUNNEL — Elsa cold-magic theme
// Deep navy-to-cyan ice walls, NOT purple/violet
// Dark void background, bright crystalline ice surfaces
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

float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.545); }
float noise2(vec2 p){
  vec2 i=floor(p); vec2 f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
float caustic(vec2 uv, float t){
  float v=0.,a=0.5;
  for(int i=0;i<4;i++){
    v+=a*noise2(uv*(2.+float(i))+t*0.25); uv=uv*1.8+vec2(t*0.08); a*=0.5;
  }
  return v;
}
float fresnel(vec3 n,vec3 v,float p){ return pow(1.-clamp(dot(n,v),0.,1.),p); }

void main(){
  vec3  vd = normalize(uCamPos - vWorldPos);
  vec3  n  = normalize(vNormal);
  float fr = fresnel(n, vd, 2.5);
  float d  = clamp(vDepth, 0., 1.);

  // ── Elsa ice palette ─────────────────────────────────────
  // entrance: icy dark navy  → mid: deep teal-blue → deep: midnight blue
  vec3 colNear = vec3(0.04, 0.18, 0.38);   // deep navy
  vec3 colMid  = vec3(0.05, 0.28, 0.52);   // dark teal
  vec3 colFar  = vec3(0.02, 0.12, 0.35);   // midnight blue

  vec3 base = mix(colNear, mix(colMid, colFar, smoothstep(0.4,1.0,d)), smoothstep(0.0,0.5,d));

  // ── Ice crystal facets — bright white-cyan highlights ────
  float facet1 = noise2(vUv * 16. + uTime * 0.08);
  float facet2 = noise2(vUv * 42. + uTime * 0.14);
  // Sharp facet edges — only very bright noise values pop
  float highlight = smoothstep(0.72, 0.95, facet1) * 0.55
                  + smoothstep(0.80, 0.96, facet2) * 0.30;
  vec3 crystalCol = mix(vec3(0.5, 0.85, 1.0), vec3(0.8, 0.95, 1.0), facet2);
  base += crystalCol * highlight;

  // ── Caustic light ripples — ice-blue ────────────────────
  float c    = caustic(vUv * 1.8 + vWorldPos.xz * 0.25, uTime);
  vec3 cAdd  = vec3(0.10, 0.45, 0.80) * c * 0.18;

  // ── Fresnel — bright cyan-white rim ──────────────────────
  vec3 rim = vec3(0.40, 0.82, 1.00) * fr * 0.45;

  // ── Text glow — ice-blue (matches card theme) ───────────
  vec3 tl = vec3(0.);
  for(int i=0;i<6;i++){
    float g = uTextGlow[i];
    if(g<0.01) continue;
    float dist  = length((vUv - uTextUV[i]) * vec2(1., 2.5));
    float zone  = smoothstep(0.30, 0.0, dist) * g;
    float pulse = sin(uTime*2.8 + float(i)*1.1)*0.5+0.5;
    tl += vec3(0.60, 0.90, 1.00) * zone * 0.65;
    tl += vec3(0.40, 0.75, 1.00) * zone * pulse * 0.30;
  }

  // ── Depth darkening — deeper = darker ────────────────────
  float depthDark = 1.0 - d * 0.35;
  vec3 col = (base + cAdd + rim + tl) * depthDark;

  // Clamp: min 0.02 (never pure black), max 0.88 (never pure white)
  col = clamp(col, vec3(0.02), vec3(0.88));

  // Whiteout at end
  col = mix(col, vec3(1.0), uWhiteout);

  float alpha = 0.80 + fr * 0.15;
  gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
}
