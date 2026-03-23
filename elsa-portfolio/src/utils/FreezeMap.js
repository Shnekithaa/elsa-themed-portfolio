// ============================================================
// FreezeMap — manages a DataTexture storing freeze intensity
// per-cell on the water grid.
//
// The texture is 128×128 R-channel float (0=water, 1=ice).
// Every frame:
//   • Mouse position → splat a "freeze" stamp
//   • Clicks         → burst radial stamp
//   • Decay          → pixels cool back toward 0 over ~2 s
//   • Burst shards   → stay at 1 then hard-decay
// ============================================================

import * as THREE from 'three'

const TEX_SIZE = 128

export class FreezeMap {
  constructor() {
    this.size   = TEX_SIZE
    this.data   = new Float32Array(TEX_SIZE * TEX_SIZE * 4)
    this.decayBuffer = new Float32Array(TEX_SIZE * TEX_SIZE * 4)

    this.texture = new THREE.DataTexture(
      this.data,
      TEX_SIZE, TEX_SIZE,
      THREE.RGBAFormat,
      THREE.FloatType
    )
    this.texture.needsUpdate = true
  }

  // ── UV → pixel index ──────────────────────────────────────
  _idx(u, v) {
    const px = Math.floor(u * this.size)
    const py = Math.floor(v * this.size)
    const cx = Math.min(Math.max(px, 0), this.size - 1)
    const cy = Math.min(Math.max(py, 0), this.size - 1)
    return (cy * this.size + cx) * 4
  }

  // ── Gaussian stamp centred at (u,v) in UV space ───────────
  stamp(u, v, strength = 1.0, radius = 0.06) {
    const pu = u * this.size
    const pv = v * this.size
    const r  = radius * this.size

    for (let y = 0; y < this.size; y++) {
      for (let x = 0; x < this.size; x++) {
        const dx  = x - pu
        const dy  = y - pv
        const d2  = dx * dx + dy * dy
        const w   = Math.exp(-d2 / (2 * r * r)) * strength
        if (w < 0.001) continue
        const idx = (y * this.size + x) * 4
        this.data[idx] = Math.min(1.0, this.data[idx] + w)
      }
    }
    this.texture.needsUpdate = true
  }

  // ── Radial burst from click ────────────────────────────────
  burst(u, v, radius = 0.22) {
    const pu  = u * this.size
    const pv  = v * this.size
    const r   = radius * this.size
    const r2  = r * r

    for (let y = 0; y < this.size; y++) {
      for (let x = 0; x < this.size; x++) {
        const dx  = x - pu
        const dy  = y - pv
        const d2  = dx * dx + dy * dy
        if (d2 > r2) continue
        const d   = Math.sqrt(d2)
        // Ring wave — stronger at edge
        const ring = Math.sin((d / r) * Math.PI)
        const idx  = (y * this.size + x) * 4
        this.data[idx]   = Math.min(1.0, this.data[idx] + ring * 0.9)
        this.data[idx+1] = 1.0  // G channel flags "burst" for sharp shards
      }
    }
    this.texture.needsUpdate = true
  }

  // ── Per-frame decay — call from useFrame ──────────────────
  decay(deltaTime) {
    const warmRate  = deltaTime * 0.45  // water regions cool at this rate
    const burstRate = deltaTime * 0.30  // burst ice melts slightly slower

    let dirty = false
    for (let i = 0; i < this.data.length; i += 4) {
      if (this.data[i] > 0.001) {
        const rate = this.data[i+1] > 0.5 ? burstRate : warmRate
        this.data[i]   = Math.max(0, this.data[i]   - rate)
        this.data[i+1] = Math.max(0, this.data[i+1] - rate)
        dirty = true
      }
    }
    if (dirty) this.texture.needsUpdate = true
  }
}