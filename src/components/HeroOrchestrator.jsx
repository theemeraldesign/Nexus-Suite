import SpecularButton from './SpecularButton.jsx'
import { RiSparkling2Fill } from 'react-icons/ri'

export default function HeroOrchestrator({ onLaunch }) {
  return (
    <section className="hero" style={{ paddingTop: 48, paddingBottom: 16 }}>
      <div style={{ maxWidth: 720 }}>
        <h1 className="disp" style={{ marginTop: 0 }}>
          Every digital tool you need.<br />
          <span className="volt">One fast space.</span>
        </h1>
        <p className="lede">
          Downloaders, AI creation, converters, live sports and search in one fast studio.
        </p>
        <div className="hero-cta">
          <SpecularButton onClick={() => onLaunch('tools')}>
            <RiSparkling2Fill /> Explore tools
          </SpecularButton>
        </div>
      </div>
    </section>
  )
}
