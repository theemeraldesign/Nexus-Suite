import { useCallback, useEffect, useLayoutEffect, useState } from 'react'
import { RiCheckLine, RiErrorWarningLine } from 'react-icons/ri'
import Header from './components/Header.jsx'
import Footer from './components/Footer.jsx'
import CommandPalette from './components/CommandPalette.jsx'
import Home from './views/Home.jsx'
import AllTools from './views/AllTools.jsx'
import ToolPage from './views/ToolPage.jsx'
import { bySlug } from './data/tools.js'
import { onToast } from './lib/bus.js'

function forceScrollTop() {
  window.scrollTo(0, 0)
  document.documentElement.scrollTop = 0
  document.body.scrollTop = 0
}

function parseRoute(pathname) {
  const clean = (pathname || '/').replace(/\/+$/, '') || '/'
  if (clean === '/' || clean === '/home') return { view: 'home', tool: null }
  if (clean === '/tools') return { view: 'tools', tool: null }
  const found = bySlug(clean.slice(1))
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

  useLayoutEffect(() => {
    forceScrollTop()
    const raf = requestAnimationFrame(forceScrollTop)
    return () => cancelAnimationFrame(raf)
  }, [view, activeTool?.slug])

  useEffect(() => {
    if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual'
    return onToast(({ message, tone }) => {
      const id = crypto.randomUUID()
      setToasts((t) => [...t, { id, message, tone }])
      setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2600)
    })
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
    const path = next === 'home' ? '/' : `/${next}`
    if (window.location.pathname !== path) window.history.pushState({}, '', path)
    setView(next === 'tools' ? 'tools' : 'home')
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
      <a className="skip" href="#main">Skip to content</a>
      <Header view={view} onNavigate={navigate} onPalette={() => setPalette(true)} />

      <main id="main" className="shell">
        <div key={view === 'tool' ? `tool-${activeTool?.slug}` : view}>
          {view === 'home' && <Home onOpenTool={openTool} onNavigate={navigate} />}
          {view === 'tools' && <AllTools onOpenTool={openTool} />}
          {view === 'tool' && activeTool && (
            <ToolPage tool={activeTool} initialValues={toolInitialValues} onBack={() => navigate('tools')} onOpenTool={openTool} />
          )}
        </div>
        <Footer onNavigate={navigate} onOpenTool={openTool} />
      </main>

      {palette && <CommandPalette onClose={() => setPalette(false)} onTool={openTool} onNavigate={navigate} />}

      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="toast" data-tone={t.tone}>
            {t.tone === 'bad' ? <RiErrorWarningLine style={{ color: '#ff9b8f' }} /> : <RiCheckLine style={{ color: '#d9ff3f' }} />}
            {t.message}
          </div>
        ))}
      </div>
    </div>
  )
}
