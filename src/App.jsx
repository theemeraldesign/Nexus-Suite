import { useCallback, useEffect, useLayoutEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import PillNav from './components/PillNav.jsx'
import CommandPalette from './components/CommandPalette.jsx'
import FuzzyCritterFooter from './components/FuzzyCritterFooter.jsx'
import Home from './views/Home.jsx'
import AllTools from './views/AllTools.jsx'
import ToolPage from './views/ToolPage.jsx'
import { bySlug } from './data/tools.js'
import { onToast } from './lib/bus.js'
import { RiCheckLine, RiErrorWarningLine } from 'react-icons/ri'

function forceScrollTop() {
  window.scrollTo(0, 0)
  document.documentElement.scrollTop = 0
  document.body.scrollTop = 0
}

function parseRoute(pathname) {
  const clean = (pathname || '/').replace(/\/+$/, '') || '/'
  if (clean === '/' || clean === '/home') return { view: 'home', tool: null }
  if (clean === '/tools') return { view: 'tools', tool: null }
  const slug = clean.slice(1)
  const found = bySlug(slug)
  if (found) return { view: 'tool', tool: found }
  return { view: 'home', tool: null }
}

export default function App() {
  const initial = parseRoute(window.location.pathname)
  const [view, setView] = useState(initial.view)
  const [activeTool, setActiveTool] = useState(initial.tool)
  const [toolInitialValues, setToolInitialValues] = useState(null)
  const [palette, setPalette] = useState(false)
  const [toasts, setToasts] = useState([])

  // Reset scroll position immediately on every view or tool change
  useLayoutEffect(() => {
    forceScrollTop()
    const raf = requestAnimationFrame(forceScrollTop)
    return () => cancelAnimationFrame(raf)
  }, [view, activeTool?.slug])

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual'
    }
    const off = onToast(({ message, tone }) => {
      const id = crypto.randomUUID()
      setToasts((t) => [...t, { id, message, tone }])
      setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2600)
    })
    return off
  }, [])

  useEffect(() => {
    const onPop = () => {
      const route = parseRoute(window.location.pathname)
      setView(route.view)
      setActiveTool(route.tool)
      setToolInitialValues(null)
      forceScrollTop()
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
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
      if (window.location.pathname !== '/') window.history.pushState({}, '', '/')
      setView('home')
      setActiveTool(null)
      requestAnimationFrame(() => document.getElementById(next)?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
      return
    }
    const path = next === 'home' ? '/' : `/${next}`
    if (window.location.pathname !== path) window.history.pushState({}, '', path)
    setView(next)
    setActiveTool(null)
    setToolInitialValues(null)
    forceScrollTop()
  }, [])

  const openTool = useCallback((t, prefill) => {
    if (!t) return
    const path = `/${t.slug}`
    if (window.location.pathname !== path) window.history.pushState({}, '', path)
    setActiveTool(t)
    setToolInitialValues(prefill || null)
    setView('tool')
    forceScrollTop()
  }, [])

  return (
    <div className="nx">
      <PillNav view={view} onNavigate={navigate} onPalette={() => setPalette(true)} onLaunch={() => navigate('tools')} />

      <main className="shell">
        <div key={view === 'tool' ? `tool-${activeTool?.slug}` : view}>
          {view === 'home' && <Home onOpenTool={openTool} onNavigate={navigate} />}
          {view === 'tools' && <AllTools onOpenTool={openTool} />}
          {view === 'tool' && activeTool && (
            <ToolPage
              tool={activeTool}
              initialValues={toolInitialValues}
              onBack={() => navigate('tools')}
              onOpenTool={openTool}
            />
          )}
        </div>

        <FuzzyCritterFooter onNavigate={navigate} onOpenTool={openTool} />
      </main>

      <AnimatePresence>
        {palette && <CommandPalette onClose={() => setPalette(false)} onTool={openTool} onNavigate={navigate} />}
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
