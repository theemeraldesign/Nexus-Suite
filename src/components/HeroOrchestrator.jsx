import { useState } from 'react'
import { motion } from 'framer-motion'
import { HiBolt } from 'react-icons/hi2'
import { RiSparkling2Fill, RiArrowRightLine, RiPlayCircleFill, RiCheckLine } from 'react-icons/ri'
import SpecularButton from './SpecularButton.jsx'
import { featured, bySlug } from '../data/tools.js'
import { execute, collectUrls } from '../services/engine.js'

export default function HeroOrchestrator({ onLaunch }) {
  const quick = featured().slice(0, 5)
  const [slug, setSlug] = useState(quick[0].slug)
  const [value, setValue] = useState('https://www.youtube.com/watch?v=dQw4w9WgXcQ')
  const [phase, setPhase] = useState('idle')
  const [preview, setPreview] = useState(null)

  const tool = bySlug(slug)

  const run = async () => {
    if (phase === 'busy') return
    setPhase('busy')
    setPreview(null)
    try {
      const res = await execute(tool, { [tool.fields[0].k]: value })
      const urls = collectUrls(res.data)
      setPreview({ kind: tool.kind, url: res.data?.url || urls[0], title: res.data?.title || tool.name })
      setPhase('done')
    } catch (err) {
      setPreview({ message: err.message })
      setPhase('error')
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
            <button className="btn btn-ghost" onClick={run}>
              <RiPlayCircleFill /> Try live tool
            </button>
          </div>
        </div>

        <motion.div className="glass launch-card" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15, type: 'spring', stiffness: 260, damping: 26 }}>
          <label className="lbl">Quick launch</label>
          <select value={slug} onChange={(e) => { setSlug(e.target.value); setPhase('idle'); setPreview(null) }}>
            {quick.map((t) => <option key={t.slug} value={t.slug}>{t.name}</option>)}
          </select>
          <label className="lbl">Paste a link</label>
          <input value={value} onChange={(e) => setValue(e.target.value)} placeholder={tool.fields[0]?.ph} />
          <button className="btn btn-primary" style={{ width: '100%' }} onClick={run} disabled={phase === 'busy'}>
            {phase === 'busy' ? 'Working…' : <><HiBolt /> Run now</>}
          </button>

          {phase === 'busy' && (
            <div className="progress">
              <motion.i initial={{ width: '8%' }} animate={{ width: '88%' }} transition={{ duration: 4, ease: 'easeOut' }} />
            </div>
          )}

          {phase === 'done' && preview && (
            <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: 'var(--volt)' }}>
              <RiCheckLine /> {preview.title} ready{preview.url && <a href={preview.url} target="_blank" rel="noreferrer">Open</a>}
            </div>
          )}
          {phase === 'error' && <div className="err">{preview?.message || 'That did not work.'}</div>}
        </motion.div>
      </div>

      <div className="hero-media" style={{ marginTop: 26 }}>
        <img src="https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1400&q=80" alt="Creator desk setup" />
        <span className="chip top">no watermark · mp4</span>
        <span className="chip">average run 1.4s</span>
      </div>
    </section>
  )
}
