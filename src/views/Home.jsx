import { useState } from 'react'
import HeroOrchestrator from '../components/HeroOrchestrator.jsx'
import LiquidGlassTabBar from '../components/LiquidGlassTabBar.jsx'
import ToolDirectory from '../components/ToolDirectory.jsx'
import InteractiveWorkflowBlueprint, { useFlowCycle } from '../components/InteractiveWorkflowBlueprint.jsx'
import AiActions from '../components/AiActions.jsx'
import WorksWheel from '../components/WorksWheel.jsx'
import DualMarquee from '../components/DualMarquee.jsx'
import PixelCard from '../components/PixelCard.jsx'
import SpecularButton from '../components/SpecularButton.jsx'
import { RiFlashlightFill, RiSmartphoneFill, RiApps2Fill, RiArrowRightLine } from 'react-icons/ri'

const PILLARS = [
  { icon: RiFlashlightFill, title: 'Fast & lightweight', copy: 'Every tool has its own full page with zero clutter and no setup wizard.' },
  { icon: RiSmartphoneFill, title: 'Built for mobile', copy: 'Swipeable categories, thumb-reach controls, safe down to 360 pixels.' },
  { icon: RiApps2Fill, title: 'All-in-one workspace', copy: 'One hundred and twelve tools, one fast studio, zero context switching.' }
]

export default function Home({ onOpenTool, onNavigate }) {
  const [category, setCategory] = useState('featured')
  const [query, setQuery] = useState('')
  const [paused, setPaused] = useState(false)
  const step = useFlowCycle(paused)

  return (
    <>
      <HeroOrchestrator onLaunch={(target) => onNavigate(target)} onOpenTool={onOpenTool} />

      <section className="section">
        <span className="kicker">Toolkit</span>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'end', justifyContent: 'space-between', gap: 12, marginBottom: 18 }}>
          <h2 className="disp">Pick a tool, get a result</h2>
          <button className="btn btn-quiet" onClick={() => onNavigate('tools')}>
            View all tools <RiArrowRightLine />
          </button>
        </div>
        <LiquidGlassTabBar value={category} onChange={(c) => { setCategory(c); setQuery('') }} />
        <div style={{ marginTop: 16 }}>
          <ToolDirectory category={category} query={query} onQuery={setQuery} onOpen={onOpenTool} limit={12} />
        </div>
      </section>

      <section className="section" id="workflows">
        <span className="kicker">How it works</span>
        <h2 className="disp" style={{ marginBottom: 18 }}>Built for real workflows</h2>
        <InteractiveWorkflowBlueprint step={step} paused={paused} onToggle={() => setPaused((p) => !p)} />
      </section>

      <section className="section">
        <span className="kicker">Why Nexus Suite</span>
        <h2 className="disp" style={{ marginBottom: 18 }}>One workspace, zero bloat</h2>
        <div className="pillar-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14 }}>
          {PILLARS.map((p) => {
            const Ico = p.icon
            return (
              <PixelCard key={p.title}>
                <div style={{ display: 'grid', gap: 10 }}>
                  <span className="ico" style={{ width: 42, height: 42, borderRadius: 12, display: 'grid', placeItems: 'center', background: 'rgba(217,255,63,0.1)', color: '#D9FF3F', fontSize: 20 }}>
                    <Ico />
                  </span>
                  <h3 style={{ fontSize: 17, fontWeight: 700, color: '#fafafa' }}>{p.title}</h3>
                  <p style={{ fontSize: 13.5, color: '#a1a1aa', lineHeight: 1.6 }}>{p.copy}</p>
                </div>
              </PixelCard>
            )
          })}
        </div>
      </section>

      <section className="section">
        <AiActions onOpenTool={onOpenTool} />
      </section>

      <section className="section" id="showcase">
        <span className="kicker">Showcase</span>
        <h2 className="disp" style={{ marginBottom: 18 }}>What you can do here</h2>
        <WorksWheel onOpenTool={onOpenTool} />
      </section>

      <section className="section">
        <DualMarquee />
      </section>

      <section className="section" style={{ textAlign: 'center', paddingTop: 24, paddingBottom: 48 }}>
        <h2 className="disp" style={{ marginBottom: 12 }}>Ready to build faster?</h2>
        <p style={{ fontSize: 15, color: '#a1a1aa', maxWidth: 520, margin: '0 auto 22px' }}>
          Jump straight into any tool with no account, no clutter, and instant results.
        </p>
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <SpecularButton onClick={() => onNavigate('tools')}>
            Explore all tools <RiArrowRightLine />
          </SpecularButton>
        </div>
      </section>
    </>
  )
}
