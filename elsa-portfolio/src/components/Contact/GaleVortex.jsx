import React, { useRef, useMemo, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

const PARTICLE_COUNT = 3600;

export default function GaleVortex({ phase }) {
  const pointsRef = useRef();
  const timeRef   = useRef(0);
  const speedRef  = useRef(1);
  const burstRef  = useRef(false);

  useEffect(() => {
    if (phase === "shatter") { burstRef.current = true;  speedRef.current = 1; }
    if (phase === "idle")    { burstRef.current = false; speedRef.current = 1; }
  }, [phase]);

  /* ── Initial spiral positions ──────────────────────────────
     Base at y = -3 (ground level).
     Spiral rises 26 world-units to y = +23.
     Radius:  wide at bottom (4.5wu) → narrow at mid (0.8wu) → 
              widens again slightly at top (2.0wu).
     This creates a classic tornado funnel that:
       - frames the bottom of the form at its narrowest waist
       - fans out dramatically at ground and sky                */
  const { positions, colors, sizes } = useMemo(() => {
    const positions = new Float32Array(PARTICLE_COUNT * 3);
    const colors    = new Float32Array(PARTICLE_COUNT * 3);
    const sizes     = new Float32Array(PARTICLE_COUNT);

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const t     = i / PARTICLE_COUNT;           // 0 → 1 (bottom → top)
      const angle = t * Math.PI * 2 * 20;         // 20 full turns

      // Height: -3 (ground) → +23 (sky)
      const height = t * 26 - 3;

      // Radius profile — wide base, narrow waist around y=2, wider top
      //   t=0   (y=-3): radius=4.5  (ground spread)
      //   t=0.19 (y=2):  radius=0.8  (waist — sits around form centre)
      //   t=1   (y=23): radius=3.0  (sky bloom)
      const waist = Math.pow(Math.abs(t - 0.19), 0.55);  // 0 at waist, 1 at ends
      const radiusBase =
        t < 0.19
          ? THREE.MathUtils.lerp(4.5, 0.8, t / 0.19)      // bottom funnel inward
          : THREE.MathUtils.lerp(0.8, 3.0, (t - 0.19) / 0.81); // top bloom outward
      const radius = radiusBase + (Math.random() - 0.5) * 0.6;

      positions[i * 3]     = Math.cos(angle) * radius;
      positions[i * 3 + 1] = height + (Math.random() - 0.5) * 0.6;
      positions[i * 3 + 2] = Math.sin(angle) * radius;

      // Colour gradient: deep cyan at base → bright violet mid → white-blue top
      const cyan   = new THREE.Color("#06b6d4");
      const violet = new THREE.Color("#a855f7");
      const ice    = new THREE.Color("#e0f7ff");

      let col;
      if (t < 0.35)       col = cyan.clone().lerp(violet, t / 0.35);
      else if (t < 0.70)  col = violet.clone().lerp(ice,   (t - 0.35) / 0.35);
      else                col = ice.clone();

      colors[i * 3]     = Math.min(1, col.r + (Math.random() - 0.5) * 0.10);
      colors[i * 3 + 1] = Math.min(1, col.g + (Math.random() - 0.5) * 0.10);
      colors[i * 3 + 2] = Math.min(1, col.b + (Math.random() - 0.5) * 0.10);

      // Particles near the waist are smaller → tighter definition
      const sizeScale = 0.5 + waist * 1.8;
      sizes[i] = (Math.random() * 2.2 + 0.6) * sizeScale;
    }
    return { positions, colors, sizes };
  }, []);

  const origPos = useMemo(() => positions.slice(), [positions]);

  useFrame((_, delta) => {
    if (!pointsRef.current) return;

    if (burstRef.current) {
      speedRef.current = Math.min(speedRef.current + delta * 3.5, 8);
    } else {
      speedRef.current = THREE.MathUtils.lerp(speedRef.current, 1, delta * 0.4);
    }

    timeRef.current += delta * 0.42 * speedRef.current;
    const t   = timeRef.current;
    const pos = pointsRef.current.geometry.attributes.position.array;

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const ox = origPos[i * 3];
      const oy = origPos[i * 3 + 1];
      const oz = origPos[i * 3 + 2];

      // Spin around Y axis
      const angle = Math.atan2(oz, ox) + t * 0.65;
      const r     = Math.sqrt(ox * ox + oz * oz);

      pos[i * 3]     = Math.cos(angle) * r;
      pos[i * 3 + 1] = oy + Math.sin(t * 0.55 + i * 0.008) * 0.10;
      pos[i * 3 + 2] = Math.sin(angle) * r;

      // On burst: sweep upward fast
      if (burstRef.current) {
        pos[i * 3 + 1] += (speedRef.current - 1) * delta * 3.5;
      }
    }
    pointsRef.current.geometry.attributes.position.needsUpdate = true;
  });

  /* ── Glow particle texture ─────────────────────────────── */
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0,    "rgba(255,255,255,1)");
    g.addColorStop(0.2,  "rgba(190,200,255,0.9)");
    g.addColorStop(0.55, "rgba(100,150,255,0.35)");
    g.addColorStop(1,    "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }, []);

  return (
    /* Group sits at world origin — particles start at y=-3 (ground) */
    <group position={[0, 0, 0]}>
      <points ref={pointsRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" count={PARTICLE_COUNT}
            array={positions} itemSize={3} />
          <bufferAttribute attach="attributes-color" count={PARTICLE_COUNT}
            array={colors} itemSize={3} />
          <bufferAttribute attach="attributes-size" count={PARTICLE_COUNT}
            array={sizes} itemSize={1} />
        </bufferGeometry>
        <pointsMaterial
          size={0.15}
          sizeAttenuation
          vertexColors
          map={tex}
          transparent
          alphaTest={0.01}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Ground spark ring — cyan glow at base of vortex */}
      <GroundRing />

      {/* Core glow at waist (y≈2 = form centre) */}
      <CoreGlow />
    </group>
  );
}

/* Pulsing ring at ground level */
function GroundRing() {
  const ref = useRef();
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.getElapsedTime();
    ref.current.scale.setScalar(1 + Math.sin(t * 1.8) * 0.06);
    ref.current.material.opacity = 0.22 + Math.sin(t * 2.3) * 0.08;
  });
  return (
    <mesh ref={ref} rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.9, 0]}>
      <ringGeometry args={[2.8, 4.8, 64]} />
      <meshBasicMaterial
        color="#22d3ee"
        transparent opacity={0.22}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

/* Pulsing glow sphere at the waist — sits at y≈2 (form midpoint) */
function CoreGlow() {
  const ref = useRef();
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.getElapsedTime();
    ref.current.scale.setScalar(1 + Math.sin(t * 1.9) * 0.09);
    ref.current.material.opacity = 0.14 + Math.sin(t * 1.5) * 0.05;
  });
  return (
    <mesh ref={ref} position={[0, 2, 0]}>
      <sphereGeometry args={[1.6, 16, 16]} />
      <meshBasicMaterial
        color="#a855f7"
        transparent opacity={0.14}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </mesh>
  );
}