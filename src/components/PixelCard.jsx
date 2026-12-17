import { useEffect, useRef } from 'react'

export default function PixelCard({ children, cell = 6, tint = '217,255,63', className = '', style }) {
  const canvas = useRef(null)
  const wrap = useRef(null)
  const pointer = useRef({ x: -999, y: -999 })

  useEffect(() => {
    const cv = canvas.current
    const host = wrap.current
    if (!cv || !host) return
    const ctx = cv.getContext('2d')
    let raf

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const rect = host.getBoundingClientRect()
      cv.width = rect.width * dpr
      cv.height = rect.height * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const move = (e) => {
      const rect = host.getBoundingClientRect()
      pointer.current = { x: e.clientX - rect.left, y: e.clientY - rect.top }
    }

    const draw = () => {
      const rect = host.getBoundingClientRect()
      ctx.clearRect(0, 0, rect.width, rect.height)
      for (let x = 0; x < rect.width; x += cell) {
        for (let y = 0; y < rect.height; y += cell) {
          const d = Math.hypot(x - pointer.current.x, y - pointer.current.y)
          const near = Math.max(0, 1 - d / 150)
          const alpha = 0.03 + near * 0.5
          ctx.fillStyle = `rgba(${tint},${alpha})`
          ctx.fillRect(x, y, cell - 1, cell - 1)
        }
      }
      raf = requestAnimationFrame(draw)
    }

    resize()
    draw()
    const ro = new ResizeObserver(resize)
    ro.observe(host)
    host.addEventListener('pointermove', move)
    host.addEventListener('pointerleave', () => (pointer.current = { x: -999, y: -999 }))

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      host.removeEventListener('pointermove', move)
    }
  }, [cell, tint])

  return (
    <div ref={wrap} className={`pixel-wrap ${className}`} style={style}>
      <canvas ref={canvas} aria-hidden="true" />
      <div className="pixel-body">{children}</div>
    </div>
  )
}
