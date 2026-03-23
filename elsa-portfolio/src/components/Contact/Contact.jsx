import React, { useState, useRef, useEffect } from "react";
import { Canvas } from "@react-three/fiber";
import { Stars, Environment } from "@react-three/drei";
import styles from "./Contact.module.css";
import GaleVortex from "./GaleVortex";
import FloatingFormPanes from "./FloatingFormPanes";
import MountainTerrain from "./MountainTerrain";
import IcePalaceSilhouette from "./IcePalaceSilhouette";
import CustomCursor from "./CustomCursor";

export default function Contact() {
  const [formData,      setFormData]      = useState({ name: "", email: "", message: "" });
  const [phase,         setPhase]         = useState("idle");
  const [submitTrigger, setSubmitTrigger] = useState(0);
  const [visualReset,   setVisualReset]   = useState(0);
  const wrapperRef = useRef();

  /* Hard-reset 3D pane rotations when section scrolls back into view */
  useEffect(() => {
    if (!wrapperRef.current) return;
    const io = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setVisualReset(n => n + 1); },
      { threshold: 0.1 }
    );
    io.observe(wrapperRef.current);
    return () => io.disconnect();
  }, []);

  const handleChange = (field, value) =>
    setFormData(prev => ({ ...prev, [field]: value }));

  /* Called by FloatingFormPanes AFTER its own validation passes */
  const handleSend = () => {
    if (phase !== "idle") return;
    setPhase("sending");
    setSubmitTrigger(n => n + 1);
    setTimeout(() => setPhase("shatter"), 400);
    setTimeout(() => setPhase("sent"),    3200);
  };

  const handleReset = () => {
    setFormData({ name: "", email: "", message: "" });
    setPhase("idle");
    setSubmitTrigger(n => n + 1);
    setVisualReset(n => n + 1);
  };

  return (
    <div ref={wrapperRef} className={styles.wrapper}>
      <CustomCursor />

      {/* Header — floats above canvas */}
      <div className={styles.headerOverlay}>
        <p className={styles.sectionLabel}>~ contact ~</p>
        <h1 className={styles.title}>Message in the Gale</h1>
        <p className={styles.subtitle}>
          Cast your words into the wind. The Gale carries all.
        </p>
      </div>

      {/* Thank You — shown after send animation */}
      {phase === "sent" && (
        <div className={styles.thankYouOverlay}>
          <div className={styles.thankYouContent}>
            <div className={styles.iceRune}>✦</div>
            <h2 className={styles.thankYouTitle}>Carried by the Gale</h2>
            <p className={styles.thankYouText}>
              Your message has been swept into the sky toward the Ice Palace.
              I will find it in the wind.
            </p>
            <button className={styles.resetBtn} onClick={handleReset}>
              ❄ Send Another
            </button>
          </div>
        </div>
      )}

      {/* 3D Canvas — contains everything including the form */}
      <Canvas
        className={styles.canvas}
        camera={{ position: [0, 1.5, 13], fov: 52, near: 0.1, far: 300 }}
        gl={{ antialias: true, alpha: false }}
        shadows
      >
        <color attach="background" args={["#03030f"]} />
        <fog attach="fog" args={["#06061a", 30, 120]} />

        <ambientLight color="#5b3a8c" intensity={0.6} />
        <ambientLight color="#0e7c9e" intensity={0.4} />
        <directionalLight
          position={[10, 30, -20]} color="#a8d8f0" intensity={2.5}
          castShadow shadow-mapSize={[2048, 2048]}
          shadow-camera-far={100} shadow-camera-left={-30}
          shadow-camera-right={30} shadow-camera-top={30} shadow-camera-bottom={-30}
        />
        <pointLight position={[-8, 8, 5]} color="#c084fc" intensity={1.2} distance={40} />
        <pointLight position={[8,  5, 8]} color="#22d3ee" intensity={0.8} distance={30} />

        <Stars radius={80} depth={60} count={4000} factor={3} saturation={0.8} fade speed={0.4} />

        <MountainTerrain />
        <IcePalaceSilhouette phase={phase} />
        <GaleVortex phase={phase} />

        {/* Form lives fully inside Canvas as 3D glass + Html portals */}
        <FloatingFormPanes
          formData={formData}
          onChange={handleChange}
          onSend={handleSend}
          phase={phase}
          submitTrigger={submitTrigger}
          visualReset={visualReset}
        />

        <Environment preset="night" />
      </Canvas>
    </div>
  );
}