import { useEffect, useRef, useState } from 'react'

const PEOPLE = [
  { city: 'Lagos', x: 0.24, y: 0.56, img: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80' },
  { city: 'London', x: 0.47, y: 0.3, img: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80' },
  { city: 'New York', x: 0.29, y: 0.38, img: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=200&q=80' },
  { city: 'Tokyo', x: 0.72, y: 0.44, img: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80' }
]

export default function TestimonialGlobe({ active, onSelect }) {
  const canvas = useRef(null)
  const spin = useRef(0)

  useEffect(() => {
    const cv = canvas.current
    if (!cv) return
    const ctx = cv.getContext('2d')
    let raf

    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const size = cv.clientWidth
      if (cv.width !== size * dpr) {
        cv.width = size * dpr
        cv.height = size * dpr
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      }
      const c = size / 2
      const r = size * 0.38
      ctx.clearRect(0, 0, size, size)

      spin.current += 0.0026
      const count = 420
      for (let i = 0; i < count; i++) {
        const phi = Math.acos(1 - (2 * (i + 0.5)) / count)
        const theta = Math.PI * (1 + Math.sqrt(5)) * i + spin.current
        const x = Math.sin(phi) * Math.cos(theta)
        const y = Math.cos(phi)
        const z = Math.sin(phi) * Math.sin(theta)
        if (z < -0.25) continue
        const px = c + x * r
        const py = c + y * r
        const depth = (z + 1) / 2
        ctx.beginPath()
        ctx.arc(px, py, 0.9 + depth * 1.1, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(56,189,248,${0.1 + depth * 0.5})`
        ctx.fill()
      }
      raf = requestAnimationFrame(draw)
    }
    draw()
    return () => cancelAnimationFrame(raf)
  }, [])

  return (
    <div className="globe-box">
      <canvas ref={canvas} aria-hidden="true" />
      {PEOPLE.map((p, i) => (
        <button
          key={p.city}
          className="avatar-pin"
          data-on={active === i}
          style={{ left: `calc(${p.x * 100}% - 20px)`, top: `calc(${p.y * 100}% - 20px)` }}
          onClick={() => onSelect(i)}
          aria-label={`Review from ${p.city}`}
        >
          <img src={p.img} alt="" />
        </button>
      ))}
    </div>
  )
}
