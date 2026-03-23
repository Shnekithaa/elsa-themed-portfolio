import React, { useRef, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import gsap from "gsap";

export default function BruniButton({ hover, phase }) {
  const groupRef = useRef();
  const coreRef = useRef();
  const glowRef = useRef();
  const outerRef = useRef();
  const flameRef = useRef();
  const agitatedRef = useRef(false);

  // React to hover
  useEffect(() => {
    agitatedRef.current = hover;
    if (!coreRef.current || !glowRef.current) return;

    if (hover) {
      gsap.to(coreRef.current.scale, { x: 1.35, y: 1.35, z: 1.35, duration: 0.3, ease: "back.out" });
      gsap.to(coreRef.current.material, { emissiveIntensity: 3.5, duration: 0.3 });
      gsap.to(glowRef.current.material, { opacity: 0.55, duration: 0.3 });
      gsap.to(outerRef.current.material, { opacity: 0.3, duration: 0.3 });
    } else {
      gsap.to(coreRef.current.scale, { x: 1, y: 1, z: 1, duration: 0.4, ease: "power2.out" });
      gsap.to(coreRef.current.material, { emissiveIntensity: 1.2, duration: 0.4 });
      gsap.to(glowRef.current.material, { opacity: 0.28, duration: 0.4 });
      gsap.to(outerRef.current.material, { opacity: 0.12, duration: 0.4 });
    }
  }, [hover]);

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.getElapsedTime();
    const speed = agitatedRef.current ? 5 : 1.8;

    // Bobbing
    groupRef.current.position.y = -1.59 + Math.sin(t * speed) * (agitatedRef.current ? 0.10 : 0.05);
    groupRef.current.rotation.y = t * (agitatedRef.current ? 2.5 : 0.6);

    // Flame flicker
    if (flameRef.current) {
      const flicker = 0.9 + Math.sin(t * 18 + 1.2) * 0.12 + Math.random() * 0.06;
      flameRef.current.scale.y = flicker;
      flameRef.current.scale.x = 0.9 + Math.sin(t * 13) * 0.08;
    }

    // Pulsing glow
    if (glowRef.current) {
      glowRef.current.scale.setScalar(
        1 + Math.sin(t * 3.5) * (agitatedRef.current ? 0.18 : 0.07)
      );
    }
  });

  return (
    <group ref={groupRef} position={[0, -1.59, 0.1]}>
      {/* Outer ambient sphere */}
      <mesh ref={outerRef}>
        <sphereGeometry args={[0.45, 16, 16]} />
        <meshBasicMaterial
          color="#c084fc"
          transparent
          opacity={0.12}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Mid glow */}
      <mesh ref={glowRef}>
        <sphereGeometry args={[0.28, 16, 16]} />
        <meshBasicMaterial
          color="#e879f9"
          transparent
          opacity={0.28}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Core body – Bruni */}
      <mesh ref={coreRef}>
        <sphereGeometry args={[0.18, 16, 16]} />
        <meshStandardMaterial
          color="#d946ef"
          emissive="#9333ea"
          emissiveIntensity={1.2}
          roughness={0.1}
          metalness={0.3}
        />
      </mesh>

      {/* Flame plume */}
      <mesh ref={flameRef} position={[0, 0.22, 0]}>
        <coneGeometry args={[0.08, 0.32, 8, 1, true]} />
        <meshBasicMaterial
          color="#f0abfc"
          transparent
          opacity={0.75}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Eyes */}
      <mesh position={[-0.07, 0.07, 0.15]}>
        <sphereGeometry args={[0.025, 8, 8]} />
        <meshBasicMaterial color="#fff" />
      </mesh>
      <mesh position={[0.07, 0.07, 0.15]}>
        <sphereGeometry args={[0.025, 8, 8]} />
        <meshBasicMaterial color="#fff" />
      </mesh>
    </group>
  );
}