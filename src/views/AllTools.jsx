import { useState } from 'react'
import LiquidGlassTabBar from '../components/LiquidGlassTabBar.jsx'
import ToolDirectory from '../components/ToolDirectory.jsx'
import { TOOLS } from '../data/tools.js'

export default function AllTools({ onOpenTool }) {
  const [category, setCategory] = useState('featured')
  const [query, setQuery] = useState('')

  return (
    <section className="section">
      <span className="kicker">{TOOLS.length} tools · one workspace</span>
      <h2 className="disp" style={{ marginBottom: 18 }}>All tools</h2>
      <LiquidGlassTabBar value={category} onChange={(c) => { setCategory(c); setQuery('') }} />
      <div style={{ marginTop: 16 }}>
        <ToolDirectory category={category} query={query} onQuery={setQuery} onOpen={onOpenTool} />
      </div>
    </section>
  )
}
