import { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { RiCheckLine, RiCloseLine, RiSparkling2Fill } from 'react-icons/ri'
import PixelCard from '../components/PixelCard.jsx'
import SpecularButton from '../components/SpecularButton.jsx'
import { toast } from '../lib/bus.js'

const PLANS = [
  { id: 'free', name: 'Free', monthly: 0, yearly: 0, hot: false, perks: ['All 112 tools', '10 runs a day', 'Preview + live results', 'No card needed'] },
  { id: 'pro', name: 'Creator Pro', monthly: 9, yearly: 7, hot: true, perks: ['Unlimited runs', 'Priority engines', 'Batch queue', 'Output history', 'No watermark badges'] },
  { id: 'team', name: 'Team', monthly: 29, yearly: 23, hot: false, perks: ['Ten seats', 'Shared presets', 'Usage analytics', 'Admin controls', 'Priority support'] }
]

export default function Pricing({ onNavigate }) {
  const [cycle, setCycle] = useState('monthly')
  const [runs, setRuns] = useState(120)
  const [selected, setSelected] = useState(null)

  const recommended = useMemo(() => (runs > 400 ? 'team' : runs > 60 ? 'pro' : 'free'), [runs])

  return (
    <section className="section">
      <span className="kicker">Pricing</span>
      <h2 className="disp">Start free. Scale when it pays.</h2>
      <p className="lede" style={{ marginBottom: 20 }}>No metered surprises. Pick a lane and switch whenever.</p>

      <div className="seg" role="group" aria-label="Billing cycle">
        <button data-on={cycle === 'monthly'} onClick={() => setCycle('monthly')}>Monthly</button>
        <button data-on={cycle === 'yearly'} onClick={() => setCycle('yearly')}>Annual · save 20%</button>
      </div>

      <div className="range-row">
        <label htmlFor="runs" className="metric" style={{ display: 'block', marginBottom: 8 }}>
          RUNS PER MONTH — <span style={{ color: '#D9FF3F' }}>{runs}</span>
        </label>
        <input id="runs" type="range" min={10} max={1000} step={10} value={runs} onChange={(e) => setRuns(Number(e.target.value))} />
        <p style={{ fontSize: 12, marginTop: 8 }}>
          At {runs} runs we suggest the <strong style={{ color: '#D9FF3F' }}>{PLANS.find((p) => p.id === recommended).name}</strong> plan.
        </p>
      </div>

      <div className="tiers">
        {PLANS.map((p) => (
          <PixelCard key={p.id} className="tier" style={{ padding: 0 }}>
            <div style={{ padding: 22 }} data-hot={p.hot || p.id === recommended}>
              <span className="tier-name">{p.name}</span>
              <div className="price">
                ${cycle === 'monthly' ? p.monthly : p.yearly}
                <small> /mo {cycle === 'yearly' ? 'billed yearly' : ''}</small>
              </div>
              <ul>{p.perks.map((perk) => <li key={perk}><RiCheckLine /> {perk}</li>)}</ul>
              <button
                className={p.hot ? 'btn btn-primary' : 'btn btn-ghost'}
                style={{ width: '100%' }}
                onClick={() => setSelected(p)}
              >
                {p.monthly === 0 ? 'Start free' : `Choose ${p.name}`}
              </button>
            </div>
          </PixelCard>
        ))}
      </div>

      <AnimatePresence>
        {selected && (
          <div className="veil" onClick={(e) => e.target.classList.contains('veil') && setSelected(null)}>
            <motion.div className="sheet" initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 340, damping: 30 }}>
              <div className="sheet-head">
                <span className="ico"><RiSparkling2Fill /></span>
                <b>{selected.name} · ${cycle === 'monthly' ? selected.monthly : selected.yearly}/mo</b>
                <button className="sheet-close" onClick={() => setSelected(null)}><RiCloseLine /></button>
              </div>
              <p className="sheet-blurb">Billed {cycle === 'yearly' ? 'annually' : 'monthly'}. Cancel any time, keep your outputs.</p>
              <ul style={{ listStyle: 'none', display: 'grid', gap: 10, fontSize: 13 }}>
                {selected.perks.map((p) => <li key={p} style={{ display: 'flex', gap: 8 }}><RiCheckLine style={{ color: '#D9FF3F' }} /> {p}</li>)}
              </ul>
              <button className="btn btn-primary" style={{ width: '100%', marginTop: 18 }} onClick={() => { setSelected(null); toast(`${selected.name} activated`); onNavigate('tools') }}>
                Confirm and start
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  )
}
