import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { FiUploadCloud, FiCheckCircle } from 'react-icons/fi'
import { RiSparkling2Fill } from 'react-icons/ri'
import { TbWand } from 'react-icons/tb'

const NODES = [
  { icon: FiUploadCloud, title: 'Drop a link or prompt', copy: 'Paste anything — URL, text, image or number.' },
  { icon: RiSparkling2Fill, title: 'Smart processing', copy: 'The right engine is picked for the input.' },
  { icon: TbWand, title: 'Auto-enhance & format', copy: 'Clean output in the container you need.' },
  { icon: FiCheckCircle, title: 'Download or share', copy: 'One tap and it is saved to your device.' }
]

export default function InteractiveWorkflowBlueprint({ active = 0 }) {
  return (
    <div className="flow">
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <defs>
          <linearGradient id="flow-line" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#D9FF3F" stopOpacity="0.55" />
          </linearGradient>
        </defs>
      </svg>

      {NODES.map((n, i) => {
        const Cmp = n.icon
        const lit = active === i
        return (
          <div key={n.title} className="flow-node" data-lit={lit}>
            <span className="num">0{i + 1}</span>
            <Cmp />
            <div>
              <b>{n.title}</b>
              <small>{n.copy}</small>
            </div>
            {lit && (
              <motion.span
                style={{ marginLeft: 'auto', width: 6, height: 6, borderRadius: 99, background: '#D9FF3F' }}
                animate={{ opacity: [1, 0.2, 1], scale: [1, 1.5, 1] }}
                transition={{ duration: 1.1, repeat: Infinity }}
              />
            )}
          </div>
        )
      })}
    </div>
  )
}

export function useFlowCycle(paused) {
  const [step, setStep] = useState(0)
  useEffect(() => {
    if (paused) return
    const t = setInterval(() => setStep((s) => (s + 1) % 4), 1100)
    return () => clearInterval(t)
  }, [paused])
  return step
}
