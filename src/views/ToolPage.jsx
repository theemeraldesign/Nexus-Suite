import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  RiArrowLeftLine, RiSparkling2Fill, RiLoader4Line,
  RiErrorWarningLine, RiArrowRightUpLine
} from 'react-icons/ri'
import { execute } from '../services/engine.js'
import { TOOLS } from '../data/tools.js'
import { Icon } from '../lib/icons.jsx'
import ResultView from '../components/ResultView.jsx'
import CustomSelect from '../components/CustomSelect.jsx'

export default function ToolPage({ tool, initialValues, onBack, onOpenTool }) {
  const [values, setValues] = useState(initialValues || {})
  const [state, setState] = useState('idle')
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    setValues(initialValues || {})
    setState('idle')
    setResult(null)
    setError('')
    document.title = `${tool.name}, Nexus Suite`
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
    return () => {
      document.title = 'Nexus Suite'
    }
  }, [tool.slug])

  const set = (k, v) => setValues((p) => ({ ...p, [k]: v }))

  const run = async () => {
    const missing = tool.fields.find((f) => f.req && !(values[f.k] instanceof File || (typeof values[f.k] === 'string' && values[f.k].trim())))
    if (missing) return setError(`${missing.label} is required.`)
    setError('')
    setState('busy')
    setResult(null)
    try {
      const res = await execute(tool, values)
      setResult(res)
      setState('done')
    } catch (err) {
      setError(err.message || 'That did not work. Try again.')
      setState('error')
    }
  }

  const related = TOOLS.filter((t) => t.category === tool.category && t.slug !== tool.slug).slice(0, 4)

  return (
    <section className="section" style={{ paddingTop: 28, paddingBottom: 64 }}>
      <div style={{ marginBottom: 20 }}>
        <button className="btn btn-quiet" onClick={onBack} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <RiArrowLeftLine /> Back to all tools
        </button>
      </div>

      <motion.div
        className="glass"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        style={{ padding: 'clamp(20px, 4vw, 36px)', borderRadius: 24, display: 'grid', gap: 22 }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 16 }}>
          <span className="ico" style={{ width: 52, height: 52, fontSize: 24, display: 'grid', placeItems: 'center', borderRadius: 16, background: 'rgba(217,255,63,0.1)', color: '#D9FF3F' }}>
            <Icon name={tool.icon} />
          </span>
          <div style={{ flex: 1, minWidth: 200 }}>
            <span className="kicker" style={{ marginBottom: 4, display: 'block' }}>{tool.category}</span>
            <h1 className="disp" style={{ fontSize: 'clamp(24px, 4vw, 36px)', lineHeight: 1.15 }}>{tool.name}</h1>
          </div>
          <span className="tag live">/{tool.slug}</span>
        </div>

        <p style={{ fontSize: 15, color: '#b4b4bc', maxWidth: 680, lineHeight: 1.6 }}>{tool.blurb}</p>

        <div style={{ display: 'grid', gap: 16, maxWidth: 760 }}>
          {tool.fields.map((f) => (
            <div className="field" key={f.k} style={{ margin: 0 }}>
              <label htmlFor={`page-f-${f.k}`}>{f.label}{f.req ? ' *' : ''}</label>
              {f.ph?.includes('|') ? (
                <CustomSelect
                  id={`page-f-${f.k}`}
                  value={values[f.k] || ''}
                  options={f.ph.split('|').map((o) => o.trim())}
                  placeholder={`Choose ${f.label.toLowerCase()}`}
                  onChange={(val) => set(f.k, val)}
                />
              ) : f.k === 'file' ? (
                <input
                  id={`page-f-${f.k}`}
                  type="file"
                  accept={tool.slug === 'removebg' ? 'image/*' : undefined}
                  onChange={(e) => set(f.k, e.target.files?.[0] || null)}
                  style={{ padding: '12px', cursor: 'pointer' }}
                />
              ) : f.k === 'dob' ? (
                <input
                  id={`page-f-${f.k}`}
                  type="date"
                  value={values[f.k] || ''}
                  onChange={(e) => set(f.k, e.target.value)}
                />
              ) : f.k === 'text' || f.k === 'prompt' ? (
                <textarea
                  id={`page-f-${f.k}`}
                  rows={4}
                  placeholder={f.ph}
                  value={values[f.k] || ''}
                  onChange={(e) => set(f.k, e.target.value)}
                />
              ) : (
                <input
                  id={`page-f-${f.k}`}
                  placeholder={f.ph}
                  value={values[f.k] || ''}
                  onChange={(e) => set(f.k, e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && run()}
                />
              )}
            </div>
          ))}

          <div>
            <button
              className="btn btn-primary"
              style={{ minWidth: 200, padding: '14px 26px', fontSize: 15 }}
              onClick={run}
              disabled={state === 'busy'}
            >
              {state === 'busy'
                ? <><RiLoader4Line style={{ animation: 'bezel 1s linear infinite' }} /> Processing…</>
                : <><RiSparkling2Fill /> Run {tool.name}</>}
            </button>
          </div>
        </div>

        {state === 'busy' && <div className="skeleton" style={{ minHeight: 140, borderRadius: 16 }} />}

        <AnimatePresence>
          {error && (
            <motion.div className="err" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <RiErrorWarningLine /> {error}
            </motion.div>
          )}
        </AnimatePresence>

        {result && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            style={{ marginTop: 6, paddingTop: 22, borderTop: '1px solid rgba(255,255,255,0.08)' }}
          >
            <div className="result-bar" style={{ marginBottom: 14 }}>
              <span className="tag live">ready</span>
              <span className="metric">{new Date().toLocaleTimeString()}</span>
            </div>
            <ResultView tool={tool} data={result.data} />
          </motion.div>
        )}
      </motion.div>

      {related.length > 0 && (
        <div style={{ marginTop: 40 }}>
          <span className="kicker">More in {tool.category}</span>
          <h2 className="disp" style={{ fontSize: 22, marginBottom: 16 }}>Related tools</h2>
          <div className="tool-grid">
            {related.map((t) => (
              <button key={t.slug} className="tool-card" onClick={() => onOpenTool(t)}>
                <span className="ico"><Icon name={t.icon} /></span>
                <b>{t.name}</b>
                <span>{t.blurb}</span>
                <span className="go">Open tool <RiArrowRightUpLine /></span>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
