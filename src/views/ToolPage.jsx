import { useEffect, useState } from 'react'
import { RiArrowLeftLine, RiErrorWarningLine, RiLoader4Line } from 'react-icons/ri'
import { execute } from '../services/engine.js'
import { bySlug } from '../data/tools.js'
import { Icon } from '../lib/icons.jsx'
import { displayName, displayBlurb, categoryLabel, RUN_LABEL, LISTED } from '../lib/format.js'
import ResultView, { resultItems } from '../components/ResultView.jsx'
import CustomSelect from '../components/CustomSelect.jsx'
import ToolRows from '../components/ToolRows.jsx'

const REACTION_CHOICES = ['😂', '🌚', '👌', '💔', '🤗', '🔥', '❤️', '👏', '😍', '😮']

function splitGraphemes(value) {
  if (typeof Intl.Segmenter === 'function') {
    return [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(value)].map((part) => part.segment)
  }
  return Array.from(value)
}

function fitTextarea(element) {
  element.style.height = 'auto'
  element.style.height = `${element.scrollHeight + 2}px`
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
  if (values) return values
  if (tool.slug === 'tempmail') return { domain: 'primary:gmail' }
  if (tool.slug === 'channelreact-alt') return { mode: 'Custom', targetBots: '20' }
  if (tool.slug === 'moviebox') return { type: '1' }
  return {}
}

export default function ToolPage({ tool, initialValues, onBack, onOpenTool }) {
  const [values, setValues] = useState(() => initialValuesFor(tool, initialValues))
  const [state, setState] = useState('idle')
  const [result, setResult] = useState(null)
  const [doneAt, setDoneAt] = useState('')
  const [error, setError] = useState('')
  const [complete, setComplete] = useState(false)
  const [mailDomainOptions, setMailDomainOptions] = useState([
    { value: 'primary:gmail', label: 'Gmail' },
    { value: 'primary:outlook', label: 'Outlook' },
    { value: 'primary:hotmail', label: 'Hotmail' },
    { value: 'primary:edu', label: 'EDU' },
    { value: 'primary:random', label: 'Random' }
  ])
  const [mailDomainError, setMailDomainError] = useState('')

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
    if (tool.slug !== 'tempmail') return undefined
    let active = true
    execute(bySlug('tempmail/domains'), {}).then((res) => {
      if (!active) return
      const source = Array.isArray(res.data) ? res.data : (res.data?.domains || res.data?.items || [])
      const domains = source.map((item) => {
        const domain = typeof item === 'string' ? item : (item.domain || item.name || item.email || '')
        return domain ? { value: `legacy:${domain}`, label: domain } : null
      }).filter(Boolean)
      setMailDomainOptions((current) => [...current.filter((option) => option.value.startsWith('primary:')), ...domains])
      setMailDomainError('')
    }).catch((err) => {
      if (active) setMailDomainError(err.message || 'Legacy mailbox domains could not be loaded.')
    })
    return () => { active = false }
  }, [tool.slug])

  useEffect(() => {
    if (!complete) return
    const timer = window.setTimeout(() => setComplete(false), 2600)
    return () => window.clearTimeout(timer)
  }, [complete])

  const set = (k, v) => setValues((p) => ({ ...p, [k]: v }))

  const run = async () => {
    const visibleFields = tool.fields.filter((field) => !(tool.slug === 'channelreact-alt' && values.mode === 'Max' && field.k === 'targetBots'))
    const missing = visibleFields.find((f) => f.req && !(values[f.k] instanceof File || (typeof values[f.k] === 'string' && values[f.k].trim())))
    if (missing) return setError(`${missing.label} is required.`)
    if (tool.slug === 'channelreact-alt' && values.mode !== 'Max') {
      const count = Number(values.targetBots)
      if (!Number.isInteger(count) || count < 1 || count > 500) return setError('Reaction count must be a whole number from 1 to 500.')
    }
    if (tool.slug === 'channelreact-alt' && !splitGraphemes(values.emoji || '').length) {
      return setError('Choose at least one reaction emoji.')
    }
    setError('')
    setComplete(false)
    setState('busy')
    setResult(null)
    try {
      let activeTool = tool
      let params = values
      if (tool.slug === 'channelreact') {
        params = { ...values, version: '2' }
      } else if (tool.slug === 'channelreact-alt') {
        if (values.mode === 'Max') {
          activeTool = bySlug('channelreact')
          params = { url: values.url, emoji: values.emoji, version: '2' }
        } else {
          params = {
            link: values.url,
            emojis: splitGraphemes(values.emoji || ''),
            targetBots: Number(values.targetBots)
          }
        }
      } else if (tool.slug === 'tempmail' && String(values.domain || '').startsWith('primary:')) {
        activeTool = { ...tool, endpoint: 'tempmail/create', provider: 'david' }
        params = { type: values.domain.slice('primary:'.length) }
      } else if (tool.slug === 'tempmail' && String(values.domain || '').startsWith('legacy:')) {
        params = { ...values, domain: values.domain.slice('legacy:'.length) }
      } else if (tool.slug === 'tiktokboost' || tool.slug === 'instagramboost') {
        if (values.type === 'followers') {
          activeTool = { ...tool, endpoint: tool.endpoint.replace('/boost', '/boost2') }
        }
      } else if (['football', 'basketball', 'cricket'].includes(tool.slug)) {
        params = { type: tool.slug }
      } else if (tool.slug === 'web2apk') {
        const code = values.version_code
        if (code && (!Number.isInteger(Number(code)) || Number(code) < 1)) {
          setState('idle')
          return setError('Version code must be a positive whole number.')
        }
        params = { ...values, ...(code ? { version_code: Number(code) } : {}) }
      }

      let res = await execute(activeTool, params)
      if (tool.slug === 'moviebox' && !params.id && !resultItems(res.data, ['results', 'movies', 'series', 'items']).length) {
        // A series searched as a movie (or the reverse) finds nothing, so try the other type once.
        const other = String(params.type) === '1' ? '2' : '1'
        try {
          const retry = await execute(activeTool, { ...params, type: other })
          if (resultItems(retry.data, ['results', 'movies', 'series', 'items']).length) {
            res = retry
            params = { ...params, type: other }
            setValues((v) => ({ ...v, type: other }))
          }
        } catch {}
      }
      if (['channelreact', 'channelreact-alt'].includes(tool.slug)) {
        setValues(tool.slug === 'channelreact-alt'
          ? { url: '', emoji: '', mode: values.mode, targetBots: '20' }
          : { url: '', emoji: '' })
        setResult(null)
        setComplete(true)
      } else {
        const data = ['moviebox', 'getmodapk'].includes(tool.slug)
          ? { ...(Array.isArray(res.data) ? { results: res.data } : res.data || {}), query: values.q, type: params.type ?? values.type, page: 1 }
          : res.data
        setResult({ ...res, data })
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
          {tool.fields.filter((field) => !(tool.slug === 'channelreact-alt' && values.mode === 'Max' && field.k === 'targetBots')).map((f) => {
            const id = `f-${f.k}`
            return (
              <div className="field" key={f.k}>
                <label htmlFor={id}>{f.label}{!f.req && <span className="opt"> optional</span>}</label>
                {tool.slug === 'tempmail' && f.k === 'domain' ? (
                  <>
                    <CustomSelect id={id} value={values[f.k] || ''} options={mailDomainOptions} placeholder="Choose a mail provider" onChange={(val) => set(f.k, val)} />
                    {mailDomainError && <span className="field-note">{mailDomainError} You can still use the built-in providers.</span>}
                  </>
                ) : tool.slug === 'moviebox' && f.k === 'type' ? (
                  <CustomSelect id={id} value={values[f.k] || '1'} options={[{ value: '1', label: 'Movie' }, { value: '2', label: 'Series' }]} onChange={(val) => set(f.k, val)} />
                ) : ['channelreact', 'channelreact-alt'].includes(tool.slug) && f.k === 'emoji' ? (
                  <EmojiPicker key={complete ? 'completed' : 'editing'} id={id} value={values[f.k] || ''} onChange={(val) => set(f.k, val)} />
                ) : f.ph?.includes('|') ? (
                  <CustomSelect id={id} value={values[f.k] || ''} options={f.ph.split('|').map((o) => o.trim())} placeholder={`Choose ${f.label.toLowerCase()}`} onChange={(val) => set(f.k, val)} />
                ) : f.k === 'file' ? (
                  <input id={id} type="file" accept={tool.slug === 'removebg' ? 'image/*' : undefined} onChange={(e) => set(f.k, e.target.files?.[0] || null)} />
                ) : f.k === 'dob' ? (
                  <input id={id} type="date" value={values[f.k] || ''} onChange={(e) => set(f.k, e.target.value)} />
                ) : f.k === 'url' ? (
                  <textarea
                    id={id}
                    rows={2}
                    placeholder={f.ph}
                    value={values[f.k] || ''}
                    ref={(element) => element && fitTextarea(element)}
                    onChange={(e) => {
                      fitTextarea(e.currentTarget)
                      set(f.k, e.target.value)
                    }}
                    autoComplete="off"
                    autoCapitalize="off"
                    spellCheck="false"
                  />
                ) : f.k === 'text' || f.k === 'prompt' ? (
                  <textarea id={id} rows={4} placeholder={f.ph} value={values[f.k] || ''} onChange={(e) => set(f.k, e.target.value)} />
                ) : (
                  <input
                    id={id}
                    type={tool.slug === 'channelreact-alt' && f.k === 'targetBots' || f.k === 'version_code' ? 'number' : 'text'}
                    min={tool.slug === 'channelreact-alt' && f.k === 'targetBots' ? 1 : f.k === 'version_code' ? 1 : undefined}
                    max={tool.slug === 'channelreact-alt' && f.k === 'targetBots' ? 500 : undefined}
                    placeholder={f.ph}
                    value={values[f.k] || ''}
                    onChange={(e) => set(f.k, e.target.value)}
                    autoComplete="off"
                    spellCheck="false"
                  />
                )}
              </div>
            )
          })}
          {tool.slug === 'web2apk' && <p className="field-note">APK builds can take up to a minute. Keep this page open while it runs.</p>}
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
