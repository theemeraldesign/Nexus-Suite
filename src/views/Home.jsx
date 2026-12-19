import { useMemo, useState } from 'react'
import { RiArrowRightLine, RiCheckLine, RiLinkM } from 'react-icons/ri'
import { CATEGORIES, featured } from '../data/tools.js'
import { detect, prefillFor } from '../lib/detect.js'
import { displayName, categoryLabel, LISTED } from '../lib/format.js'
import ToolRows from '../components/ToolRows.jsx'
import Pills from '../components/Pills.jsx'

const EXAMPLES = [
  ['TikTok link', 'https://www.tiktok.com/@user/video/7213456789'],
  ['YouTube link', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'],
  ['Spotify link', 'https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC'],
  ['Phone number', '+2348012345678']
]

const FACTS = [
  ['One page per tool', 'Every tool has its own page and its own link, with no setup wizard.'],
  ['No watermarks', 'Downloads come without watermarks.'],
  ['No account', 'Open a tool and use it. There is nothing to install.'],
  ['Search from anywhere', 'Press Ctrl K, or Command K on a Mac, to jump to any tool.']
]

export default function Home({ onOpenTool, onNavigate }) {
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('featured')
  const found = useMemo(() => detect(q), [q])
  const text = q.trim().toLowerCase()
  const pasted = found.type === 'known' || found.type === 'number' || found.type === 'link'

  const list = useMemo(() => {
    if (pasted) return found.tools
    if (text) {
      return LISTED.filter((t) => `${t.name} ${t.blurb} ${categoryLabel(t.category)}`.toLowerCase().includes(text))
    }
    return cat === 'featured' ? featured() : LISTED.filter((t) => t.category === cat)
  }, [found, pasted, text, cat])

  const open = (t) => onOpenTool(t, pasted ? prefillFor(t, q) : null)
  const submit = (e) => {
    e.preventDefault()
    if (q.trim() && list[0]) open(list[0])
  }

  let hint = ''
  if (found.type === 'known' || found.type === 'number') hint = `Looks like ${found.label}.`
  else if (found.type === 'link') hint = 'We do not know that site yet. These tools take any link.'
  else if (found.type === 'text') hint = list.length ? `${list.length} ${list.length === 1 ? 'tool matches' : 'tools match'} “${q.trim()}”.` : `Nothing matches “${q.trim()}”. Try “pdf”, “qr” or “sports”.`

  return (
    <>
      <section className="hero">
        <h1 className="display"><span>Paste a link.</span> <span>We pick the tool.</span></h1>
        <p className="lede">Video links, QR text, phone numbers, plain text. No account, no watermarks.</p>

        <form className="hero-form" onSubmit={submit} role="search">
          <label className="paste" htmlFor="paste">
            <RiLinkM className="paste-ico" aria-hidden="true" />
            <input
              id="paste"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Paste a link, number or word"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck="false"
              enterKeyHint="go"
            />
            <button type="submit" className="go" aria-label="Open the best match" disabled={!q.trim() || !list.length}>
              <RiArrowRightLine />
            </button>
          </label>
          <div className="hint" role="status" aria-live="polite">
            {found.type === 'empty' ? (
              <>
                <span>Try one:</span>
                {EXAMPLES.map(([label, value]) => (
                  <button type="button" key={label} className="eg" onClick={() => setQ(value)}>{label}</button>
                ))}
              </>
            ) : (
              <span>{hint}</span>
            )}
            {(found.type === 'known' || found.type === 'number') &&
              found.tools.map((t) => (
                <button type="button" key={t.slug} className="ready-chip" onClick={() => open(t)}>
                  <RiCheckLine aria-hidden="true" /> {displayName(t)}
                </button>
              ))}
          </div>
        </form>
      </section>

      <section className="section">
        <div className="sec-head">
          <h2 className="h2">{pasted ? 'Best fit' : text ? 'Matches' : cat === 'featured' ? 'Featured tools' : categoryLabel(cat)}</h2>
          <button className="btn btn-quiet btn-sm" onClick={() => onNavigate('tools')}>
            All {LISTED.length} tools <RiArrowRightLine aria-hidden="true" />
          </button>
        </div>
        {!q.trim() && <Pills items={CATEGORIES} value={cat} onChange={setCat} />}
        <ToolRows tools={list} onOpen={open} empty="No tools here yet." />
      </section>

      <section className="section split">
        <h2 className="h2">Made for thumbs, safe down to 360 pixels.</h2>
        <dl className="facts">
          {FACTS.map(([t, d]) => (
            <div key={t}>
              <dt>{t}</dt>
              <dd>{d}</dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  )
}
