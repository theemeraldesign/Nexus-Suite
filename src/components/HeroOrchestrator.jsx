import { useState } from 'react'
import { motion } from 'framer-motion'
import { HiBolt } from 'react-icons/hi2'
import { RiSparkling2Fill, RiPlayCircleFill } from 'react-icons/ri'
import SpecularButton from './SpecularButton.jsx'
import { featured, bySlug } from '../data/tools.js'

export default function HeroOrchestrator({ onLaunch, onOpenTool }) {
  const quick = featured().slice(0, 6)
  const [slug, setSlug] = useState(quick[0].slug)
  const [value, setValue] = useState('https://www.youtube.com/watch?v=dQw4w9WgXcQ')

  const tool = bySlug(slug)

  const launchSelected = () => {
    if (onOpenTool && tool) {
      onOpenTool(tool, value ? { [tool.fields[0]?.k || 'url']: value } : undefined)
    } else {
      onLaunch('tools')
    }
  }

  return (
    <section className="hero">
      <div className="hero-grid">
        <div>
          <span className="live-badge"><HiBolt /> 112 smart tools · instant browser execution</span>
          <h1 className="disp">
            Every digital tool you need.<br />
            <span className="volt">One fast space.</span>
          </h1>
          <p className="lede">
            Downloaders, AI creation, converters, live sports and search — one obsidian studio,
            zero installs, no accounts to juggle.
          </p>
          <div className="hero-cta">
            <SpecularButton onClick={() => onLaunch('tools')}>
              <RiSparkling2Fill /> Explore tools
            </SpecularButton>
            <button className="btn btn-ghost" onClick={launchSelected}>
              <RiPlayCircleFill /> Try live tool
            </button>
          </div>
        </div>

        <motion.div className="glass launch-card" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15, type: 'spring', stiffness: 260, damping: 26 }}>
          <label className="lbl">Quick launch</label>
          <select value={slug} onChange={(e) => setSlug(e.target.value)}>
            {quick.map((t) => <option key={t.slug} value={t.slug}>{t.name}</option>)}
          </select>
          <label className="lbl">{tool.fields[0]?.label || 'Paste a link'}</label>
          <input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={tool.fields[0]?.ph}
            onKeyDown={(e) => e.key === 'Enter' && launchSelected()}
          />
          <button className="btn btn-primary" style={{ width: '100%' }} onClick={launchSelected}>
            <HiBolt /> Open {tool.name}
          </button>
        </motion.div>
      </div>
    </section>
  )
}
