import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  RiCloseLine, RiSparkling2Fill, RiLoader4Line, RiDownloadLine,
  RiFileCopyLine, RiErrorWarningLine, RiExternalLinkLine
} from 'react-icons/ri'
import { execute, collectUrls, download, copy, fileName } from '../services/engine.js'
import { toast } from '../lib/bus.js'
import { Icon } from '../lib/icons.jsx'
import CustomSelect from './CustomSelect.jsx'

export default function ToolRunner({ tool, onClose }) {
  const [values, setValues] = useState({})
  const [state, setState] = useState('idle')
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', esc)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', esc)
      document.body.style.overflow = ''
    }
  }, [onClose])

  const set = (k, v) => setValues((p) => ({ ...p, [k]: v }))

  const run = async () => {
    const missing = tool.fields.find((f) => f.req && !values[f.k]?.trim())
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

  const urls = result ? collectUrls(result.data) : []
  const direct = result?.data?.url
  const text = result?.data?.text || result?.data?.translated || result?.data?.result
  const audio = result?.data?.download_url && (tool.kind === 'audio' || /\.(mp3|wav|m4a)/i.test(result.data.download_url))

  return (
    <div className="veil" onClick={(e) => e.target.classList.contains('veil') && onClose()}>
      <motion.div
        className="sheet"
        initial={{ y: 26, opacity: 0, scale: 0.985 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        transition={{ type: 'spring', stiffness: 340, damping: 30 }}
        role="dialog"
        aria-modal="true"
        aria-label={tool.name}
      >
        <div className="sheet-head">
          <span className="ico"><Icon name={tool.icon} /></span>
          <b>{tool.name}</b>
          <button className="sheet-close" onClick={onClose} aria-label="Close"><RiCloseLine /></button>
        </div>
        <p className="sheet-blurb">{tool.blurb}</p>

        {tool.fields.map((f) => (
          <div className="field" key={f.k}>
            <label htmlFor={`f-${f.k}`}>{f.label}{f.req ? ' *' : ''}</label>
            {f.ph?.includes('|') ? (
              <CustomSelect
                id={`f-${f.k}`}
                value={values[f.k] || ''}
                options={f.ph.split('|').map((o) => o.trim())}
                placeholder={`Choose ${f.label.toLowerCase()}`}
                onChange={(val) => set(f.k, val)}
              />
            ) : f.k === 'dob' ? (
              <input id={`f-${f.k}`} type="date" value={values[f.k] || ''} onChange={(e) => set(f.k, e.target.value)} />
            ) : f.k === 'text' || f.k === 'prompt' ? (
              <textarea id={`f-${f.k}`} rows={3} placeholder={f.ph} value={values[f.k] || ''} onChange={(e) => set(f.k, e.target.value)} />
            ) : (
              <input id={`f-${f.k}`} placeholder={f.ph} value={values[f.k] || ''} onChange={(e) => set(f.k, e.target.value)} onKeyDown={(e) => e.key === 'Enter' && run()} />
            )}
          </div>
        ))}

        <button className="btn btn-primary" style={{ width: '100%' }} onClick={run} disabled={state === 'busy'}>
          {state === 'busy' ? <><RiLoader4Line style={{ animation: 'bezel 1s linear infinite' }} /> Running…</> : <><RiSparkling2Fill /> Run tool</>}
        </button>

        {state === 'busy' && <div className="skeleton" />}

        <AnimatePresence>
          {error && (
            <motion.div className="err" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <RiErrorWarningLine /> {error}
            </motion.div>
          )}
        </AnimatePresence>

        {result && (
          <motion.div className="result" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <div className="result-bar">
              <span className="tag live">result</span>
              <span className="metric">{new Date().toLocaleTimeString()}</span>
            </div>

            {direct && tool.kind === 'image' && <img src={direct} alt="Result" loading="lazy" />}
            {audio && <audio controls src={result.data.download_url} />}
            {text && <p className="result-text">{text}</p>}
            {!text && !direct && <pre>{JSON.stringify(result.data, null, 2).slice(0, 4000)}</pre>}

            <div className="result-actions">
              {direct && (
                <button className="btn btn-ghost" onClick={() => download(direct, fileName(direct, `${tool.slug}.jpg`))}>
                  <RiDownloadLine /> Download
                </button>
              )}
              {urls.filter((u) => u !== direct).map((u) => (
                <button key={u} className="btn btn-quiet" onClick={() => download(u, fileName(u))}>
                  <RiDownloadLine /> {fileName(u).slice(0, 20)}
                </button>
              ))}
              {result.data?.download_url && !audio && (
                <button className="btn btn-ghost" onClick={() => download(result.data.download_url, fileName(result.data.download_url, `${tool.slug}.mp4`))}>
                  <RiDownloadLine /> Save file
                </button>
              )}
              <button className="btn btn-quiet" onClick={async () => { const ok = await copy(result.data); toast(ok ? 'Copied to clipboard' : 'Copy blocked', ok ? 'ok' : 'bad') }}>
                <RiFileCopyLine /> Copy data
              </button>
              {direct && (
                <a className="btn btn-quiet" href={direct} target="_blank" rel="noreferrer">
                  <RiExternalLinkLine /> Open
                </a>
              )}
            </div>
          </motion.div>
        )}

      </motion.div>
    </div>
  )
}
