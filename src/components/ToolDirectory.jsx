import { useMemo } from 'react'
import { motion } from 'framer-motion'
import { RiArrowRightUpLine, RiSearchLine, RiCloseLine } from 'react-icons/ri'
import { TOOLS } from '../data/tools.js'
import { Icon } from '../lib/icons.jsx'

export default function ToolDirectory({ category, query, onQuery, onOpen, limit }) {
  const list = useMemo(() => {
    const q = query.trim().toLowerCase()
    let out = TOOLS
    if (q) out = out.filter((t) => (t.name + t.blurb + t.category).toLowerCase().includes(q))
    else if (category === 'featured') out = out.filter((t) => t.featured)
    else out = out.filter((t) => t.category === category)
    return limit ? out.slice(0, limit) : out
  }, [category, query, limit])

  return (
    <>
      {onQuery && (
        <div className="field" style={{ position: 'relative', maxWidth: 420 }}>
          <RiSearchLine style={{ position: 'absolute', left: 14, top: 15, color: '#6b6b73' }} />
          <input
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            placeholder={`Search ${TOOLS.length} tools…`}
            style={{ paddingLeft: 40 }}
            aria-label="Search tools"
          />
          {query && (
            <button className="sheet-close" style={{ position: 'absolute', right: 8, top: 8 }} onClick={() => onQuery('')} aria-label="Clear">
              <RiCloseLine />
            </button>
          )}
        </div>
      )}

      <div className="tool-grid">
        {list.map((t, i) => (
          <motion.button
            key={t.slug}
            className="tool-card"
            onClick={() => onOpen(t)}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: Math.min(i * 0.018, 0.25) }}
          >
            <span className="ico"><Icon name={t.icon} /></span>
            <b>{t.name}</b>
            <span>{t.blurb}</span>
            <span className="go">Open tool <RiArrowRightUpLine /></span>
          </motion.button>
        ))}
        {list.length === 0 && (
          <p style={{ gridColumn: '1 / -1', fontSize: 13, padding: '18px 0' }}>
            Nothing matches “{query}”. Try a shorter word.
          </p>
        )}
      </div>
    </>
  )
}
