import { useMemo, useState } from 'react'
import { RiSearchLine } from 'react-icons/ri'
import { CATEGORIES } from '../data/tools.js'
import { categoryLabel, LISTED } from '../lib/format.js'
import ToolRows from '../components/ToolRows.jsx'
import Pills from '../components/Pills.jsx'

const ITEMS = [{ id: 'all', label: 'All' }, ...CATEGORIES.filter((c) => c.id !== 'featured')]

export default function AllTools({ onOpenTool }) {
  const [cat, setCat] = useState('all')
  const [q, setQ] = useState('')
  const text = q.trim().toLowerCase()

  const list = useMemo(
    () =>
      LISTED.filter((t) => (cat === 'all' || t.category === cat) && (!text || `${t.name} ${t.blurb} ${categoryLabel(t.category)}`.toLowerCase().includes(text))),
    [cat, text]
  )

  return (
    <section className="page">
      <h1 className="display sm">All tools</h1>
      <p className="lede">{LISTED.length} tools, each with its own page and link.</p>

      <label className="search" htmlFor="tool-search">
        <RiSearchLine aria-hidden="true" />
        <input id="tool-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${LISTED.length} tools`} autoComplete="off" spellCheck="false" />
      </label>

      <Pills items={ITEMS} value={cat} onChange={setCat} />
      <ToolRows tools={list} onOpen={(t) => onOpenTool(t)} showCategory empty={`Nothing matches “${q.trim()}”. Try a shorter word.`} />
    </section>
  )
}
