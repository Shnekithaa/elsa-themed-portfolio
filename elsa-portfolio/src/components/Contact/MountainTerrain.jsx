import React, { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

/* ── Animated snow ground (dark, drifting) ───────────────── */
function SnowGround() {
  const meshRef = useRef();

  useFrame(({ clock }) => {
    if (!meshRef.current) return;
    // Subtle undulation to simulate wind-swept snow surface
    const pos = meshRef.current.geometry.attributes.position;
    const t = clock.getElapsedTime();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const wave =
        Math.sin(x * 0.18 + t * 0.55) * 0.08 +
        Math.sin(z * 0.14 + t * 0.42) * 0.06 +
        Math.sin((x + z) * 0.09 + t * 0.3) * 0.04;
      pos.setY(i, wave);
    }
    pos.needsUpdate = true;
    meshRef.current.geometry.computeVertexNormals();
  });

  return (
    <mesh ref={meshRef} rotation={[0, 0, 0]} position={[0, -3.1, 0]} receiveShadow>
      <planeGeometry args={[140, 140, 80, 80]} />
      <meshStandardMaterial
        color="#0d1b3e"
        roughness={0.92}
        metalness={0.05}
        envMapIntensity={0.3}
      />
    </mesh>
  );
}

/* ── Snow shimmer overlay (specular patches) ─────────────── */
function SnowShimmer() {
  const meshRef = useRef();
  useFrame(({ clock }) => {
    if (!meshRef.current) return;
    meshRef.current.material.opacity =
      0.12 + Math.sin(clock.getElapsedTime() * 0.7) * 0.04;
  });
  return (
    <mesh rotation={[-Math.PI / 2 + 0.01, 0, 0]} position={[0, -3.0, 0]}>
      <planeGeometry args={[140, 140, 1, 1]} />
      <meshBasicMaterial
        color="#38bdf8"
        transparent
        opacity={0.12}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </mesh>
  );
}

/* ── Drifting ground-level snow particles ────────────────── */
function GroundSnowDrift() {
  const COUNT = 600;
  const pointsRef = useRef();

  const { positions, speeds, offsets } = useMemo(() => {
    const positions = new Float32Array(COUNT * 3);
    const speeds    = new Float32Array(COUNT);
    const offsets   = new Float32Array(COUNT);
    for (let i = 0; i < COUNT; i++) {
      positions[i * 3]     = (Math.random() - 0.5) * 80;
      positions[i * 3 + 1] = -3.0 + Math.random() * 0.6;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 60;
      speeds[i]  = Math.random() * 0.04 + 0.015;
      offsets[i] = Math.random() * Math.PI * 2;
    }
    return { positions, speeds, offsets };
  }, []);

  useFrame(({ clock }) => {
    if (!pointsRef.current) return;
    const t = clock.getElapsedTime();
    const pos = pointsRef.current.geometry.attributes.position;
    for (let i = 0; i < COUNT; i++) {
      // Drift rightward + sine wobble
      pos.setX(i, pos.getX(i) + speeds[i]);
      pos.setZ(i, pos.getZ(i) + Math.sin(t * 0.4 + offsets[i]) * 0.01);
      // Wrap around
      if (pos.getX(i) > 40) pos.setX(i, -40);
    }
    pos.needsUpdate = true;
  });

  const texture = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 32;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0,   "rgba(255,255,255,1)");
    g.addColorStop(0.4, "rgba(180,220,255,0.6)");
    g.addColorStop(1,   "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 32, 32);
    return new THREE.CanvasTexture(c);
  }, []);

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={COUNT}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.12}
        sizeAttenuation
        map={texture}
        color="#c7e8ff"
        transparent
        alphaTest={0.01}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        opacity={0.75}
      />
    </points>
  );
}

/* ── Falling snow from sky ───────────────────────────────── */
function FallingSnow() {
  const COUNT = 900;
  const pointsRef = useRef();

  const { positions, speeds, offsets } = useMemo(() => {
    const positions = new Float32Array(COUNT * 3);
    const speeds    = new Float32Array(COUNT);
    const offsets   = new Float32Array(COUNT);
    for (let i = 0; i < COUNT; i++) {
      positions[i * 3]     = (Math.random() - 0.5) * 70;
      positions[i * 3 + 1] = Math.random() * 28 - 4;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 40;
      speeds[i]  = Math.random() * 0.025 + 0.008;
      offsets[i] = Math.random() * Math.PI * 2;
    }
    return { positions, speeds, offsets };
  }, []);

  useFrame(({ clock }) => {
    if (!pointsRef.current) return;
    const t = clock.getElapsedTime();
    const pos = pointsRef.current.geometry.attributes.position;
    for (let i = 0; i < COUNT; i++) {
      pos.setY(i, pos.getY(i) - speeds[i]);
      pos.setX(i, pos.getX(i) + Math.sin(t * 0.3 + offsets[i]) * 0.008);
      if (pos.getY(i) < -3.2) {
        pos.setY(i, 24);
        pos.setX(i, (Math.random() - 0.5) * 70);
        pos.setZ(i, (Math.random() - 0.5) * 40);
      }
    }
    pos.needsUpdate = true;
  });

  const texture = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 16;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(8, 8, 0, 8, 8, 8);
    g.addColorStop(0,   "rgba(220,240,255,1)");
    g.addColorStop(0.5, "rgba(160,210,255,0.5)");
    g.addColorStop(1,   "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 16, 16);
    return new THREE.CanvasTexture(c);
  }, []);

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={COUNT}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.09}
        sizeAttenuation
        map={texture}
        color="#dff0ff"
        transparent
        alphaTest={0.01}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        opacity={0.65}
      />
    </points>
  );
}

/* ── Mountain peak ───────────────────────────────────────── */
function MountainPeak({ position, scaleArr, color }) {
  const geom = useMemo(() => {
    const g = new THREE.ConeGeometry(1, 1, 6, 1);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      if (pos.getY(i) < 0.45) {
        pos.setX(i, pos.getX(i) + (Math.random() - 0.5) * 0.12);
        pos.setZ(i, pos.getZ(i) + (Math.random() - 0.5) * 0.12);
      }
    }
    g.computeVertexNormals();
    return g;
  }, []);

  return (
    <group position={position} scale={scaleArr} castShadow>
      {/* Dark body */}
      <mesh geometry={geom}>
        <meshStandardMaterial color={color} roughness={0.9} metalness={0.04} />
      </mesh>
      {/* Snow cap */}
      <mesh position={[0, 0.38, 0]} scale={[0.42, 0.36, 0.42]}>
        <coneGeometry args={[0.55, 0.75, 6, 1]} />
        <meshStandardMaterial color="#cce8ff" roughness={0.65} />
      </mesh>
    </group>
  );
}

/* ── Ice crystals on ground ──────────────────────────────── */
function IceCrystal({ position }) {
  const ref = useRef();
  const seed = position[0] * 3.14;
  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.rotation.y = clock.getElapsedTime() * 0.28 + seed;
  });
  return (
    <group ref={ref} position={position}>
      <mesh>
        <octahedronGeometry args={[0.14, 0]} />
        <meshPhysicalMaterial
          color="#7dd3fc"
          transmission={0.75}
          roughness={0.04}
          ior={1.45}
          transparent
          opacity={0.82}
          envMapIntensity={1}
        />
      </mesh>
    </group>
  );
}

/* ── Full terrain ────────────────────────────────────────── */
export default function MountainTerrain() {
  const mountains = useMemo(() => [
    { pos: [-28, 0, -35], scale: [10, 22, 10], color: "#0d1f40" },
    { pos: [-15, 0, -42], scale: [8,  18, 8],  color: "#0e2348" },
    { pos: [25,  0, -38], scale: [11, 24, 11], color: "#0a1830" },
    { pos: [12,  0, -45], scale: [7,  15, 7],  color: "#0c1e3e" },
    { pos: [-5,  0, -50], scale: [9,  20, 9],  color: "#0b1d3a" },
    { pos: [40,  0, -30], scale: [6,  13, 6],  color: "#111f3a" },
    { pos: [-40, 0, -28], scale: [7,  16, 7],  color: "#0d2040" },
  ], []);

  const crystals = useMemo(() => [
    [-4, -3.0, 5], [3, -3.0, 6], [-2, -3.0, 8],
    [5, -3.0, 4], [-6, -3.0, 7], [1, -3.0, 10],
    [-3, -3.0, 3], [4, -3.0, 9],
  ], []);

  return (
    <group>
      <SnowGround />
      <SnowShimmer />
      <GroundSnowDrift />
      <FallingSnow />

      {mountains.map((m, i) => (
        <MountainPeak
          key={i}
          position={[m.pos[0], m.pos[1] - 3, m.pos[2]]}
          scaleArr={m.scale}
          color={m.color}
        />
      ))}

      {crystals.map((pos, i) => (
        <IceCrystal key={i} position={pos} />
      ))}

      {/* Deep horizon fade */}
      <mesh position={[0, 4, -32]}>
        <planeGeometry args={[140, 22]} />
        <meshBasicMaterial
          color="#04051a"
          transparent
          opacity={0.72}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}