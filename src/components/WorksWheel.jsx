import { useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { RiArrowLeftLine, RiArrowRightLine, RiArrowRightUpLine } from 'react-icons/ri'

const CARDS = [
  { title: 'Creator media packs', copy: 'Pull source clips, thumbs and audio in one pass.', img: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=900&q=80' },
  { title: 'Instant AI visuals', copy: 'Thirty styles, any ratio, ready in seconds.', img: 'https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?auto=format&fit=crop&w=900&q=80' },
  { title: 'Study & research kits', copy: 'Transcripts, summaries and sources kept together.', img: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=900&q=80' },
  { title: 'Social asset studio', copy: 'Quote cards, banners and captions, on brand.', img: 'https://images.unsplash.com/photo-1620641788421-7a1c342ea42e?auto=format&fit=crop&w=900&q=80' }
]

export default function WorksWheel({ onOpen }) {
  const [index, setIndex] = useState(0)
  const drag = useRef(null)

  const move = (dir) => setIndex((i) => (i + dir + CARDS.length) % CARDS.length)

  return (
    <>
      <div
        className="wheel"
        onPointerDown={(e) => (drag.current = e.clientX)}
        onPointerUp={(e) => {
          if (drag.current === null) return
          const dx = e.clientX - drag.current
          if (Math.abs(dx) > 45) move(dx < 0 ? 1 : -1)
          drag.current = null
        }}
      >
        {CARDS.map((c, i) => {
          const offset = (i - index + CARDS.length) % CARDS.length
          const rank = offset > CARDS.length / 2 ? offset - CARDS.length : offset
          return (
            <motion.article
              key={c.title}
              className="wheel-card"
              animate={{
                x: rank * 118,
                scale: 1 - Math.min(Math.abs(rank) * 0.1, 0.3),
                rotate: rank * 3.2,
                opacity: Math.abs(rank) > 2 ? 0 : 1,
                zIndex: 10 - Math.abs(rank)
              }}
              transition={{ type: 'spring', stiffness: 260, damping: 30 }}
              style={{ pointerEvents: rank === 0 ? 'auto' : 'none' }}
            >
              <img src={c.img} alt={c.title} draggable="false" />
              <div className="cap">
                <b>{c.title}</b>
                <button onClick={() => onOpen(c.title)}>Open tool <RiArrowRightUpLine /></button>
              </div>
            </motion.article>
          )
        })}
      </div>
      <div className="wheel-ctl">
        <button className="btn btn-quiet" onClick={() => move(-1)} aria-label="Previous"><RiArrowLeftLine /></button>
        <span className="metric" style={{ alignSelf: 'center', fontSize: 11, color: '#6b6b73' }}>
          {String(index + 1).padStart(2, '0')} / {String(CARDS.length).padStart(2, '0')}
        </span>
        <button className="btn btn-quiet" onClick={() => move(1)} aria-label="Next"><RiArrowRightLine /></button>
      </div>
    </>
  )
}
