import { RiPlayCircleFill, RiShuffleLine, RiMagicLine, RiSave3Line } from 'react-icons/ri'
import { toast } from '../lib/bus.js'

const ACTIONS = [
  { icon: RiPlayCircleFill, label: 'Run live demo' },
  { icon: RiShuffleLine, label: 'Switch preset' },
  { icon: RiMagicLine, label: 'Auto-optimise' },
  { icon: RiSave3Line, label: 'Save output' }
]

export default function AiActions({ onRun }) {
  return (
    <div className="ai-dock">
      {ACTIONS.map(({ icon: Cmp, label }) => (
        <button
          key={label}
          className="btn btn-quiet"
          onClick={() => { onRun?.(label); toast(label === 'Save output' ? 'Output saved to your session' : `${label} engaged`) }}
        >
          <Cmp /> {label}
        </button>
      ))}
    </div>
  )
}
