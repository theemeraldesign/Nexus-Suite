import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { RiSparkling2Fill, RiCommandLine, RiMenuLine, RiCloseLine } from 'react-icons/ri'
import SpecularButton from './SpecularButton.jsx'
import './PillNav.css'

const LINKS = [
  { id: 'home', label: 'Home' },
  { id: 'tools', label: 'Tools' },
  { id: 'workflows', label: 'Workflows' },
  { id: 'showcase', label: 'Showcase' }
]

export default function PillNav({ view, onNavigate, onPalette, onLaunch }) {
  const [open, setOpen] = useState(false)
  const go = (id) => {
    setOpen(false)
    onNavigate(id)
  }

  return (
    <header className="nx-nav">
      <div className="nav-inner">
        <button className="nx-mark" onClick={() => go('home')} aria-label="Nexus Suite home">
          <span><RiSparkling2Fill /></span>
        </button>
        <span className="nx-wordmark" onClick={() => go('home')} style={{ cursor: 'pointer' }}>Nexus Suite</span>

        <div className="pill-desktop">
          {LINKS.map((l) => (
            <button key={l.id} className="pill-link" data-on={view === l.id} onClick={() => go(l.id)}>
              {view === l.id && (
                <motion.span
                  layoutId="nav-dot"
                  className="pill-dot"
                  transition={{ type: 'spring', stiffness: 520, damping: 32, bounce: 0.35, stretch: 0.5 }}
                />
              )}
              {l.label}
            </button>
          ))}
        </div>

        <button className="kbd" onClick={onPalette} aria-label="Quick finder">
          <RiCommandLine /> K
        </button>
        <span className="nav-launch"><SpecularButton onClick={onLaunch}>Launch app</SpecularButton></span>

        <button className="burger" onClick={() => setOpen((v) => !v)} aria-label="Menu">
          {open ? <RiCloseLine /> : <RiMenuLine />}
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            className="drawer glass"
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 400, damping: 34 }}
          >
            {LINKS.map((l) => (
              <button key={l.id} data-on={view === l.id} onClick={() => go(l.id)}>{l.label}</button>
            ))}
            <button className="drawer-cta" onClick={() => { setOpen(false); onLaunch() }}>Launch app</button>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
