import { useEffect, useState } from 'react'
import { RiArrowLeftLine, RiErrorWarningLine, RiLoader4Line } from 'react-icons/ri'
import { execute } from '../services/engine.js'
import { Icon } from '../lib/icons.jsx'
import { displayName, displayBlurb, categoryLabel, RUN_LABEL, LISTED } from '../lib/format.js'
import ResultView from '../components/ResultView.jsx'
import CustomSelect from '../components/CustomSelect.jsx'
import ToolRows from '../components/ToolRows.jsx'

const CHANNEL_REACT_DEFAULTS = {
  url: 'https://whatsapp.com/channel/0029VbBy7DlGZNCnNNoB0Q12/1',
  emoji: '🔥'
}
const REACTION_CHOICES = ['😂', '🌚', '👌', '💔', '🤗', '🔥', '❤️', '👏', '😍', '😮']

function splitGraphemes(value) {
  if (typeof Intl.Segmenter === 'function') {
    return [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(value)].map((part) => part.segment)
  }
  return Array.from(value)
}

function EmojiPicker({ id, value, onChange }) {
  const selected = splitGraphemes(value || '')
  const [custom, setCustom] = useState('')
  const [message, setMessage] = useState('')

  const update = (next) => {
    onChange([...new Set(next)].join(''))
    setMessage('')
  }

  const toggle = (emoji) => {
    if (selected.includes(emoji)) update(selected.filter((item) => item !== emoji))
    else if (selected.length >= 15) setMessage('Choose up to 15 unique reactions.')
    else update([...selected, emoji])
  }

  const addCustom = () => {
    const additions = splitGraphemes(custom.trim())
    if (!additions.length) return
    const next = [...new Set([...selected, ...additions])]
    if (next.length > 15) {
      setMessage('Choose up to 15 unique reactions.')
      return
    }
    update(next)
    setCustom('')
  }

  return (
    <div>
      <div className="reaction-choices" aria-label="Choose reactions">
        {REACTION_CHOICES.map((emoji) => (
          <button key={emoji} type="button" className="reaction-choice" aria-pressed={selected.includes(emoji)} onClick={() => toggle(emoji)}>
            {emoji}
          </button>
        ))}
      </div>
      <div className="reaction-custom">
        <input
          id={id}
          aria-label="Custom emoji"
          value={custom}
          onChange={(event) => setCustom(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              addCustom()
            }
          }}
          placeholder="Add a custom emoji"
          autoComplete="off"
        />
        <button type="button" className="btn btn-ghost btn-sm" onClick={addCustom} disabled={!custom.trim()}>Add</button>
      </div>
      <div className="reaction-summary" aria-live="polite">
        <span>{selected.length}/15 unique selected</span>
        {selected.length > 0 && <span>{selected.join(' ')}</span>}
      </div>
      {message && <p className="reaction-error" role="alert">{message}</p>}
    </div>
  )
}

function initialValuesFor(tool, values) {
  return {
    ...(tool.slug === 'channelreact' ? CHANNEL_REACT_DEFAULTS : {}),
    ...(values || {})
  }
}

export default function ToolPage({ tool, initialValues, onBack, onOpenTool }) {
  const [values, setValues] = useState(() => initialValuesFor(tool, initialValues))
  const [state, setState] = useState('idle')
  const [result, setResult] = useState(null)
  const [doneAt, setDoneAt] = useState('')
  const [error, setError] = useState('')
  const [complete, setComplete] = useState(false)

  useEffect(() => {
    setValues(initialValuesFor(tool, initialValues))
    setState('idle')
    setResult(null)
    setError('')
    setComplete(false)
    document.title = `${displayName(tool)} | Nexus Suite`
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
    return () => {
      document.title = 'Nexus Suite'
    }
  }, [tool.slug])

  useEffect(() => {
    if (!complete) return
    const timer = window.setTimeout(() => setComplete(false), 2600)
    return () => window.clearTimeout(timer)
  }, [complete])

  const set = (k, v) => setValues((p) => ({ ...p, [k]: v }))

  const run = async () => {
    const missing = tool.fields.find((f) => f.req && !(values[f.k] instanceof File || (typeof values[f.k] === 'string' && values[f.k].trim())))
    if (missing) return setError(`${missing.label} is required.`)
    setError('')
    setComplete(false)
    setState('busy')
    setResult(null)
    try {
      const params = tool.slug === 'channelreact' ? { ...values, version: '2' } : values
      const res = await execute(tool, params)
      if (tool.slug === 'channelreact') {
        setResult(null)
        setComplete(true)
      } else {
        setResult(res)
      }
      setDoneAt(new Date().toLocaleTimeString())
      setState('done')
    } catch (err) {
      setError(err.message || 'That did not work. Try again.')
      setState('error')
    }
  }

  const related = LISTED.filter((t) => t.category === tool.category && t.slug !== tool.slug).slice(0, 4)
  const busy = state === 'busy'

  return (
    <section className="tool">
      <button className="back" onClick={onBack}>
        <RiArrowLeftLine aria-hidden="true" /> All tools
      </button>

      <div className="tool-head">
        <Icon name={tool.icon} className="tool-ico" aria-hidden="true" />
        <div>
          <h1 className="display sm">{displayName(tool)}</h1>
          <p className="lede">{displayBlurb(tool)}</p>
        </div>
      </div>

      <div className="tool-cols">
        <form className="tool-form" onSubmit={(e) => { e.preventDefault(); run() }}>
          {tool.fields.map((f) => {
            const id = `f-${f.k}`
            return (
              <div className="field" key={f.k}>
                <label htmlFor={id}>{f.label}{!f.req && <span className="opt"> optional</span>}</label>
                {tool.slug === 'channelreact' && f.k === 'emoji' ? (
                  <EmojiPicker id={id} value={values[f.k] || ''} onChange={(val) => set(f.k, val)} />
                ) : f.ph?.includes('|') ? (
                  <CustomSelect id={id} value={values[f.k] || ''} options={f.ph.split('|').map((o) => o.trim())} placeholder={`Choose ${f.label.toLowerCase()}`} onChange={(val) => set(f.k, val)} />
                ) : f.k === 'file' ? (
                  <input id={id} type="file" accept={tool.slug === 'removebg' ? 'image/*' : undefined} onChange={(e) => set(f.k, e.target.files?.[0] || null)} />
                ) : f.k === 'dob' ? (
                  <input id={id} type="date" value={values[f.k] || ''} onChange={(e) => set(f.k, e.target.value)} />
                ) : f.k === 'text' || f.k === 'prompt' ? (
                  <textarea id={id} rows={4} placeholder={f.ph} value={values[f.k] || ''} onChange={(e) => set(f.k, e.target.value)} />
                ) : (
                  <input id={id} placeholder={f.ph} value={values[f.k] || ''} onChange={(e) => set(f.k, e.target.value)} autoComplete="off" spellCheck="false" />
                )}
              </div>
            )
          })}
          <button type="submit" className="btn btn-primary btn-lg" disabled={busy}>
            {busy ? <><RiLoader4Line className="spin" aria-hidden="true" /> Working</> : RUN_LABEL[tool.kind] || 'Run tool'}
          </button>
        </form>

        <div className="tool-res" aria-live="polite">
          {busy && <div className="skeleton" />}
          {complete && <div className="reaction-success" role="status">Reactions added successfully.</div>}
          {error && (
            <div className="err" role="alert">
              <RiErrorWarningLine aria-hidden="true" /> <span>{error}</span>
            </div>
          )}
          {result && (
            <div className="result-card result-area">
              <div className="result-bar">
                <span className="tag live">Ready</span>
                <span className="metric">{doneAt}</span>
              </div>
              <ResultView tool={tool} data={result.data} />
            </div>
          )}
          {!result && !busy && !error && !complete && <div className="result-empty">Your result shows up here.</div>}
        </div>
      </div>

      {related.length > 0 && (
        <div className="section">
          <h2 className="h2">More in {categoryLabel(tool.category)}</h2>
          <ToolRows tools={related} onOpen={(t) => onOpenTool(t)} />
        </div>
      )}
    </section>
  )
}
