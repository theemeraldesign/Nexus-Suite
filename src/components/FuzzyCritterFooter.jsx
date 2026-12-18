import { useEffect, useRef, useState } from 'react'
import { RiGithubFill, RiTwitterXFill, RiInstagramFill, RiWhatsappFill } from 'react-icons/ri'
import { bySlug } from '../data/tools.js'

const COLUMNS = [
  {
    title: 'Create',
    links: [
      { label: 'Image studio', slug: 'aiimage' },
      { label: 'Text to speech', slug: 'tts' },
      { label: 'Quote maker', slug: 'maker' },
      { label: 'Voice clone', slug: 'clone' }
    ]
  },
  {
    title: 'Fetch',
    links: [
      { label: 'Video downloader', slug: 'youtube' },
      { label: 'TikTok saver', slug: 'tiktok' },
      { label: 'Transcripts', slug: 'yttranscript' },
      { label: 'Screenshots', slug: 'screenshot' }
    ]
  },
  {
    title: 'Know',
    links: [
      { label: 'Lyrics', slug: 'lyrics' },
      { label: 'Dictionary', slug: 'dictionary' },
      { label: 'Live sports', slug: 'sports' },
      { label: 'Ban check', slug: 'bancheck' }
    ]
  },
  {
    title: 'Build',
    links: [
      { label: 'Scraper', slug: 'silentscraper' },
      { label: 'DNS & WHOIS', slug: 'dns' },
      { label: 'QR generator', slug: 'qr' },
      { label: 'Temp mail', slug: 'tempmail' }
    ]
  }
]

const SOCIALS = [
  { href: 'https://github.com/theemeraldesign', label: 'GitHub', Icon: RiGithubFill },
  { href: 'https://x.com/theemeraldesign', label: 'X', Icon: RiTwitterXFill },
  { href: 'https://www.instagram.com/theemeraldesign', label: 'Instagram', Icon: RiInstagramFill },
  { href: 'https://wa.me/2348112476004', label: 'WhatsApp', Icon: RiWhatsappFill }
]

export default function FuzzyCritterFooter({ onNavigate, onOpenTool }) {
  const [pupil, setPupil] = useState({ x: 0, y: 0 })
  const [blink, setBlink] = useState(false)
  const face = useRef(null)

  useEffect(() => {
    const move = (e) => {
      const el = face.current
      if (!el) return
      const r = el.getBoundingClientRect()
      const dx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / 120))
      const dy = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / 120))
      setPupil({ x: dx * 2.2, y: dy * 2.2 })
    }
    window.addEventListener('pointermove', move, { passive: true })
    const t = setInterval(() => {
      setBlink(true)
      setTimeout(() => setBlink(false), 140)
    }, 4200)
    return () => {
      window.removeEventListener('pointermove', move)
      clearInterval(t)
    }
  }, [])

  const openLink = (slug) => {
    const found = bySlug(slug)
    if (found && onOpenTool) onOpenTool(found)
    else onNavigate('tools')
  }

  return (
    <footer className="nx-footer">
      <div className="critter" ref={face} aria-hidden="true">
        <div className="eyes">
          <span className="eye" style={{ height: blink ? 1.5 : 6, transform: `translate(${pupil.x}px, ${pupil.y}px)` }} />
          <span className="eye" style={{ height: blink ? 1.5 : 6, transform: `translate(${pupil.x}px, ${pupil.y}px)` }} />
        </div>
      </div>

      <div className="foot-grid">
        {COLUMNS.map((col) => (
          <div className="foot-col" key={col.title}>
            <h4>{col.title}</h4>
            {col.links.map((l) => (
              <button key={l.slug} onClick={() => openLink(l.slug)}>{l.label}</button>
            ))}
          </div>
        ))}
      </div>

      <div className="foot-base">
        <span>© {new Date().getFullYear()} Nexus Suite. Every digital tool you need, one fast space.</span>
        <div className="socials">
          {SOCIALS.map(({ href, label, Icon }) => (
            <a
              key={label}
              href={href}
              target="_blank"
              rel="noreferrer"
              aria-label={label}
              style={{
                width: 34,
                height: 34,
                borderRadius: 10,
                border: '1px solid var(--rim)',
                background: 'none',
                color: '#8b8b94',
                display: 'grid',
                placeItems: 'center',
                fontSize: 15,
                textDecoration: 'none'
              }}
            >
              <Icon />
            </a>
          ))}
        </div>
      </div>
    </footer>
  )
}
