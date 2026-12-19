import { RiGithubFill, RiTwitterXFill, RiInstagramFill, RiWhatsappFill } from 'react-icons/ri'
import { bySlug } from '../data/tools.js'

const COLUMNS = [
  { title: 'Create', links: [['Image studio', 'aiimage'], ['Text to speech', 'tts'], ['Quote maker', 'maker'], ['Voice clone', 'clone']] },
  { title: 'Fetch', links: [['Video downloader', 'youtube'], ['TikTok saver', 'tiktok'], ['Transcripts', 'yttranscript'], ['Screenshots', 'screenshot']] },
  { title: 'Know', links: [['Lyrics', 'lyrics'], ['Dictionary', 'dictionary'], ['Live sports', 'sports'], ['Ban check', 'bancheck']] },
  { title: 'Build', links: [['Scraper', 'silentscraper'], ['DNS and WHOIS', 'dns'], ['QR generator', 'qr'], ['Temp mail', 'tempmail']] }
]

const SOCIALS = [
  { href: 'https://github.com/theemeraldesign', label: 'GitHub', Icon: RiGithubFill },
  { href: 'https://x.com/theemeraldesign', label: 'X', Icon: RiTwitterXFill },
  { href: 'https://www.instagram.com/theemeraldesign', label: 'Instagram', Icon: RiInstagramFill },
  { href: 'https://wa.me/2348112476004', label: 'WhatsApp', Icon: RiWhatsappFill }
]

export default function Footer({ onNavigate, onOpenTool }) {
  const open = (slug) => {
    const t = bySlug(slug)
    if (t) onOpenTool(t)
    else onNavigate('tools')
  }
  return (
    <footer className="ftr">
      <div className="ftr-grid">
        {COLUMNS.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <h4>{c.title}</h4>
            {c.links.map(([label, slug]) => (
              <button key={slug} className="flink" onClick={() => open(slug)}>{label}</button>
            ))}
          </nav>
        ))}
      </div>
      <div className="ftr-base">
        <span>&copy; {new Date().getFullYear()} Nexus Suite</span>
        <span className="socials">
          {SOCIALS.map(({ href, label, Icon }) => (
            <a key={label} href={href} target="_blank" rel="noreferrer" aria-label={label}><Icon /></a>
          ))}
        </span>
      </div>
    </footer>
  )
}
