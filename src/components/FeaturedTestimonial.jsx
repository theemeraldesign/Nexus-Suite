import { motion, AnimatePresence } from 'framer-motion'
import { RiStarFill } from 'react-icons/ri'

const REVIEWS = [
  { quote: 'I stopped keeping nine tabs open. Clips, captions and the QR for my menu all come from one place now.', name: 'Amaka O.', role: 'Food creator, Lagos', img: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80' },
  { quote: 'The transcript tool alone replaced three subscriptions. It just works, and it is fast on a phone.', name: 'Daniel R.', role: 'Podcast editor, London', img: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80' },
  { quote: 'We run a small agency. Team presets mean anyone can produce an on-brand asset without asking me.', name: 'Marcus L.', role: 'Studio lead, New York', img: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=200&q=80' },
  { quote: 'The layout is the point — every tool is one screen. No onboarding, no docs, no guessing.', name: 'Yuki T.', role: 'Product designer, Tokyo', img: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80' }
]

export default function FeaturedTestimonial({ index }) {
  const r = REVIEWS[index] || REVIEWS[0]
  return (
    <div className="glass review">
      <div className="stars">{[0, 1, 2, 3, 4].map((i) => <RiStarFill key={i} />)}</div>
      <AnimatePresence mode="wait">
        <motion.div key={r.name} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.28 }}>
          <p className="quote">“{r.quote}”</p>
          <div className="who">
            <img src={r.img} alt="" />
            <div>
              <b>{r.name}</b>
              <span>{r.role}</span>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
