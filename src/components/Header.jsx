import { RiSearchLine } from 'react-icons/ri'
import Mark from './Mark.jsx'

export default function Header({ view, onNavigate, onPalette }) {
  return (
    <header className="hdr">
      <div className="shell hdr-in">
        <button className="brand" onClick={() => onNavigate('home')} aria-label="Nexus Suite, home">
          <span className="mark"><Mark /></span>
          Nexus Suite
        </button>
        <span className="grow" />
        <button className="btn btn-ghost btn-sm" onClick={onPalette} aria-label="Search tools">
          <RiSearchLine aria-hidden="true" />
          <span className="hide-sm">Search</span>
          <kbd className="hide-sm">Ctrl K</kbd>
        </button>
        <button className="btn btn-primary btn-sm" onClick={() => onNavigate('tools')} aria-current={view === 'tools' ? 'page' : undefined}>
          All tools
        </button>
      </div>
    </header>
  )
}
