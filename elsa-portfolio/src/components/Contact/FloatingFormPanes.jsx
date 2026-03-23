import React, { useRef, useEffect, useMemo, useState, useCallback } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import gsap from "gsap";
import BruniButton from "./BruniButton";

/* ─────────────────────────────────────────────────────────────
   ARCHITECTURE
   Each field row = one <group> that bobs/tilts in 3D.
   Inside each group:
     1. A glass <mesh> — the decorative pane
     2. A <Html center> portal — NOT transform, so DOM pixels
        stay at a fixed screen size. distanceFactor scales the
        div to match the glass mesh width on screen.
   
   The HTML div is absolutely transparent — zero background,
   zero border — so you only ever see the glass mesh behind it.
   Inputs have semi-transparent dark bg so they're readable.
   ───────────────────────────────────────────────────────────── */

/* ── Layout ─────────────────────────────────────────────────
   Camera: position=[0,1.5,13], fov=52
   Group position: [0, 0.2, 3.8]  → effective z-distance ≈ 9.2

   At fov=52, z=9.2:
     visible height = 2 * tan(26°) * 9.2 ≈ 9.0 world-units
     screen height = viewport px
     scale = viewport_px / 9.0

   We hard-code distanceFactor=8 which makes 100px in HTML
   correspond to roughly 1 world-unit at z=3.8 from the group.
   Pane width = 2.8wu → HTML container = 280px
   ───────────────────────────────────────────────────────────── */
const PW = 2.8;        // glass pane width  (world units)
const PH_ROW = 0.82;   // name / email pane height
const PH_MSG = 1.60;   // message pane height
const PH_BTN = 0.68;   // send button pane height
const PD = 0.09;       // glass depth

const GAP = 0.18;      // gap between panes (breathing room)

// Y centres — computed so stack is vertically centred at y≈0.3
const SEND_Y  = -1.59;
const MSG_Y   = -0.27;
const EMAIL_Y =  1.12;
const NAME_Y  =  2.12;

const PANES = [
  { id: "name",    y: NAME_Y,  h: PH_ROW, htmlH: 72  },
  { id: "email",   y: EMAIL_Y, h: PH_ROW, htmlH: 72  },
  { id: "message", y: MSG_Y,   h: PH_MSG, htmlH: 126 },
  { id: "send",    y: SEND_Y,  h: PH_BTN, htmlH: 52  },
];

const DF = 8; // distanceFactor — 100px HTML = 1wu at this distance

/* ── Glass material ─────────────────────────────────────── */
const GLASS = {
  transmission: 0.90, roughness: 0.05, metalness: 0,
  ior: 1.5, thickness: 0.25,
  color: "#2a8ab8",
  attenuationColor: "#7dd3fc", attenuationDistance: 3,
  transparent: true, opacity: 0.48,
  side: THREE.DoubleSide, envMapIntensity: 1.0,
};

/* ── Validation ─────────────────────────────────────────── */
function validate(data) {
  const e = {};
  if (!data.name.trim())    e.name    = "The wind needs a name to carry.";
  if (!data.email.trim())   e.email   = "Where shall the Gale find you?";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email))
                            e.email   = "That realm address looks incomplete.";
  if (!data.message.trim()) e.message = "Whisper something to the wind first.";
  else if (data.message.trim().length < 10)
                            e.message = "The Gale needs more than 10 characters.";
  return e;
}

function shake(el) {
  if (!el) return;
  el.animate(
    [{transform:"translateX(0)"},{transform:"translateX(-5px)"},
     {transform:"translateX(5px)"},{transform:"translateX(-3px)"},
     {transform:"translateX(3px)"},{transform:"translateX(0)"}],
    { duration: 280, easing: "ease-in-out" }
  );
}

/* ── Inline styles for HTML portal content ──────────────── */
const HS = {
  wrap: {
    width: "280px",
    boxSizing: "border-box",
    padding: "8px 14px 10px",
    fontFamily: "inherit",
  },
  label: {
    display: "block",
    fontFamily: "'Cinzel Decorative', cursive",
    fontSize: "8px",
    letterSpacing: "0.28em",
    textTransform: "uppercase",
    color: "#67e8f9",
    marginBottom: "5px",
    textShadow: "0 0 8px rgba(34,211,238,0.7)",
    whiteSpace: "nowrap",
  },
  input: {
    display: "block",
    width: "100%",
    background: "rgba(2,7,28,0.82)",
    border: "1px solid rgba(165,243,252,0.30)",
    borderRadius: "3px",
    color: "#f0f9ff",
    fontFamily: "'Cormorant Garamond', Georgia, serif",
    fontSize: "13px",
    fontWeight: 400,
    padding: "6px 10px",
    outline: "none",
    boxSizing: "border-box",
    letterSpacing: "0.02em",
    lineHeight: "1.4",
    transition: "border-color 0.25s",
    caretColor: "#a5f3fc",
  },
  textarea: {
    display: "block",
    width: "100%",
    background: "rgba(2,7,28,0.82)",
    border: "1px solid rgba(165,243,252,0.30)",
    borderRadius: "3px",
    color: "#f0f9ff",
    fontFamily: "'Cormorant Garamond', Georgia, serif",
    fontSize: "13px",
    fontWeight: 400,
    padding: "6px 10px",
    outline: "none",
    boxSizing: "border-box",
    letterSpacing: "0.02em",
    lineHeight: "1.4",
    resize: "none",
    transition: "border-color 0.25s",
    caretColor: "#a5f3fc",
    minHeight: "80px",
  },
  errMsg: {
    display: "block",
    marginTop: "3px",
    fontFamily: "'Cormorant Garamond', Georgia, serif",
    fontSize: "10px",
    fontStyle: "italic",
    color: "#fb7185",
    letterSpacing: "0.02em",
    textShadow: "0 0 6px rgba(251,113,133,0.5)",
  },
  btn: {
    width: "100%",
    padding: "9px 14px",
    background: "linear-gradient(135deg,rgba(109,40,217,0.65),rgba(6,182,212,0.42))",
    border: "1px solid rgba(192,132,252,0.70)",
    borderRadius: "3px",
    color: "#fff",
    fontFamily: "'Cinzel Decorative', cursive",
    fontSize: "9px",
    letterSpacing: "0.26em",
    textTransform: "uppercase",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px",
    transition: "all 0.26s ease",
    textShadow: "0 0 10px rgba(192,132,252,0.9)",
    boxShadow: "0 0 16px rgba(109,40,217,0.35)",
    boxSizing: "border-box",
  },
};

const FOCUS = { borderColor: "rgba(192,132,252,0.80)", boxShadow: "0 0 10px rgba(192,132,252,0.35)" };
const BLUR  = { borderColor: "rgba(165,243,252,0.30)", boxShadow: "none" };
const ERR   = { borderColor: "rgba(251,113,133,0.75)", boxShadow: "0 0 8px rgba(251,113,133,0.3)" };

/* ── Single row: glass mesh + Html portal ───────────────── */
function PaneRow({ pane, index, phase, resetKey, children, isActive }) {
  const groupRef = useRef();
  const meshRef  = useRef();
  const rimRef   = useRef();
  const shattered = useRef(false);
  const seed = index * 1.1 + 0.4;

  /* Floating — absolute sin assignment, never accumulates */
  useFrame(({ clock }) => {
    const g = groupRef.current;
    if (!g || shattered.current) return;
    if (phase === "shatter" || phase === "sent") return;
    const t = clock.getElapsedTime();
    g.position.y = pane.y + Math.sin(t * 0.48 + seed) * 0.040;
    g.rotation.x = Math.sin(t * 0.35 + seed)       * 0.009;
    g.rotation.z = Math.sin(t * 0.30 + seed * 0.9) * 0.006;
    g.position.x = 0;
    g.position.z = 0;
    g.rotation.y = 0;
  });

  /* Shatter */
  useEffect(() => {
    if (phase !== "shatter" || shattered.current) return;
    shattered.current = true;
    const g = groupRef.current;
    if (!g) return;
    const dir = index % 2 === 0 ? -1 : 1;
    gsap.to(g.position, { y: pane.y+18+index*4, x: dir*(2.5+index), z:-14,
      duration:2.8, ease:"power3.in", delay:index*0.10 });
    gsap.to(g.rotation, {
      x: dir * Math.PI * 2, y: -dir * Math.PI * 2.5, z: Math.PI * 1.5,
      duration:2.8, ease:"power2.in", delay:index*0.10 });
    if (meshRef.current)
      gsap.to(meshRef.current.material, { opacity:0, duration:0.38, delay:index*0.10 });
  }, [phase]);

  /* Reset */
  useEffect(() => {
    shattered.current = false;
    const g = groupRef.current;
    if (!g) return;
    gsap.killTweensOf(g.position);
    gsap.killTweensOf(g.rotation);
    g.position.set(0, pane.y, 0);
    g.rotation.set(0, 0, 0);
    if (meshRef.current) {
      gsap.killTweensOf(meshRef.current.material);
      meshRef.current.material.opacity = 0.48;
    }
  }, [resetKey]);

  return (
    <group ref={groupRef} position={[0, pane.y, 0]}>
      {/* Decorative glass mesh — sits slightly behind the HTML */}
      <mesh ref={meshRef} position={[0, 0, -0.01]}>
        <boxGeometry args={[PW, pane.h, PD]} />
        <meshPhysicalMaterial {...GLASS} />
      </mesh>

      {/* Glowing edge rim */}
      <lineSegments ref={rimRef}>
        <edgesGeometry args={[new THREE.BoxGeometry(PW+0.018, pane.h+0.018, PD+0.006)]} />
        <lineBasicMaterial color="#a5f3fc" transparent opacity={0.28} />
      </lineSegments>

      {/*
        Html WITHOUT transform:
        - Renders at real screen pixel sizes
        - center=true anchors the div centre to the 3D position
        - distanceFactor scales the div so 100px ≈ 1wu
        - zIndexRange puts it above the canvas but lets mouse through
        - pointerEvents controlled by isActive
      */}
      <Html
        center
        distanceFactor={DF}
        zIndexRange={[20, 0]}
        style={{
          pointerEvents: isActive ? "all" : "none",
          userSelect: "none",
        }}
      >
        {children}
      </Html>
    </group>
  );
}

/* ── Shatter cloud ───────────────────────────────────────── */
function ShatterCloud({ active }) {
  const meshRef = useRef();
  const dummy   = useMemo(() => new THREE.Object3D(), []);
  const COUNT   = 280;
  const data    = useMemo(() => Array.from({ length: COUNT }, () => ({
    pos:    new THREE.Vector3((Math.random()-0.5)*5, Math.random()*2.5, (Math.random()-0.5)*2.5),
    vel:    new THREE.Vector3((Math.random()-0.5)*0.14, Math.random()*0.25+0.05, -(Math.random()*0.08+0.03)),
    rot:    new THREE.Euler(Math.random()*Math.PI,Math.random()*Math.PI,Math.random()*Math.PI),
    rotVel: new THREE.Vector3((Math.random()-0.5)*0.08,(Math.random()-0.5)*0.08,(Math.random()-0.5)*0.08),
    scale:  Math.random()*0.12+0.04,
  })), []);
  const alive = useRef(false);
  useEffect(() => { if (active) alive.current = true; }, [active]);
  useFrame(() => {
    if (!alive.current || !meshRef.current) return;
    data.forEach((p, i) => {
      p.pos.addScaledVector(p.vel,1); p.vel.y+=0.005;
      p.rot.x+=p.rotVel.x; p.rot.y+=p.rotVel.y; p.rot.z+=p.rotVel.z;
      dummy.position.copy(p.pos); dummy.rotation.copy(p.rot);
      dummy.scale.setScalar(p.scale); dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
  });
  if (!active) return null;
  return (
    <instancedMesh ref={meshRef} args={[null, null, COUNT]}>
      <tetrahedronGeometry args={[1,0]} />
      <meshPhysicalMaterial transmission={0.8} roughness={0.06} color="#bfdbfe"
        transparent opacity={0.7} blending={THREE.AdditiveBlending} depthWrite={false} />
    </instancedMesh>
  );
}

/* ── Main export ─────────────────────────────────────────── */
export default function FloatingFormPanes({
  formData, onChange, onSend, phase, submitTrigger, visualReset
}) {
  const groupRef  = useRef();
  const fieldRefs = { name: useRef(), email: useRef(), message: useRef() };
  const [errors,  setErrors]  = useState({});
  const [touched, setTouched] = useState({});
  const [btnHov,  setBtnHov]  = useState(false);

  const resetKey    = `${submitTrigger}_${visualReset ?? 0}`;
  const isShattered = phase === "shatter" || phase === "sent";
  const isActive    = phase === "idle";

  /* Parent sway */
  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    groupRef.current.rotation.y = Math.sin(clock.getElapsedTime() * 0.16) * 0.022;
  });

  /* Clear errors on reset */
  useEffect(() => {
    if (phase === "idle") { setErrors({}); setTouched({}); }
  }, [phase, resetKey]);

  const handleBlur = useCallback((field, el) => {
    Object.assign(el.style, BLUR);
    setTouched(p => ({ ...p, [field]: true }));
    setErrors(p => ({ ...p, [field]: validate(formData)[field] }));
  }, [formData]);

  const handleSend = useCallback(() => {
    if (!isActive) return;
    const errs = validate(formData);
    setTouched({ name:true, email:true, message:true });
    if (Object.keys(errs).length) {
      setErrors(errs);
      const first = ["name","email","message"].find(f => errs[f]);
      shake(fieldRefs[first]?.current);
      return;
    }
    setErrors({});
    onSend();
  }, [formData, isActive, onSend]);

  const inp = (field, el) => {
    onChange(field, el.target.value);
    if (errors[field]) {
      const fresh = validate({ ...formData, [field]: el.target.value });
      setErrors(p => ({ ...p, [field]: fresh[field] }));
    }
  };

  return (
    <group ref={groupRef} position={[0, 0.2, 3.8]}>
      <ShatterCloud active={isShattered} />

      {/* ── NAME ─────────────────────────────────────────── */}
      <PaneRow pane={PANES[0]} index={0} phase={phase} resetKey={resetKey} isActive={isActive}>
        <div style={HS.wrap}>
          <label style={HS.label}>✦ Your Name</label>
          <input
            ref={fieldRefs.name}
            type="text"
            placeholder="What shall the wind call you?"
            value={formData.name}
            onChange={e => inp("name", e)}
            onFocus={e => Object.assign(e.target.style, FOCUS)}
            onBlur={e  => handleBlur("name", e.target)}
            style={{ ...HS.input, ...(touched.name && errors.name ? ERR : {}) }}
          />
          {touched.name && errors.name &&
            <span style={HS.errMsg}>❄ {errors.name}</span>}
        </div>
      </PaneRow>

      {/* ── EMAIL ────────────────────────────────────────── */}
      <PaneRow pane={PANES[1]} index={1} phase={phase} resetKey={resetKey} isActive={isActive}>
        <div style={HS.wrap}>
          <label style={HS.label}>✦ Your Email</label>
          <input
            ref={fieldRefs.email}
            type="email"
            placeholder="Where does the Gale find you?"
            value={formData.email}
            onChange={e => inp("email", e)}
            onFocus={e => Object.assign(e.target.style, FOCUS)}
            onBlur={e  => handleBlur("email", e.target)}
            style={{ ...HS.input, ...(touched.email && errors.email ? ERR : {}) }}
          />
          {touched.email && errors.email &&
            <span style={HS.errMsg}>❄ {errors.email}</span>}
        </div>
      </PaneRow>

      {/* ── MESSAGE ──────────────────────────────────────── */}
      <PaneRow pane={PANES[2]} index={2} phase={phase} resetKey={resetKey} isActive={isActive}>
        <div style={HS.wrap}>
          <label style={HS.label}>✦ Your Message</label>
          <textarea
            ref={fieldRefs.message}
            placeholder="Whisper your words to the wind…"
            rows={4}
            value={formData.message}
            onChange={e => inp("message", e)}
            onFocus={e => Object.assign(e.target.style, FOCUS)}
            onBlur={e  => handleBlur("message", e.target)}
            style={{ ...HS.textarea, ...(touched.message && errors.message ? ERR : {}) }}
          />
          {touched.message && errors.message &&
            <span style={HS.errMsg}>❄ {errors.message}</span>}
        </div>
      </PaneRow>

      {/* ── SEND ─────────────────────────────────────────── */}
      <PaneRow pane={PANES[3]} index={3} phase={phase} resetKey={resetKey} isActive={isActive}>
        <div style={HS.wrap}>
          <button
            onClick={handleSend}
            disabled={!isActive}
            onMouseEnter={e => {
              setBtnHov(true);
              Object.assign(e.currentTarget.style, {
                background: "linear-gradient(135deg,rgba(109,40,217,0.90),rgba(6,182,212,0.65))",
                boxShadow: "0 0 28px rgba(192,132,252,0.75), 0 0 50px rgba(34,211,238,0.22)",
                transform: "translateY(-1px)",
              });
            }}
            onMouseLeave={e => {
              setBtnHov(false);
              Object.assign(e.currentTarget.style, {
                background: HS.btn.background,
                boxShadow: HS.btn.boxShadow,
                transform: "translateY(0)",
              });
            }}
            style={{ ...HS.btn }}
          >
            ❄ Release to the Gale ❄
          </button>
        </div>
      </PaneRow>

      {/* Bruni floats above the send pane */}
      <BruniButton hover={btnHov} phase={phase} />
    </group>
  );
}