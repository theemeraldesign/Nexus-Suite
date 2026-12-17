import { useState } from 'react'
import HeroOrchestrator from '../components/HeroOrchestrator.jsx'
import LiquidGlassTabBar from '../components/LiquidGlassTabBar.jsx'
import ToolDirectory from '../components/ToolDirectory.jsx'
import InteractiveWorkflowBlueprint, { useFlowCycle } from '../components/InteractiveWorkflowBlueprint.jsx'
import AiActions from '../components/AiActions.jsx'
import WorksWheel from '../components/WorksWheel.jsx'
import DualMarquee from '../components/DualMarquee.jsx'
import PixelCard from '../components/PixelCard.jsx'
import TestimonialGlobe from '../components/TestimonialGlobe.jsx'
import FeaturedTestimonial from '../components/FeaturedTestimonial.jsx'
import SpecularButton from '../components/SpecularButton.jsx'
import { RiFlashlightFill, RiSmartphoneFill, RiApps2Fill, RiArrowRightLine } from 'react-icons/ri'

const PILLARS = [
  { icon: RiFlashlightFill, title: 'Fast & lightweight', copy: 'Every tool is a single screen with no dead clicks and no setup wizard.' },
  { icon: RiSmartphoneFill, title: 'Built for mobile', copy: 'Swipeable categories, thumb-reach controls, safe down to 360 pixels.' },
  { icon: RiApps2Fill, title: 'All-in-one workspace', copy: 'One hundred and sixteen tools, one memory, zero context switching.' }
]

export default function Home({ onOpenTool, onNavigate }) {
  const [category, setCategory] = useState('featured')
  const [query, setQuery] = useState('')
  const [paused, setPaused] = useState(false)
  const [review, setReview] = useState(0)
  const step = useFlowCycle(paused)

  return (
    <>
      <HeroOrchestrator onLaunch={(target) => (target === 'tools' ? onNavigate('tools') : onNavigate('tools'))} />

      <section className="section" id="tools">
        <div className="sec-head">
          <div>
            <span className="kicker">The directory</span>
            <h2 className="disp">Pick a tool, get a result</h2>
          </div>
          <SpecularButton onClick={() => onNavigate('tools')}>See all 112 <RiArrowRightLine /></SpecularButton>
        </div>
        <LiquidGlassTabBar value={category} onChange={(c) => { setCategory(c); setQuery('') }} />
        <ToolDirectory category={category} query={query} onQuery={setQuery} onOpen={onOpenTool} limit={query ? undefined : 12} />
      </section>

      <DualMarquee />

      <section className="section" id="workflows">
        <span className="kicker">The workflow</span>
        <h2 className="disp">One input powers everything</h2>
        <InteractiveWorkflowBlueprint active={step} />
        <AiActions onRun={() => setPaused((p) => !p)} />
      </section>

      <section className="section" id="showcase">
        <span className="kicker">Showcase</span>
        <h2 className="disp">Built for real work</h2>
        <WorksWheel onOpen={() => onNavigate('tools')} />
      </section>

      <section className="section">
        <span className="kicker">Why it holds up</span>
        <h2 className="disp">Three promises we keep</h2>
        <div className="pillars">
          {PILLARS.map(({ icon: Cmp, title, copy }) => (
            <PixelCard key={title} className="pillar">
              <Cmp className="ico" />
              <h3>{title}</h3>
              <p>{copy}</p>
            </PixelCard>
          ))}
        </div>
      </section>

      <section className="section">
        <span className="kicker">Real people</span>
        <h2 className="disp">Used in four time zones</h2>
        <div className="globe-stage">
          <TestimonialGlobe active={review} onSelect={setReview} />
          <FeaturedTestimonial index={review} />
        </div>
      </section>

      <section className="section" style={{ paddingBottom: 30 }}>
        <PixelCard>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <h2 className="disp" style={{ fontSize: 26 }}>Start with the free tier.</h2>
              <p style={{ fontSize: 13.5, marginTop: 6 }}>Every tool unlocked. Upgrade only when volume does.</p>
            </div>
            <SpecularButton onClick={() => onNavigate('pricing')}>See plans <RiArrowRightLine /></SpecularButton>
          </div>
        </PixelCard>
      </section>
    </>
  )
}
