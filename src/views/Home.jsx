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
  const [review, setReview] = useState(0)
  const step = useFlowCycle(paused)

  return (
    <>
      <HeroOrchestrator onLaunch={(target) => onNavigate(target)} onOpenTool={onOpenTool} />

      
    </>
  )
}
