import React, { useEffect, useRef } from "react";
import styles from "./CustomCursor.module.css";

export default function CustomCursor() {
  const cursorRef = useRef(null);
  const ringRef   = useRef(null);

  useEffect(() => {
    const dot  = cursorRef.current;
    const ring = ringRef.current;
    if (!dot || !ring) return;

    const onMove = (e) => {
      const x = e.clientX;
      const y = e.clientY;

      // Dot — set synchronously, zero delay, no RAF, no lerp
      dot.style.transform  = `translate(${x}px,${y}px) translate(-50%,-50%)`;
      // Ring — CSS transition handles the smooth follow, zero JS per frame
      ring.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`;

      // Hover state — direct DOM class toggle, no setState
      const tag = e.target.tagName?.toLowerCase() ?? "";
      const hov =
        tag === "button" || tag === "a" ||
        tag === "input"  || tag === "textarea" ||
        !!e.target.closest?.("button");
      dot.classList.toggle(styles.hovered, hov);
      ring.classList.toggle(styles.ringHovered, hov);
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  return (
    <>
      <div ref={cursorRef} className={styles.cursorDot} aria-hidden>
        <svg viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">
          <g stroke="currentColor" strokeLinecap="round" fill="none">
            <line x1="20" y1="2"  x2="20" y2="38" strokeWidth="2.2"/>
            <line x1="2"  y1="20" x2="38" y2="20" strokeWidth="2.2"/>
            <line x1="5.7" y1="5.7"  x2="34.3" y2="34.3" strokeWidth="2.2"/>
            <line x1="34.3" y1="5.7" x2="5.7"  y2="34.3" strokeWidth="2.2"/>
            <line x1="20" y1="9"  x2="15" y2="14" strokeWidth="1.5"/>
            <line x1="20" y1="9"  x2="25" y2="14" strokeWidth="1.5"/>
            <line x1="20" y1="31" x2="15" y2="26" strokeWidth="1.5"/>
            <line x1="20" y1="31" x2="25" y2="26" strokeWidth="1.5"/>
            <line x1="9"  y1="20" x2="14" y2="15" strokeWidth="1.5"/>
            <line x1="9"  y1="20" x2="14" y2="25" strokeWidth="1.5"/>
            <line x1="31" y1="20" x2="26" y2="15" strokeWidth="1.5"/>
            <line x1="31" y1="20" x2="26" y2="25" strokeWidth="1.5"/>
            <circle cx="20" cy="20" r="3" strokeWidth="1.8"/>
          </g>
        </svg>
      </div>
      <div ref={ringRef} className={styles.cursorRing} aria-hidden />
    </>
  );
}