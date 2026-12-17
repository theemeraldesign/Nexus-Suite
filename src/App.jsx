import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import PillNav from './components/PillNav.jsx'
import ToolRunner from './components/ToolRunner.jsx'
import CommandPalette from './components/CommandPalette.jsx'
import FuzzyCritterFooter from './components/FuzzyCritterFooter.jsx'
import Home from './views/Home.jsx'
import AllTools from './views/AllTools.jsx'
import Pricing from './views/Pricing.jsx'
import { onToast } from './lib/bus.js'
import { RiCheckLine, RiErrorWarningLine } from 'react-icons/ri'

export default function App() {
  const [view, setView] = useState('home')
  const [tool, setTool] = useState(null)
  const [palette, setPalette] = useState(false)
  const [toasts, setToasts] = useState([])

  useEffect(() => {
    const off = onToast(({ message, tone }) => {
      const id = crypto.randomUUID()
      setToasts((t) => [...t, { id, message, tone }])
      setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2600)
    })
    return off
  }, [])

  useEffect(() => {
    const key = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPalette((p) => !p)
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])

  const navigate = useCallback((next) => {
    if (next === 'workflows' || next === 'showcase') {
      setView('home')
      requestAnimationFrame(() => document.getElementById(next)?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
      return
    }
    setView(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  return (
    <div className="nx">
      <PillNav view={view} onNavigate={navigate} onPalette={() => setPalette(true)} onLaunch={() => navigate('tools')} />

      <main className="shell">
        <AnimatePresence mode="wait">
          <motion.div
            key={view}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.26, ease: [0.32, 0.72, 0, 1] }}
          >
            {view === 'home' && <Home onOpenTool={setTool} onNavigate={navigate} />}
            {view === 'tools' && <AllTools onOpenTool={setTool} />}
            {view === 'pricing' && <Pricing onNavigate={navigate} />}
          </motion.div>
        </AnimatePresence>

        <FuzzyCritterFooter onNavigate={navigate} />
      </main>

      <AnimatePresence>{tool && <ToolRunner tool={tool} onClose={() => setTool(null)} />}</AnimatePresence>
      <AnimatePresence>
        {palette && <CommandPalette onClose={() => setPalette(false)} onTool={setTool} onNavigate={navigate} />}
      </AnimatePresence>

      <div className="toasts">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              className="toast"
              data-tone={t.tone}
              initial={{ opacity: 0, y: 14, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.97 }}
            >
              {t.tone === 'bad' ? <RiErrorWarningLine style={{ color: '#f87171' }} /> : <RiCheckLine style={{ color: '#D9FF3F' }} />}
              {t.message}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  )
}
