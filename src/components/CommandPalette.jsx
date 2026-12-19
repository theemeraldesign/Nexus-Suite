import { useEffect, useMemo, useRef, useState } from 'react'
import { RiSearchLine, RiCornerDownLeftLine } from 'react-icons/ri'
import { LISTED as TOOLS } from '../lib/format.js'
import { Icon } from '../lib/icons.jsx'

const VIEWS = [
  { id: 'home', label: 'Go home', icon: 'RiHome5Fill', kind: 'view' },
  { id: 'tools', label: 'Browse all tools', icon: 'RiGridFill', kind: 'view' }
]

export default function CommandPalette({ onClose, onTool, onNavigate }) {
  const [q, setQ] = useState('')
  const [cursor, setCursor] = useState(0)
  const inputRef = useRef(null)

  useEffect(() => {
    inputRef.current?.focus()
    const esc = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onClose])

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase()
    const views = VIEWS.filter((v) => !needle || v.label.toLowerCase().includes(needle))
    const tools = needle
      ? TOOLS.filter((t) => (t.name + t.blurb).toLowerCase().includes(needle)).slice(0, 40)
      : TOOLS.filter((t) => t.featured)
    return [...views, ...tools.map((t) => ({ ...t, kind: 'tool' }))]
  }, [q])

  useEffect(() => setCursor(0), [q])

  const activate = (row) => {
    if (!row) return
    onClose()
    if (row.kind === 'view') onNavigate(row.id)
    else onTool(row)
  }

  return (
    <div className="veil" onClick={(e) => e.target.classList.contains('veil') && onClose()}>
      <div className="palette" role="dialog" aria-label="Search tools">
        <div style={{ position: 'relative' }}>
          <RiSearchLine className="palette-ico" aria-hidden="true" />
          <input
            ref={inputRef}
            value={q}
            placeholder="Search tools, views, actions…"
           
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setCursor((c) => Math.min(c + 1, rows.length - 1)) }
              if (e.key === 'ArrowUp') { e.preventDefault(); setCursor((c) => Math.max(c - 1, 0)) }
              if (e.key === 'Enter') { e.preventDefault(); activate(rows[cursor]) }
            }}
          />
        </div>
        <div className="palette-list">
          {rows.map((row, i) => (
            <button key={row.kind + (row.id || row.slug)} className="palette-row" data-on={i === cursor} onMouseEnter={() => setCursor(i)} onClick={() => activate(row)}>
              <Icon name={row.icon} />
              {row.label || row.name}
              <small>{row.kind === 'view' ? 'go' : row.category}</small>
              {i === cursor && <RiCornerDownLeftLine style={{ color: 'var(--muted)' }} />}
            </button>
          ))}
          {rows.length === 0 && <p style={{ padding: 14, fontSize: 13 }}>No match. Try “pdf”, “qr” or “sports”.</p>}
        </div>
      </div>
    </div>
  )
}
