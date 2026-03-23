import React, { useRef, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import gsap from "gsap";

/* ── Single spire ────────────────────────────────────────── */
function Spire({ position, height, radius, color }) {
  return (
    <mesh position={position} castShadow>
      <coneGeometry args={[radius, height, 5, 1]} />
      <meshPhysicalMaterial
        color={color}
        transmission={0.6}
        roughness={0.1}
        ior={1.45}
        transparent
        opacity={0.65}
        envMapIntensity={1.2}
      />
    </mesh>
  );
}

export default function IcePalaceSilhouette({ phase }) {
  const groupRef = useRef();
  const glowRef = useRef();

  // Glow intensity reacts to phase
  useEffect(() => {
    if (!glowRef.current) return;
    if (phase === "shatter") {
      gsap.to(glowRef.current.material, { opacity: 0.9, duration: 1.5, ease: "power2.out" });
      gsap.to(glowRef.current.scale, { x: 1.6, y: 1.6, z: 1.6, duration: 2, ease: "power2.out" });
    } else if (phase === "sent") {
      gsap.to(glowRef.current.material, { opacity: 1, duration: 0.5 });
    } else {
      gsap.to(glowRef.current.material, { opacity: 0.4, duration: 1.2 });
      gsap.to(glowRef.current.scale, { x: 1, y: 1, z: 1, duration: 1.5 });
    }
  }, [phase]);

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.getElapsedTime();
    groupRef.current.position.y = -3 + Math.sin(t * 0.3) * 0.08;
    if (glowRef.current) {
      glowRef.current.material.opacity =
        glowRef.current.material.opacity * 0.98 +
        (phase === "shatter" || phase === "sent" ? 0.9 : 0.4) * 0.02;
    }
  });

  const baseColor = "#7dd3fc";
  const spireColor = "#bae6fd";

  return (
    <group ref={groupRef} position={[0, -3, -60]}>
      {/* Palace base */}
      <mesh position={[0, 3, 0]}>
        <boxGeometry args={[12, 6, 3]} />
        <meshPhysicalMaterial
          color={baseColor}
          transmission={0.65}
          roughness={0.15}
          ior={1.45}
          transparent
          opacity={0.55}
        />
      </mesh>

      {/* Wings */}
      <mesh position={[-8, 2, 0]}>
        <boxGeometry args={[5, 4, 2.5]} />
        <meshPhysicalMaterial color={baseColor} transmission={0.6} roughness={0.2} transparent opacity={0.5} />
      </mesh>
      <mesh position={[8, 2, 0]}>
        <boxGeometry args={[5, 4, 2.5]} />
        <meshPhysicalMaterial color={baseColor} transmission={0.6} roughness={0.2} transparent opacity={0.5} />
      </mesh>

      {/* Main spires */}
      <Spire position={[0, 10, 0]}   height={10} radius={1.2} color={spireColor} />
      <Spire position={[-3, 8, 0]}   height={7}  radius={0.8} color={spireColor} />
      <Spire position={[3, 8, 0]}    height={7}  radius={0.8} color={spireColor} />
      <Spire position={[-7, 6.5, 0]} height={5}  radius={0.6} color={spireColor} />
      <Spire position={[7, 6.5, 0]}  height={5}  radius={0.6} color={spireColor} />
      <Spire position={[-10, 4, 0]}  height={4}  radius={0.5} color={spireColor} />
      <Spire position={[10, 4, 0]}   height={4}  radius={0.5} color={spireColor} />

      {/* Ambient glow aura */}
      <mesh ref={glowRef} position={[0, 5, -1]}>
        <sphereGeometry args={[9, 16, 16]} />
        <meshBasicMaterial
          color="#60a5fa"
          transparent
          opacity={0.4}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.BackSide}
        />
      </mesh>

      {/* Rim light strip */}
      <pointLight
        position={[0, 8, 2]}
        color="#7dd3fc"
        intensity={phase === "shatter" ? 8 : 2}
        distance={50}
      />
    </group>
  );
}