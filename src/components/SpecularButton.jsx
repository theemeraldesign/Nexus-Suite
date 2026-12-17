import { useRef, useState, useEffect } from 'react'
import './SpecularButton.css'

export default function SpecularButton({
  children,
  onClick,
  proximity = 250,
  intensity = 1,
  idleIntensity = 0.35,
  radius = 18,
  thickness = 1.2,
  tint = '#D9FF3F',
  className = ''
}) {
  const ref = useRef(null)
  const [pos, setPos] = useState({ x: -999, y: -999, lit: false })

  useEffect(() => {
    const track = (e) => {
      const el = ref.current
      if (!el) return
      const r = el.getBoundingClientRect()
      const x = e.clientX - r.left
      const y = e.clientY - r.top
      const cx = Math.max(0, Math.min(r.width, x))
      const cy = Math.max(0, Math.min(r.height, y))
      const dist = Math.hypot(x - cx, y - cy)
      setPos({ x: cx, y: cy, lit: dist < proximity })
    }
    window.addEventListener('pointermove', track, { passive: true })
    return () => window.removeEventListener('pointermove', track)
  }, [proximity])

  return (
    <button
      ref={ref}
      onClick={onClick}
      className={`spec ${className}`}
      style={{
        '--tint': tint,
        '--radius': `${radius}px`,
        '--thick': `${thickness}px`,
        '--mx': `${pos.x}px`,
        '--my': `${pos.y}px`,
        '--strength': pos.lit ? intensity : idleIntensity
      }}
    >
      <span className="spec-rim" aria-hidden="true" />
      <span className="spec-sheen" aria-hidden="true" />
      <span className="spec-label">{children}</span>
    </button>
  )
}
