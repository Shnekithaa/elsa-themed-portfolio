// ============================================================
// HeroTitle — Full hero content with frost-etching entrance
// Includes: name, role, skills, CTA buttons, social links
// ============================================================

import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import styles from './HeroTitle.module.css'

export function HeroTitle() {
  const wrapRef      = useRef()
  const nameRef      = useRef()
  const roleRef      = useRef()
  const dividerRef   = useRef()
  const badgesRef    = useRef()
  const taglineRef   = useRef()
  const ctaRef       = useRef()
  const socialRef    = useRef()
  const scrollRef    = useRef()
  const cornerTLRef  = useRef()
  const cornerTRRef  = useRef()
  const cornerBLRef  = useRef()
  const cornerBRRef  = useRef()

  useEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ delay: 0.6 })

      // Set all hidden
      gsap.set([
        roleRef.current, dividerRef.current, badgesRef.current,
        taglineRef.current, ctaRef.current, socialRef.current, scrollRef.current,
      ], { opacity: 0, y: 18 })

      gsap.set([cornerTLRef.current, cornerTRRef.current, cornerBLRef.current, cornerBRRef.current], {
        opacity: 0, scale: 0,
      })

      // Letters start hidden
      const letters = nameRef.current.querySelectorAll('.' + styles.letter)
      gsap.set(letters, { clipPath: 'inset(0 100% 0 0)', opacity: 0 })

      // 0. Corner ornaments pop in
      tl.to([cornerTLRef.current, cornerTRRef.current, cornerBLRef.current, cornerBRRef.current], {
        opacity: 1, scale: 1, duration: 0.4, stagger: 0.07, ease: 'back.out(2)',
      }, 0)

      // 1. Name frost-etch letter by letter
      tl.to(letters, {
        clipPath: 'inset(0 0% 0 0)',
        opacity: 1,
        duration: 0.75,
        stagger: 0.055,
        ease: 'power3.inOut',
      }, 0.2)

      // 2. Flash shimmer
      tl.to(letters, {
        filter: 'brightness(2.2) drop-shadow(0 0 10px #80deea)',
        duration: 0.12,
        stagger: 0.025,
        yoyo: true, repeat: 1,
        ease: 'power1.inOut',
      }, '>')

      // 3. Role line
      tl.to(roleRef.current, { opacity: 1, y: 0, duration: 0.6, ease: 'power2.out' }, '-=0.2')

      // 4. Divider sweep
      gsap.set(dividerRef.current, { scaleX: 0, opacity: 0, transformOrigin: 'left center' })
      tl.to(dividerRef.current, { scaleX: 1, opacity: 1, duration: 0.9, ease: 'power2.out' }, '-=0.3')

      // 5. Skill badges cascade
      const badges = badgesRef.current.querySelectorAll('.' + styles.badge)
      gsap.set(badges, { opacity: 0, y: 14, scale: 0.85 })
      tl.to(badges, {
        opacity: 1, y: 0, scale: 1,
        duration: 0.4, stagger: 0.07, ease: 'back.out(1.4)',
      }, '-=0.5')

      // 6. Tagline
      tl.to(taglineRef.current, { opacity: 1, y: 0, duration: 0.6, ease: 'power2.out' }, '-=0.2')

      // 7. CTA buttons
      const btns = ctaRef.current.querySelectorAll('button, a')
      gsap.set(btns, { opacity: 0, y: 12 })
      tl.to(btns, { opacity: 1, y: 0, duration: 0.5, stagger: 0.1, ease: 'power2.out' }, '-=0.1')

      // 8. Social + scroll hint
      tl.to([socialRef.current, scrollRef.current], {
        opacity: 1, y: 0, duration: 0.5, stagger: 0.1, ease: 'power2.out',
      }, '-=0.1')

      // Make wrapper visible at start
      tl.to(wrapRef.current, { opacity: 1, duration: 0.01 }, 0)

    }, wrapRef)

    return () => ctx.revert()
  }, [])

  const name   = 'Elara Voss'
  const skills = ['React', 'Three.js', 'WebGL', 'GSAP', 'R3F', 'Blender', 'GLSL']

  return (
    <div ref={wrapRef} className={styles.wrap} style={{ opacity: 0 }}>

      {/* ── Side accent lines ── */}
      <div className={styles.sideLineLeft}  aria-hidden="true" />
      <div className={styles.sideLineRight} aria-hidden="true" />

      {/* ── Main card ── */}
      <div className={styles.card}>

        {/* Corner ornaments */}
        <span ref={cornerTLRef} className={`${styles.corner} ${styles.cornerTL}`} aria-hidden="true">
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
            <path d="M2 26 L2 2 L26 2" stroke="#80deea" strokeWidth="1.5" strokeLinecap="round"/>
            <circle cx="2" cy="2" r="2" fill="#80deea"/>
          </svg>
        </span>
        <span ref={cornerTRRef} className={`${styles.corner} ${styles.cornerTR}`} aria-hidden="true">
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
            <path d="M26 26 L26 2 L2 2" stroke="#80deea" strokeWidth="1.5" strokeLinecap="round"/>
            <circle cx="26" cy="2" r="2" fill="#80deea"/>
          </svg>
        </span>
        <span ref={cornerBLRef} className={`${styles.corner} ${styles.cornerBL}`} aria-hidden="true">
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
            <path d="M2 2 L2 26 L26 26" stroke="#80deea" strokeWidth="1.5" strokeLinecap="round"/>
            <circle cx="2" cy="26" r="2" fill="#80deea"/>
          </svg>
        </span>
        <span ref={cornerBRRef} className={`${styles.corner} ${styles.cornerBR}`} aria-hidden="true">
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
            <path d="M26 2 L26 26 L2 26" stroke="#80deea" strokeWidth="1.5" strokeLinecap="round"/>
            <circle cx="26" cy="26" r="2" fill="#80deea"/>
          </svg>
        </span>

        {/* ── Eyebrow ── */}
        <p className={styles.eyebrow}>❄ Portfolio · 2025</p>

        {/* ── Name ── */}
        <h1 ref={nameRef} className={styles.name} aria-label={name}>
          {name.split('').map((ch, i) => (
            <span
              key={i}
              className={styles.letter}
              style={{
                display: ch === ' ' ? 'inline-block' : undefined,
                width:   ch === ' ' ? '0.32em'       : undefined,
              }}
            >
              {ch}
            </span>
          ))}
        </h1>

        {/* ── Role ── */}
        <p ref={roleRef} className={styles.role}>
          Creative Developer &nbsp;·&nbsp; 3D / WebGL Specialist &nbsp;·&nbsp; UI Architect
        </p>

        {/* ── Divider ── */}
        <div ref={dividerRef} className={styles.divider}>
          <span className={styles.dividerGem} aria-hidden="true">◆</span>
        </div>

        {/* ── Skill badges ── */}
        <div ref={badgesRef} className={styles.badges}>
          {skills.map(s => (
            <span key={s} className={styles.badge}>{s}</span>
          ))}
        </div>

        {/* ── Tagline ── */}
        <p ref={taglineRef} className={styles.tagline}>
          <em>"I build the impossible — one shader at a time."</em>
        </p>

        {/* ── CTA row ── */}
        <div ref={ctaRef} className={styles.cta}>
          <button className={styles.btnPrimary}>
            <span>View Work</span>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M2 7h10M8 3l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
          <button className={styles.btnSecondary}>
            <span>Get In Touch</span>
          </button>
        </div>

        {/* ── Social links ── */}
        <div ref={socialRef} className={styles.social}>
          {['GitHub', 'Dribbble', 'LinkedIn', 'Twitter'].map(s => (
            <a key={s} href="#" className={styles.socialLink} aria-label={s}>
              {s[0]}
            </a>
          ))}
        </div>

      </div>

      {/* ── Scroll hint ── */}
      <div ref={scrollRef} className={styles.scrollHint} aria-hidden="true">
        <div className={styles.scrollLine} />
        <span>scroll</span>
      </div>

    </div>
  )
}