import { useCallback, useEffect, useState, useRef } from 'react'
import {
  RiDownloadLine, RiFileCopyLine, RiExternalLinkLine,
  RiPlayCircleFill, RiVolumeUpLine, RiFileTextLine,
  RiRefreshLine, RiMailOpenLine, RiSmartphoneLine, RiTrophyFill,
  RiBookOpenLine, RiLinkM, RiCoinFill, RiGlobalFill,
  RiInstagramFill, RiTiktokFill, RiYoutubeFill, RiGithubFill,
  RiTwitterXFill, RiTelegramFill, RiTwitchFill, RiSnapchatFill,
  RiPinterestFill, RiFacebookFill, RiWhatsappFill
} from 'react-icons/ri'
import { download, copy, fileName, execute } from '../services/engine.js'
import { bySlug } from '../data/tools.js'
import { toast } from '../lib/bus.js'

const LANG_NAMES = {
  yo: 'Yoruba', ig: 'Igbo', ha: 'Hausa', en: 'English', fr: 'French', es: 'Spanish',
  de: 'German', it: 'Italian', pt: 'Portuguese', ru: 'Russian', zh: 'Chinese',
  'zh-cn': 'Chinese (Simplified)', 'zh-tw': 'Chinese (Traditional)', ja: 'Japanese',
  ko: 'Korean', ar: 'Arabic', hi: 'Hindi', tr: 'Turkish', nl: 'Dutch', sv: 'Swedish',
  pl: 'Polish', id: 'Indonesian', ms: 'Malay', sw: 'Swahili', pcm: 'Nigerian Pidgin',
  am: 'Amharic', zu: 'Zulu', xh: 'Xhosa', af: 'Afrikaans', fa: 'Persian', ur: 'Urdu',
  bn: 'Bengali', ta: 'Tamil', te: 'Telugu', vi: 'Vietnamese', th: 'Thai', el: 'Greek',
  he: 'Hebrew', uk: 'Ukrainian', ro: 'Romanian', cs: 'Czech', hu: 'Hungarian'
}

const fullLang = (code) => {
  if (!code) return ''
  const c = String(code).trim().toLowerCase()
  if (LANG_NAMES[c]) return LANG_NAMES[c]
  try {
    const dn = new Intl.DisplayNames(['en'], { type: 'language' })
    return dn.of(c) || code
  } catch {
    return code
  }
}

const NON_MEDIA_SLUGS = new Set([
  'silentscraper', 'dictionary', 'translate', 'tr2', 'fancytext',
  'shorten', 'dns', 'whois', 'lyrics', 'yttranscript', 'news',
  'headlines', 'encyclopedia', 'wiki', 'ai', 'chatgpt', 'gemini', 'crypto'
])

const decodeHtml = (str) => {
  if (typeof str !== 'string') return str
  return str
    .replace(/&#0*64;/g, '@')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0*39;/g, "'")
}
const cleanUrl = (u) => (typeof u === 'string' ? u.replace(/\\+$/, '').trim() : u)
const isHttpUrl = (u) => typeof u === 'string' && /^(https?:\/\/|blob:|data:)/i.test(cleanUrl(u))
const isLocalUrl = (u) => typeof u === 'string' && /^(blob:|data:)/i.test(u)
const isPageUrl = (u) => {
  if (!isHttpUrl(u) || isLocalUrl(u)) return false
  return /(tiktok\.com\/|youtube\.com\/watch|youtu\.be\/|instagram\.com\/(p|reel|reels)\/|facebook\.com\/(watch|reel)|x\.com\/.*\/status|twitter\.com\/.*\/status|threads\.net\/|pinterest\.com\/pin\/|snapchat\.com\/spotlight)/i.test(u)
    && !/\.(mp4|webm|mov|mp3|wav|m4a|jpg|jpeg|png|webp)(\?|$)/i.test(u)
}
const isVideoUrl = (u) => typeof u === 'string' && (
  /\.(mp4|webm|mov|m3u8)(\?|$)/i.test(u) ||
  /googlevideo\.com\/videoplayback/i.test(u) ||
  /video\.twimg\.com|tiktokcdn|snssdk\.com|fbcdn\.net.*\.mp4|cdninstagram\.com.*\.mp4/i.test(u)
) && !isPageUrl(u)
const isAudioUrl = (u) => typeof u === 'string' && (
  /\.(mp3|wav|m4a|ogg|flac)(\?|$)/i.test(u) ||
  /mime=audio/i.test(u)
) && !isPageUrl(u)
const isImageUrl = (u) => typeof u === 'string' && (
  /^data:image\//i.test(u) ||
  isLocalUrl(u) ||
  /\.(jpg|jpeg|png|webp|gif|svg)(\?|$)/i.test(u) ||
  /pbs\.twimg\.com|images\.unsplash\.com|picsum\.photos|qrserver\.com|pollinations\.ai/i.test(u)
) && !isPageUrl(u)

const proxyUrl = (url, dlName) => {
  if (!url || isLocalUrl(url)) return url || ''
  const b = `/api/proxy?url=${encodeURIComponent(url)}`
  return dlName ? `${b}&download=${encodeURIComponent(dlName)}` : b
}

const SKIP_URL_KEYS = new Set([
  'original_url', 'originalurl', 'source_url', 'sourceurl', 'webpage_url', 'webpageurl',
  'input_url', 'inputurl', 'page_url', 'pageurl', 'permalink', 'canonical', 'share_url'
])

function labelize(key) {
  return String(key)
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/^./, (c) => c.toUpperCase())
}

function collectMedia(data, slug) {
  const videos = []
  const audios = []
  const images = []
  const links = []
  const seenUrl = new Set()
  const seenLabel = new Set()
  const allowVideo = !NON_MEDIA_SLUGS.has(slug)

  const addUnique = (arr, rawUrl, label, dedupeLabel = false) => {
    const url = cleanUrl(rawUrl)
    if (!isHttpUrl(url) || seenUrl.has(url)) return
    const resMatch = url.match(/\/(\d{3,4}x\d{3,4})\//)
    const finalLabel = resMatch ? resMatch[1] : label
    const lKey = String(finalLabel || '').toLowerCase().trim()
    if (dedupeLabel && lKey && seenLabel.has(lKey)) return
    seenUrl.add(url)
    if (lKey) seenLabel.add(lKey)
    arr.push({ url, label: finalLabel })
  }

  const walk = (node, key = '') => {
    if (!node) return
    const kLow = String(key).toLowerCase()
    if (SKIP_URL_KEYS.has(kLow)) return

    if (typeof node === 'string') {
      if (!isHttpUrl(node) || isPageUrl(node)) return
      if (['thumb', 'thumbnail', 'poster', 'cover', 'avatar', 'icon', 'image', 'img', 'photo'].includes(kLow) || isImageUrl(node)) {
        addUnique(images, node, labelize(key || 'Image'))
      } else if (['music', 'audio', 'audio_url', 'audiourl', 'mp3', 'sound'].includes(kLow) || isAudioUrl(node)) {
        addUnique(audios, node, labelize(key || 'Audio'))
      } else if (allowVideo && (['hdplay', 'play', 'nowm', 'nowatermark', 'video', 'video_url', 'videourl', 'mp4'].includes(kLow) || isVideoUrl(node))) {
        addUnique(videos, node, kLow === 'hdplay' ? 'HD No Watermark' : kLow === 'nowm' ? 'No Watermark' : labelize(key || 'Video'), true)
      } else {
        addUnique(links, node, labelize(key || 'Link'))
      }
      return
    }

    if (Array.isArray(node)) {
      node.forEach((item, idx) => {
        if (item && typeof item === 'object') {
          const itemLabel = item.quality || item.resolution || item.format || item.label || item.title || item.type || `${labelize(key || 'Option')} ${idx + 1}`
          const targetUrl = item.url || item.download_url || item.link || item.src
          if (isHttpUrl(targetUrl) && !isPageUrl(targetUrl)) {
            const t = String(item.type || '').toLowerCase()
            if (allowVideo && (t === 'video' || isVideoUrl(targetUrl))) addUnique(videos, targetUrl, itemLabel, true)
            else if (t === 'audio' || isAudioUrl(targetUrl)) addUnique(audios, targetUrl, itemLabel)
            else if (t === 'image' || isImageUrl(targetUrl)) addUnique(images, targetUrl, itemLabel)
            else addUnique(links, targetUrl, itemLabel)
          } else {
            walk(item, itemLabel)
          }
        } else {
          walk(item, key)
        }
      })
      return
    }

    if (typeof node === 'object') {
      const priority = ['hdplay', 'nowm', 'play', 'video_url', 'videoUrl', 'audioUrl', 'mp4', 'image', 'url', 'download_url']
      for (const pk of priority) {
        if (pk in node && typeof node[pk] === 'string' && isHttpUrl(node[pk]) && !isPageUrl(node[pk])) {
          walk(node[pk], pk)
        }
      }
      Object.entries(node).forEach(([k, v]) => {
        if (priority.includes(k) && typeof v === 'string') return
        walk(v, k)
      })
    }
  }

  walk(data)
  return { videos, audios, images, links }
}

function downloadText(content, filename) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  download(url, filename)
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

function inlineMd(str) {
  const parts = String(str).split(/(\*\*[^*]+\*\*|`[^`]+`)/g)
  return parts.map((p, i) => {
    if (p.startsWith('**') && p.endsWith('**')) return <strong key={i} style={{ color: 'var(--ink)', fontWeight: 600 }}>{p.slice(2, -2)}</strong>
    if (p.startsWith('`') && p.endsWith('`')) return <code key={i} className="metric" style={{ padding: '2px 6px', borderRadius: 6, background: 'var(--panel-2)', fontSize: '0.9em', color: 'var(--ink)' }}>{p.slice(1, -1)}</code>
    return p.replace(/\*([^*]+)\*/g, '$1')
  })
}

function formatRichText(text) {
  const lines = String(text || '').trim().split('\n')
  return lines.map((line, i) => {
    const t = line.trim()
    if (!t) return <div key={i} style={{ height: 8 }} />
    if (t.startsWith('### ')) return <h4 key={i} style={{ fontSize: 15.5, fontWeight: 700, color: 'var(--ink)', marginTop: 12, marginBottom: 4 }}>{inlineMd(t.slice(4))}</h4>
    if (t.startsWith('## ')) return <h3 key={i} style={{ fontSize: 17.5, fontWeight: 700, color: 'var(--ink)', marginTop: 14, marginBottom: 6 }}>{inlineMd(t.slice(3))}</h3>
    if (t.startsWith('# ')) return <h2 key={i} style={{ fontSize: 20, fontWeight: 700, color: 'var(--ink)', marginTop: 14, marginBottom: 6 }}>{inlineMd(t.slice(2))}</h2>
    if (/^[-*]\s+/.test(t)) return <div key={i} style={{ display: 'flex', gap: 8, paddingLeft: 6, lineHeight: 1.65, fontSize: 14.5, color: 'var(--text)' }}><span style={{ color: 'var(--ink)' }}>•</span><span>{inlineMd(t.replace(/^[-*]\s+/, ''))}</span></div>
    if (/^\d+\.\s+/.test(t)) return <div key={i} style={{ display: 'flex', gap: 8, paddingLeft: 6, lineHeight: 1.65, fontSize: 14.5, color: 'var(--text)' }}><span style={{ color: 'var(--muted)', fontWeight: 600 }}>{t.match(/^\d+\./)[0]}</span><span>{inlineMd(t.replace(/^\d+\.\s+/, ''))}</span></div>
    return <p key={i} style={{ marginBottom: 6, lineHeight: 1.72, fontSize: 14.5, color: 'var(--text)' }}>{inlineMd(t)}</p>
  })
}

function ShortenView({ data }) {
  const shortUrl = data.short_url || data.shortUrl || data.short || data.url || (data.code ? `${window.location.origin}/s/${data.code}` : '')
  const clicks = data.clicks ?? 0
  return (
    <div style={{ display: 'grid', gap: 14 }}>
      <div style={{ padding: 18, borderRadius: 16, background: 'var(--lime-wash)', border: '1px solid var(--line-strong)', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--ink)', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 5 }}>
            <RiLinkM /> Shortened Link
          </div>
          <a href={shortUrl} target="_blank" rel="noreferrer" className="metric" style={{ fontSize: 16, color: 'var(--ink)', wordBreak: 'break-all', textDecoration: 'underline' }}>
            {shortUrl}
          </a>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-primary" onClick={async () => { await copy(shortUrl); toast('Short link copied!') }}>
            <RiFileCopyLine /> Copy Link
          </button>
          <a className="btn btn-ghost" href={shortUrl} target="_blank" rel="noreferrer">
            <RiExternalLinkLine /> Open
          </a>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 140px), 1fr))', gap: 10 }}>
        {data.code && (
          <div style={{ padding: 12, borderRadius: 12, background: 'var(--panel)', border: '1px solid var(--line)' }}>
            <div style={{ fontSize: 10.5, color: 'var(--muted)', textTransform: 'uppercase' }}>Code</div>
            <div className="metric" style={{ fontSize: 15, color: 'var(--ink)', marginTop: 4 }}>{data.code}</div>
          </div>
        )}
        <div style={{ padding: 12, borderRadius: 12, background: 'var(--panel)', border: '1px solid var(--line)' }}>
          <div style={{ fontSize: 10.5, color: 'var(--muted)', textTransform: 'uppercase' }}>Clicks</div>
          <div className="metric" style={{ fontSize: 15, color: 'var(--ink)', marginTop: 4 }}>{String(clicks)}</div>
        </div>
      </div>
    </div>
  )
}

function CryptoView({ data }) {
  const rows = []
  const walkObj = (obj, prefix = '') => {
    if (!obj || typeof obj !== 'object') return
    Object.entries(obj).forEach(([k, v]) => {
      if (['provider', 'ok', 'status'].includes(k.toLowerCase())) return
      if (typeof v === 'number' || (typeof v === 'string' && /^\$?[\d,.]+%?$/.test(v.trim()))) {
        rows.push({ label: prefix ? `${prefix} ${labelize(k)}` : labelize(k), value: v })
      } else if (v && typeof v === 'object' && !Array.isArray(v)) {
        walkObj(v, prefix ? `${prefix} ${k.toUpperCase()}` : k.toUpperCase())
      }
    })
  }
  walkObj(data)
  if (rows.length === 0) return null
  const fmtCrypto = (val) => {
    const n = Number(val)
    if (!Number.isFinite(n)) return String(val)
    const abs = Math.abs(n)
    if (abs >= 1e12) return `${(n / 1e12).toFixed(2)}T`
    if (abs >= 1e9) return `${(n / 1e9).toFixed(2)}B`
    if (abs >= 1e6) return `${(n / 1e6).toFixed(2)}M`
    return n.toLocaleString(undefined, { maximumFractionDigits: abs < 1 ? 6 : 2 })
  }
  const cleanLabel = (lbl) => lbl.replace(/^PRICES\s+/i, '').replace(/\s+MARKET CAP/i, ' Mkt Cap').replace(/\s+24H CHANGE/i, ' 24h')
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 170px), 1fr))', gap: 12 }}>
      {rows.map((r, i) => (
        <div key={i} style={{ padding: 14, borderRadius: 14, background: 'var(--lime-wash)', border: '1px solid var(--line-strong)', minWidth: 0, overflow: 'hidden' }}>
          <div style={{ fontSize: 10.5, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            <RiCoinFill style={{ color: 'var(--ink)', flex: 'none' }} /> {cleanLabel(r.label)}
          </div>
          <div className="metric" style={{ fontSize: 18, fontWeight: 700, color: 'var(--ink)', marginTop: 6, wordBreak: 'break-word' }}>
            {fmtCrypto(r.value)}
          </div>
        </div>
      ))}
    </div>
  )
}

function DictionaryView({ data }) {
  const entries = Array.isArray(data) ? data : (data.entries || data.results || data.meanings || [data])
  return (
    <div style={{ display: 'grid', gap: 14 }}>
      {entries.map((entry, idx) => {
        const word = entry.word || data.word || ''
        const phonetic = entry.phonetic || entry.phonetics?.find(p => p.text)?.text || ''
        const audio = entry.phonetics?.find(p => p.audio)?.audio || ''
        const meanings = entry.meanings || (entry.definitions ? [entry] : [])
        return (
          <div key={idx} style={{ padding: 18, borderRadius: 16, background: 'var(--panel)', border: '1px solid var(--line)', display: 'grid', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <h3 style={{ fontSize: 22, fontWeight: 700, color: 'var(--ink)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <RiBookOpenLine style={{ color: 'var(--ink)' }} /> {word}
                </h3>
                {phonetic && <div className="metric" style={{ fontSize: 13, color: 'var(--muted)', marginTop: 2 }}>{phonetic}</div>}
              </div>
              {audio && <audio controls src={audio} style={{ height: 36, maxWidth: 240 }} />}
            </div>
            {meanings.map((m, mi) => (
              <div key={mi} style={{ display: 'grid', gap: 6, paddingTop: 8, borderTop: '1px solid var(--line)' }}>
                <span className="tag" style={{ width: 'fit-content', color: 'var(--muted)' }}>{m.partOfSpeech || 'Definition'}</span>
                <ol style={{ paddingLeft: 18, display: 'grid', gap: 6, fontSize: 14, color: 'var(--text)', lineHeight: 1.6 }}>
                  {(m.definitions || []).slice(0, 4).map((d, di) => (
                    <li key={di}>
                      <div>{d.definition || d.meaning || String(d)}</div>
                      {d.example && <div style={{ fontSize: 12.5, color: 'var(--muted)', fontStyle: 'italic', marginTop: 2 }}>"{d.example}"</div>}
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        )
      })}
    </div>
  )
}

function FancyTextView({ data }) {
  const raw = data.styles || data.variants || data.results || data.fonts || data.data || []
  const items = Array.isArray(raw)
    ? raw.map(r => (typeof r === 'string' ? { name: 'Style', text: r } : { name: r.name || r.style || 'Style', text: r.text || r.value || r.result || '' }))
    : Object.entries(raw).filter(([, v]) => typeof v === 'string').map(([k, v]) => ({ name: labelize(k), text: v }))
  if (items.length === 0 && (data.result || data.output)) {
    return (
      <div style={{ padding: 18, borderRadius: 14, background: 'var(--panel)', border: '1px solid var(--line)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <span style={{ fontSize: 17, color: 'var(--ink)' }}>{String(data.result || data.output)}</span>
        <button className="btn btn-primary" onClick={async () => { await copy(String(data.result || data.output)); toast('Copied!') }}><RiFileCopyLine /> Copy</button>
      </div>
    )
  }
  return (
    <div style={{ display: 'grid', gap: 10 }}>
      {items.filter(i => i.text).map((item, i) => (
        <div key={i} style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--panel)', border: '1px solid var(--line)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 10.5, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--muted)', marginBottom: 3 }}>{item.name}</div>
            <div style={{ fontSize: 15.5, color: 'var(--ink)', wordBreak: 'break-word' }}>{item.text}</div>
          </div>
          <button className="btn btn-ghost" style={{ padding: '7px 11px', fontSize: 12, flex: 'none' }} onClick={async () => { await copy(item.text); toast('Copied!') }}>
            <RiFileCopyLine /> Copy
          </button>
        </div>
      ))}
    </div>
  )
}

function SportsView({ items }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 270px), 1fr))', gap: 12 }}>
      {items.map((m, i) => {
        const home = m.home || m.homeTeam || m.team1 || m.teams?.home?.name || ''
        const away = m.away || m.awayTeam || m.team2 || m.teams?.away?.name || ''
        const score = m.score || (m.homeScore !== undefined ? `${m.homeScore} - ${m.awayScore}` : (m.goals ? `${m.goals.home ?? 0} - ${m.goals.away ?? 0}` : 'vs'))
        const league = m.league || m.competition || m.tournament || 'Match'
        const status = m.status || m.time || m.minute || 'LIVE'
        return (
          <div key={i} style={{ padding: 16, borderRadius: 16, background: 'var(--panel)', border: '1px solid var(--line)', display: 'grid', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><RiTrophyFill style={{ color: 'var(--ink)' }} /> {String(league).slice(0, 26)}</span>
              <span className="tag live" style={{ fontSize: 10 }}>{String(status)}</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center', gap: 8, textAlign: 'center' }}>
              <strong style={{ fontSize: 13.5, color: 'var(--ink)', textAlign: 'left' }}>{String(home || m.title || m.match || 'Home')}</strong>
              <span className="metric" style={{ fontSize: 18, fontWeight: 700, color: 'var(--ink)', padding: '4px 10px', borderRadius: 8, background: 'var(--lime)' }}>
                {String(score)}
              </span>
              <strong style={{ fontSize: 13.5, color: 'var(--ink)', textAlign: 'right' }}>{String(away || '')}</strong>
            </div>
          </div>
        )
      })}
    </div>
  )
}

const textOf = (v) => {
  if (v === null || v === undefined) return ''
  if (typeof v === 'string' || typeof v === 'number') return String(v).trim()
  if (typeof v === 'object') {
    const name = v.name || v.display_name || ''
    const addr = v.email || v.address || v.number || v.value || ''
    return [name, addr && name ? `<${addr}>` : addr].filter(Boolean).join(' ')
  }
  return ''
}
const pickText = (obj, keys) => {
  for (const k of keys) {
    const t = textOf(obj?.[k])
    if (t) return t
  }
  return ''
}
const stripTags = (html) => String(html)
  .replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/gi, '')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;/g, ' ')
  .replace(/\s+/g, ' ')
  .trim()

function RawResponse({ data, label = 'Show raw response' }) {
  let text = ''
  try { text = JSON.stringify(data, null, 2) } catch { text = String(data) }
  return (
    <details className="raw">
      <summary>{label}</summary>
      <pre className="metric">{text.slice(0, 6000)}{text.length > 6000 ? '\n…' : ''}</pre>
    </details>
  )
}

// One email or SMS: shows whatever the provider sent, and keeps every field one tap away.
function MessageCard({ raw }) {
  const m = raw && typeof raw === 'object' ? raw : { text: String(raw) }
  const subject = pickText(m, ['subject', 'Subject', 'title', 'mail_subject', 'headline'])
  const from = pickText(m, ['from', 'From', 'sender', 'from_email', 'fromEmail', 'from_address', 'originator', 'address'])
  const when = pickText(m, ['date', 'time', 'received', 'receivedAt', 'received_at', 'created_at', 'createdAt', 'timestamp'])
  const body = pickText(m, ['text', 'body', 'message', 'content', 'intro', 'snippet', 'preview', 'textBody', 'plain']) || (m.html ? stripTags(m.html) : '')
  const rest = Object.entries(m).filter(([, v]) => v !== null && v !== '' && typeof v !== 'object').slice(0, 24)
  return (
    <div className="msg">
      {subject && <div className="msg-sub">{subject}</div>}
      <div className="msg-meta">{[from && `From ${from}`, when].filter(Boolean).join(' · ') || 'Unknown sender'}</div>
      {body && <div className="msg-body">{body.slice(0, 2000)}</div>}
      {rest.length > 0 && (
        <details className="raw">
          <summary>All details</summary>
          <dl className="kv">{rest.map(([k, v]) => <div key={k}><dt>{labelize(k)}</dt><dd className="metric">{String(v).slice(0, 400)}</dd></div>)}</dl>
        </details>
      )}
    </div>
  )
}

const Address = ({ value }) => {
  const [local, domain] = String(value).split('@')
  return domain ? <>{local}<wbr />@{domain}</> : <>{value}</>
}

function TempMailView({ data }) {
  const [inbox, setInbox] = useState(null)
  const [loading, setLoading] = useState(false)
  const [inboxError, setInboxError] = useState('')

  const address = data.address || data.email || data.mail || ''
  const token = data.token || data.sid_token || data.id || ''
  const provider = data.provider || ''

  const lastCheck = useRef(0)
  const checkInbox = useCallback(async (notify = false) => {
    if (!address) return
    if (Date.now() - lastCheck.current < 8000) {
      if (notify) toast('Give it a few seconds before checking again')
      return
    }
    lastCheck.current = Date.now()
    setLoading(true)
    setInboxError('')
    try {
      const baseTool = bySlug('tempmail/inbox')
      const tool = provider === 'david'
        ? { ...baseTool, endpoint: 'tempmail/david-inbox', provider: 'david' }
        : baseTool
      const res = await execute(tool, provider === 'david' ? { email: address } : { address, token })
      setInbox(res.data)
      if (notify) toast('Inbox refreshed')
    } catch (err) {
      setInboxError(err.message || 'Could not fetch inbox.')
      if (notify) toast(err.message || 'Could not fetch inbox', 'bad')
    } finally {
      setLoading(false)
    }
  }, [address, provider, token])

  // No auto-refresh: every check uses one request from a small monthly allowance.
  const messages = inbox === null ? [] : resultItems(inbox, ['messages', 'emails', 'inbox', 'mails', 'data', 'result'])

  return (
    <div style={{ display: 'grid', gap: 14 }}>
      {address && (
        <div style={{ padding: 18, borderRadius: 16, background: 'var(--lime-wash)', border: '1px solid var(--line-strong)', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--ink)', marginBottom: 4 }}>Your Temp Email</div>
            <div className="metric" style={{ fontSize: 14, color: 'var(--ink)', overflowWrap: 'anywhere' }}><Address value={address} /></div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-primary" onClick={async () => { await copy(address); toast('Email copied') }}>
              <RiFileCopyLine /> Copy
            </button>
            <button className="btn btn-ghost" onClick={() => checkInbox(true)} disabled={loading}>
              <RiRefreshLine style={loading ? { animation: 'bezel 1s linear infinite' } : {}} /> {loading ? 'Checking…' : 'Check Inbox'}
            </button>
          </div>
        </div>
      )}
      {inboxError && <p className="field-note" role="status">{inboxError}</p>}
      {inbox === null && !loading && !inboxError && (
        <p style={{ fontSize: 13.5, color: 'var(--muted)' }}>Send an email to this address, then tap Check Inbox. It does not refresh by itself.</p>
      )}
      {inbox !== null && (
        <div style={{ padding: 16, borderRadius: 16, background: 'var(--panel)', border: '1px solid var(--line)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12, fontSize: 13, color: 'var(--muted)' }}>
            <RiMailOpenLine style={{ color: 'var(--ink)' }} /> Inbox ({messages.length})
          </div>
          {inboxError && <p className="field-note" role="status">{inboxError}</p>}
          {messages.length === 0 ? (
            <p style={{ fontSize: 13.5, color: 'var(--muted)' }}>No emails yet. Send a message to this address and tap Check Inbox.</p>
          ) : (
            <div style={{ display: 'grid', gap: 10 }}>
              {messages.map((raw, i) => <MessageCard key={i} raw={raw} />)}
            </div>
          )}
          <RawResponse data={inbox} label="Show raw inbox response" />
        </div>
      )}
    </div>
  )
}


function BooksView({ data }) {
  const list = Array.isArray(data) ? data : (data.books || data.docs || data.results || data.items || [data])
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 270px), 1fr))', gap: 14 }}>
      {list.slice(0, 12).map((b, i) => {
        const title = b.title || b.name || 'Untitled'
        const author = Array.isArray(b.author_name) ? b.author_name.join(', ') : (b.author || b.authors?.join?.(', ') || '')
        const year = b.first_publish_year || b.year || b.published || ''
        const cover = b.cover || b.cover_url || b.thumbnail || b.image || (b.cover_i ? `https://covers.openlibrary.org/b/id/${b.cover_i}-M.jpg` : '')
        const desc = b.description || b.summary || (Array.isArray(b.subject) ? b.subject.slice(0, 4).join(' · ') : '')
        const iaId = Array.isArray(b.ia) ? b.ia[0] : b.ia
        const dlUrl = b.download_url || b.pdf || b.epub || (iaId ? `https://archive.org/download/${iaId}/${iaId}.pdf` : '')
        const safeName = title.replace(/[^a-z0-9]/gi, '_').toLowerCase() + '.pdf'
        return (
          <div key={i} style={{ padding: 14, borderRadius: 16, background: 'var(--panel)', border: '1px solid var(--line)', display: 'flex', gap: 12, alignItems: 'flex-start' }}>
            {cover && (
              <img src={cover} alt={title} loading="lazy" style={{ width: 68, height: 100, objectFit: 'cover', borderRadius: 8, flex: 'none', background: 'var(--panel-2)' }} />
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0, flex: 1 }}>
              <strong style={{ fontSize: 14.5, color: 'var(--ink)', lineHeight: 1.3 }}>{title}</strong>
              {author && <span style={{ fontSize: 12.5, color: 'var(--ink)' }}>{author}</span>}
              {year && <span className="metric" style={{ fontSize: 11.5, color: 'var(--muted)' }}>First published {year}</span>}
              {desc && <p style={{ fontSize: 12, color: 'var(--muted)', lineHeight: 1.45, marginTop: 2 }}>{String(desc).slice(0, 120)}</p>}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
                {dlUrl ? (
                  <button
                    className="btn btn-primary"
                    style={{ padding: '6px 12px', fontSize: 12 }}
                    onClick={() => download(proxyUrl(dlUrl, safeName), safeName)}
                  >
                    <RiDownloadLine /> Download
                  </button>
                ) : (
                  <a
                    className="btn btn-primary"
                    style={{ padding: '6px 12px', fontSize: 12 }}
                    href={`https://archive.org/search?query=${encodeURIComponent(title + ' ' + author)}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <RiDownloadLine /> Find PDF
                  </a>
                )}
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

function WikiView({ data }) {
  const title = data.title || data.name || data.query || 'Summary'
  const summary = data.extract || data.summary || data.description || data.text || data.content || ''
  const thumb = data.thumbnail?.source || data.thumbnail || data.image || ''
  const url = data.content_urls?.desktop?.page || data.url || data.link || ''
  return (
    <div style={{ padding: 20, borderRadius: 16, background: 'var(--panel)', border: '1px solid var(--line)', display: 'grid', gap: 14 }}>
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'flex-start' }}>
        {thumb && <img src={thumb} alt={title} style={{ width: 110, maxHeight: 140, objectFit: 'cover', borderRadius: 12, background: 'var(--panel-2)' }} />}
        <div style={{ flex: 1, minWidth: 200 }}>
          <h3 style={{ fontSize: 22, fontWeight: 700, color: 'var(--ink)', marginBottom: 6 }}>{title}</h3>
          {data.description && data.extract && <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 8 }}>{data.description}</div>}
          <div style={{ fontSize: 14.5, color: 'var(--text)', lineHeight: 1.7 }}>{formatRichText(summary)}</div>
        </div>
      </div>
      {url && (
        <a className="btn btn-ghost" style={{ width: 'fit-content' }} href={url} target="_blank" rel="noreferrer">
          <RiExternalLinkLine /> Read full article
        </a>
      )}
    </div>
  )
}


function TempNumberView({ data }) {
  const nums = resultItems(data, ['numbers', 'items', 'list', 'results', 'data', 'result'], { strings: true })
  const [active, setActive] = useState(null)
  const [inbox, setInbox] = useState(null)
  const [loading, setLoading] = useState(false)
  const [inboxError, setInboxError] = useState('')
  const lastCheck = useRef(0)

  const numberOf = (n) => (typeof n === 'string' || typeof n === 'number' ? String(n) : pickText(n, ['number', 'phone', 'phoneNumber', 'phone_number', 'msisdn', 'num', 'tel', 'value', 'id']))
  const countryOf = (n) => (typeof n === 'object' ? pickText(n, ['country', 'country_name', 'countryName', 'region', 'location', 'flag']) : '')

  const loadMessages = useCallback(async (num, notify = false) => {
    if (!num) return
    if (Date.now() - lastCheck.current < 8000) {
      if (notify) toast('Give it a few seconds before refreshing again')
      return
    }
    lastCheck.current = Date.now()
    setLoading(true)
    setInboxError('')
    try {
      const baseTool = bySlug('tempnumber')
      const tool = { ...baseTool, endpoint: 'tempnumber/messages', provider: 'david' }
      const res = await execute(tool, { number: num })
      setInbox(res.data)
      if (notify) toast('Messages refreshed')
    } catch (err) {
      setInboxError(err.message || 'Could not load SMS inbox.')
      if (notify) toast(err.message || 'Could not load SMS inbox', 'bad')
    } finally {
      setLoading(false)
    }
  }, [])

  // Opening a number is a deliberate tap. Nothing refreshes by itself, to protect the monthly allowance.
  const openNumber = (n) => {
    const num = numberOf(n)
    if (!num) return
    if (num === active) return loadMessages(num, true)
    lastCheck.current = 0
    setActive(num)
    setInbox(null)
    loadMessages(num)
  }

  const messages = inbox === null ? [] : resultItems(inbox, ['messages', 'sms', 'inbox', 'data', 'result', 'results'])

  return (
    <div style={{ display: 'grid', gap: 14 }}>
      {nums.length === 0 && <p style={{ color: 'var(--muted)' }}>No numbers were returned right now. Try again in a few minutes.</p>}
      {active && (
        <div style={{ padding: 16, borderRadius: 16, background: 'var(--lime-wash)', border: '1px solid var(--line-strong)', display: 'grid', gap: 10 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <div>
              <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--ink)' }}>SMS inbox</div>
              <div className="metric" style={{ fontSize: 17, color: 'var(--ink)', overflowWrap: 'anywhere' }}>{active}</div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn-primary" onClick={async () => { await copy(active); toast('Number copied') }}>
                <RiFileCopyLine /> Copy
              </button>
              <button className="btn btn-ghost" onClick={() => loadMessages(active, true)} disabled={loading}>
                <RiRefreshLine style={loading ? { animation: 'bezel 1s linear infinite' } : {}} /> {loading ? 'Checking…' : 'Refresh SMS'}
              </button>
            </div>
          </div>
          {inboxError && <p className="field-note" role="status">{inboxError}</p>}
          {inbox !== null && messages.length === 0 && !inboxError && (
            <p style={{ fontSize: 13, color: 'var(--muted)' }}>No SMS yet for this number. Send a code, then tap Refresh SMS.</p>
          )}
          {messages.length > 0 && (
            <div style={{ display: 'grid', gap: 8 }}>
              {messages.map((raw, i) => <MessageCard key={i} raw={raw} />)}
            </div>
          )}
          {inbox !== null && <RawResponse data={inbox} label="Show raw SMS response" />}
        </div>
      )}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 230px), 1fr))', gap: 10 }}>
        {nums.map((n, i) => {
          const num = numberOf(n)
          const country = countryOf(n)
          if (!num) return null
          return (
            <button key={i} className="tool-card" style={{ minHeight: 'auto', textAlign: 'left', borderColor: active === num ? 'var(--ink)' : undefined }} onClick={() => openNumber(n)}>
              <span className="ico"><RiSmartphoneLine /></span>
              <b className="metric">{num}</b>
              {country && <span>{country}</span>}
              <span className="go"><RiMailOpenLine /> Open SMS inbox</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

function Web2ApkView({ data }) {
  const apkUrl = data.apk_url || data.apkUrl || data.download_url || data.downloadUrl || ''
  const appName = data.app_name || data.appName || 'Android app'
  const file = `${String(appName).trim().replace(/[^a-z0-9_-]+/gi, '-').replace(/^-|-$/g, '') || 'app'}.apk`
  if (!isHttpUrl(apkUrl)) return <p style={{ color: 'var(--muted)' }}>The APK service did not return a download file.</p>
  return (
    <div style={{ display: 'grid', gap: 12, padding: 18, borderRadius: 16, background: 'var(--lime-wash)', border: '1px solid var(--line-strong)' }}>
      <div>
        <h3 style={{ fontSize: 18, color: 'var(--ink)' }}>{appName} is ready</h3>
        {data.package_name && <div className="metric" style={{ marginTop: 4, color: 'var(--muted)', fontSize: 12 }}>{data.package_name}</div>}
        {data.version && <div style={{ color: 'var(--muted)', fontSize: 12 }}>Version {data.version}</div>}
      </div>
      <button className="btn btn-primary" style={{ width: 'fit-content' }} onClick={() => download(proxyUrl(apkUrl, file), file)}>
        <RiDownloadLine /> Download APK
      </button>
    </div>
  )
}

export function resultItems(data, keys = [], { strings = false } = {}) {
  if (Array.isArray(data)) return data
  const wanted = new Set(keys)
  const usable = (arr) => arr.length > 0 && arr.some((x) => (x && typeof x === 'object') || (strings && typeof x === 'string'))
  const queue = [{ v: data, d: 0 }]
  let fallback = null
  while (queue.length) {
    const { v, d } = queue.shift()
    if (!v || typeof v !== 'object' || d > 4) continue
    for (const [k, val] of Object.entries(v)) if (wanted.has(k) && Array.isArray(val)) return val
    for (const val of Object.values(v)) {
      if (Array.isArray(val)) {
        if (!fallback && usable(val)) fallback = val
      } else if (val && typeof val === 'object') queue.push({ v: val, d: d + 1 })
    }
  }
  return fallback || []
}

function GetModApkView({ data }) {
  const [results, setResults] = useState(() => resultItems(data, ['results', 'apps', 'items']))
  const [remotePage, setRemotePage] = useState(Number(data.page) || 1)
  const [localPage, setLocalPage] = useState(0)
  const [selected, setSelected] = useState(null)
  const [resolved, setResolved] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const query = data.query || ''
  const pageSize = 10
  const pageCount = Math.max(1, Math.ceil(results.length / pageSize))
  const pageItems = results.slice(localPage * pageSize, (localPage + 1) * pageSize)

  useEffect(() => {
    setResults(resultItems(data, ['results', 'apps', 'items']))
    setRemotePage(Number(data.page) || 1)
    setLocalPage(0)
    setSelected(null)
    setResolved(null)
    setError('')
  }, [data])

  const nextPage = async () => {
    setError('')
    if (localPage + 1 < pageCount) {
      setLocalPage((page) => page + 1)
      setSelected(null)
      setResolved(null)
      return
    }
    if (results.length < pageSize) return
    setBusy(true)
    try {
      const res = await execute(bySlug('getmodapk'), { q: query, page: remotePage + 1 })
      const next = resultItems(res.data, ['results', 'apps', 'items'])
      if (next.length === 0) {
        setError('There are no more results for this search.')
        return
      }
      setResults(next)
      setRemotePage((page) => page + 1)
      setLocalPage(0)
      setSelected(null)
      setResolved(null)
    } catch (err) {
      setError(err.message || 'Could not load the next page.')
    } finally {
      setBusy(false)
    }
  }

  const chooseApp = async (item) => {
    setSelected(item)
    setResolved(null)
    setError('')
    const appUrl = item.url || item.link || item.page_url || ''
    if (!isHttpUrl(appUrl)) {
      setError('This result did not include a valid app page.')
      return
    }
    setBusy(true)
    try {
      const resolver = { ...bySlug('getmodapk'), endpoint: 'apk/getmod', provider: 'david' }
      const res = await execute(resolver, { url: appUrl })
      setResolved(res.data?.data?.data || res.data?.data || res.data)
    } catch (err) {
      setError(err.message || 'Could not load app details.')
    } finally {
      setBusy(false)
    }
  }

  const apkUrl = resolved && (resolved.apk_url || resolved.apkUrl || resolved.download_url || resolved.downloadUrl || resolved.download_link || resolved.downloadLink || resolved.direct || resolved.link || resolved.url || resolved.result)
  const title = selected?.title || selected?.name || resolved?.title || resolved?.name || 'App download'
  const file = `${String(title).replace(/[^a-z0-9_-]+/gi, '-').replace(/^-|-$/g, '') || 'app'}.apk`

  return (
    <div style={{ display: 'grid', gap: 14 }}>
      <div style={{ color: 'var(--muted)', fontSize: 13 }}>Apps matching <strong style={{ color: 'var(--ink)' }}>{query}</strong></div>
      {pageItems.length === 0 ? <p style={{ color: 'var(--muted)' }}>No matching apps were found.</p> : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 220px), 1fr))', gap: 12 }}>
          {pageItems.map((item, index) => {
            const name = item.title || item.name || `App ${index + 1}`
            const image = item.image || item.icon || item.thumbnail || ''
            return (
              <article key={item.url || `${name}-${index}`} style={{ display: 'flex', gap: 12, padding: 13, borderRadius: 14, background: 'var(--panel)', border: '1px solid var(--line)' }}>
                {isHttpUrl(image) && <img src={proxyUrl(image)} alt="" loading="lazy" style={{ width: 54, height: 54, objectFit: 'cover', borderRadius: 11, flex: 'none' }} />}
                <div style={{ display: 'grid', gap: 4, minWidth: 0, flex: 1 }}>
                  <strong style={{ color: 'var(--ink)', lineHeight: 1.3 }}>{name}</strong>
                  <span style={{ fontSize: 12, color: 'var(--muted)' }}>{[item.version, item.size, item.category].filter(Boolean).join(' · ')}</span>
                  <button className="btn btn-ghost" style={{ height: 38, marginTop: 4 }} onClick={() => chooseApp(item)} disabled={busy}>Select app</button>
                </div>
              </article>
            )
          })}
        </div>
      )}
      {results.length >= pageSize && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
          <button className="btn btn-ghost" disabled={localPage === 0 && remotePage === 1 || busy} onClick={async () => {
            if (localPage > 0) setLocalPage((page) => page - 1)
            else if (remotePage > 1) {
              setBusy(true)
              setError('')
              try {
                const res = await execute(bySlug('getmodapk'), { q: query, page: remotePage - 1 })
                setResults(resultItems(res.data, ['results', 'apps', 'items']))
                setRemotePage((page) => page - 1)
                setLocalPage(0)
                setSelected(null)
                setResolved(null)
              } catch (err) {
                setError(err.message || 'Could not load the previous page.')
              } finally {
                setBusy(false)
              }
            }
          }}>Previous</button>
          <div style={{ display: 'flex', gap: 6 }}>
            {Array.from({ length: pageCount }, (_, index) => (
              <button key={index} type="button" className="pill" aria-pressed={localPage === index} onClick={() => { setLocalPage(index); setSelected(null); setResolved(null) }}>{index + 1}</button>
            ))}
          </div>
          <span className="metric" style={{ color: 'var(--muted)' }}>Batch {remotePage}</span>
          <button className="btn btn-ghost" disabled={busy} onClick={nextPage}>Next</button>
        </div>
      )}
      {selected && (
        <section style={{ display: 'grid', gap: 8, padding: 16, borderRadius: 14, border: '1px solid var(--line)', background: '#fff' }}>
          <h3 style={{ color: 'var(--ink)', fontSize: 18 }}>{title}</h3>
          {selected.label && <span className="tag">{selected.label}</span>}
          {selected.category && <p style={{ color: 'var(--muted)', fontSize: 13 }}>{selected.category}</p>}
          {resolved?.description && <p style={{ color: 'var(--text)', fontSize: 13 }}>{resolved.description}</p>}
          {busy && <p className="field-note">Loading app details…</p>}
          {isHttpUrl(apkUrl) && (
            <button className="btn btn-primary" style={{ width: 'fit-content' }} onClick={() => download(proxyUrl(apkUrl, file), file)}>
              <RiDownloadLine /> Download APK
            </button>
          )}
        </section>
      )}
      {error && <p className="field-note" role="status">{error}</p>}
    </div>
  )
}

function MovieBoxView({ data }) {
  const [selected, setSelected] = useState(null)
  const [details, setDetails] = useState(null)
  const [season, setSeason] = useState('')
  const [episode, setEpisode] = useState('')
  const [media, setMedia] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const items = resultItems(data, ['results', 'movies', 'series', 'items'])
  const seasons = resultItems(details, ['seasons'])
  const selectedSeason = seasons.find((item) => String(item.season || item.number || item.id) === String(season))
  const episodes = resultItems(selectedSeason || details, ['episodes'])
  const titleOf = (item) => item?.title || item?.name || item?.movie_name || item?.series_name || 'Untitled'
  const posterOf = (item) => item?.poster || item?.poster_url || item?.posterUrl || item?.cover || item?.image || item?.thumbnail || ''

  const callMovieBox = async (item, extra = {}) => {
    setBusy(true)
    setError('')
    try {
      const itemType = String(item.type || item.content_type || item.contentType || '').toLowerCase()
      const type = /series|tv|show/.test(itemType) ? '2' : /movie|film/.test(itemType) ? '1' : String(data.type || '1')
      const id = item.id || item.movie_id || item.movieId || item.series_id || item.seriesId
      const res = await execute(bySlug('moviebox'), { ...(id ? { id } : { q: titleOf(item) }), type, ...extra })
      return res.data?.data || res.data
    } catch (err) {
      setError(err.message || 'MovieBox could not load that title.')
      return null
    } finally {
      setBusy(false)
    }
  }

  const selectTitle = async (item) => {
    setSelected(item)
    setDetails(null)
    setMedia(null)
    setSeason('')
    setEpisode('')
    const result = await callMovieBox(item)
    if (result) setDetails(result)
  }

  const loadMedia = async () => {
    if (!selected) return
    const result = await callMovieBox(selected, { ...(season ? { se: season } : {}), ...(episode ? { ep: episode } : {}) })
    if (result) setMedia(result)
  }

  const videoUrls = media ? collectMedia(media, 'moviebox').videos : []
  const streamUrl = videoUrls[0]?.url || media?.download_url || media?.downloadUrl || media?.stream_url || media?.streamUrl || media?.url || ''
  const currentTitle = titleOf(details || selected || {})

  return (
    <div style={{ display: 'grid', gap: 14 }}>
      {items.length > 0 ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 190px), 1fr))', gap: 12 }}>
          {items.slice(0, 40).map((item, index) => (
            <article key={item.id || item.movie_id || `${titleOf(item)}-${index}`} style={{ overflow: 'hidden', borderRadius: 14, background: 'var(--panel)', border: '1px solid var(--line)' }}>
              {isHttpUrl(posterOf(item)) && <img src={proxyUrl(posterOf(item))} alt="" loading="lazy" style={{ width: '100%', height: 220, objectFit: 'cover' }} />}
              <div style={{ display: 'grid', gap: 7, padding: 12 }}>
                <strong style={{ color: 'var(--ink)', lineHeight: 1.3 }}>{titleOf(item)}</strong>
                <span style={{ color: 'var(--muted)', fontSize: 12 }}>{item.year || item.release_year || item.releaseDate || item.type || ''}</span>
                <button className="btn btn-ghost" style={{ height: 40 }} onClick={() => selectTitle(item)} disabled={busy}>Details & episodes</button>
              </div>
            </article>
          ))}
        </div>
      ) : <p style={{ color: 'var(--muted)' }}>No matching titles were found.</p>}

      {selected && (
        <section style={{ display: 'grid', gap: 12, padding: 16, borderRadius: 16, border: '1px solid var(--line)', background: '#fff' }}>
          <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
            {isHttpUrl(posterOf(details || selected)) && <img src={proxyUrl(posterOf(details || selected))} alt="" style={{ width: 84, height: 120, objectFit: 'cover', borderRadius: 10 }} />}
            <div style={{ minWidth: 0 }}>
              <h3 style={{ color: 'var(--ink)', fontSize: 18 }}>{currentTitle}</h3>
              <p style={{ color: 'var(--muted)', fontSize: 12.5 }}>{[details?.year || selected.year, details?.genre || selected.genre, details?.rating || selected.rating, details?.runtime].filter(Boolean).join(' · ')}</p>
              <p style={{ color: 'var(--text)', fontSize: 13, marginTop: 7 }}>{details?.description || details?.overview || selected.description || selected.overview || ''}</p>
            </div>
          </div>
          {seasons.length > 0 && (
            <>
              <div className="field">
                <label htmlFor="moviebox-season">Season</label>
                <select id="moviebox-season" value={season} onChange={(event) => { setSeason(event.target.value); setEpisode(''); setMedia(null) }}>
                  <option value="">Choose a season</option>
                  {seasons.map((item, index) => {
                    const value = item.season || item.number || item.id || index + 1
                    return <option key={value} value={value}>{item.name || `Season ${value}`}</option>
                  })}
                </select>
              </div>
              {episodes.length > 0 && (
                <div className="field">
                  <label htmlFor="moviebox-episode">Episode</label>
                  <select id="moviebox-episode" value={episode} onChange={(event) => { setEpisode(event.target.value); setMedia(null) }}>
                    <option value="">Choose an episode</option>
                    {episodes.map((item, index) => {
                      const value = item.episode || item.number || item.id || index + 1
                      return <option key={value} value={value}>{item.title || `Episode ${value}`}</option>
                    })}
                  </select>
                </div>
              )}
            </>
          )}
          <button className="btn btn-primary" style={{ width: 'fit-content' }} onClick={loadMedia} disabled={busy || (seasons.length > 0 && (!season || !episode))}>
            {busy ? 'Loading…' : seasons.length ? 'Load episode' : 'Get stream / download'}
          </button>
          {isHttpUrl(streamUrl) && (
            <div style={{ display: 'grid', gap: 10 }}>
              {/\.(m3u8|mp4|webm)(\?|$)/i.test(streamUrl) && <video controls playsInline preload="metadata" src={proxyUrl(streamUrl)} style={{ width: '100%', maxHeight: 480, background: '#000' }} />}
              <button className="btn btn-primary" style={{ width: 'fit-content' }} onClick={() => download(proxyUrl(streamUrl, `${currentTitle.replace(/[^a-z0-9_-]+/gi, '-')}.mp4`), `${currentTitle.replace(/[^a-z0-9_-]+/gi, '-')}.mp4`)}>
                <RiDownloadLine /> Download
              </button>
            </div>
          )}
          {details?.cast && <p style={{ color: 'var(--muted)', fontSize: 13 }}>Cast: {Array.isArray(details.cast) ? details.cast.map((person) => person.name || person).join(', ') : details.cast}</p>}
        </section>
      )}
      {error && <p className="field-note" role="alert">{error}</p>}
    </div>
  )
}

function LiveStreamsView({ data }) {
  const [league, setLeague] = useState('All leagues')
  const [page, setPage] = useState(0)
  const [selected, setSelected] = useState(null)
  const source = resultItems(data, ['streams', 'matches', 'games', 'fixtures', 'events', 'results'])
  const streams = source.flatMap((item) => Array.isArray(item.streams)
    ? item.streams.map((stream) => ({ ...stream, league: stream.league || item.league || item.name }))
    : [item])
  const leagueName = (item) => {
    const name = item.league_name || item.leagueName || item.competition_name || item.competitionName || item.tournament_name || item.league?.name || item.competition?.name || (typeof item.league === 'string' ? item.league : '') || (typeof item.competition === 'string' ? item.competition : '')
    return name && !/^\d+$/.test(String(name)) ? name : 'Other'
  }
  const leagues = ['All leagues', ...new Set(streams.map(leagueName))]
  const filtered = league === 'All leagues' ? streams : streams.filter((item) => leagueName(item) === league)
  const pageItems = filtered.slice(page * 10, page * 10 + 10)
  const titleOf = (item) => item.title || item.name || item.match || [item.home || item.home_team || item.homeTeam, item.away || item.away_team || item.awayTeam].filter(Boolean).join(' vs ') || 'Live event'
  const videoOf = (item) => item.stream_url || item.streamUrl || item.hls || item.m3u8 || item.source_url || item.sourceUrl || item.channel_url || (/\.(m3u8|mp4|webm)(\?|$)/i.test(item.url || item.link || '') ? item.url || item.link : '')
  const embedOf = (item) => item.embed_url || item.embedUrl || item.embed || item.iframe_url || ''

  return (
    <div style={{ display: 'grid', gap: 14 }}>
      {leagues.length > 2 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }} aria-label="Filter by league">
          {leagues.map((name) => <button key={name} type="button" className="pill" aria-pressed={league === name} onClick={() => { setLeague(name); setPage(0); setSelected(null) }}>{name}</button>)}
        </div>
      )}
      {pageItems.length === 0 ? <p style={{ color: 'var(--muted)' }}>No streams were returned for this sport or league.</p> : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 250px), 1fr))', gap: 12 }}>
          {pageItems.map((item, index) => (
            <article key={item.id || item.event_id || index} style={{ display: 'grid', gap: 8, padding: 14, borderRadius: 14, background: 'var(--panel)', border: '1px solid var(--line)' }}>
              <span className="tag">{leagueName(item)}</span>
              <strong style={{ color: 'var(--ink)' }}>{titleOf(item)}</strong>
              <span style={{ color: 'var(--muted)', fontSize: 12 }}>{item.status || item.time || item.start_time || 'Live'}</span>
              <button type="button" className="btn btn-primary" style={{ height: 40 }} onClick={() => setSelected(item)}>Watch stream</button>
            </article>
          ))}
        </div>
      )}
      {filtered.length > 10 && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
          <button className="btn btn-ghost" disabled={page === 0} onClick={() => { setPage((value) => value - 1); setSelected(null) }}>Previous</button>
          <span className="metric" style={{ color: 'var(--muted)' }}>Page {page + 1} of {Math.ceil(filtered.length / 10)}</span>
          <button className="btn btn-ghost" disabled={(page + 1) * 10 >= filtered.length} onClick={() => { setPage((value) => value + 1); setSelected(null) }}>Next</button>
        </div>
      )}
      {selected && (
        <div style={{ display: 'grid', gap: 10, padding: 14, borderRadius: 14, background: '#111', color: '#fff' }}>
          <strong>{titleOf(selected)}</strong>
          {isHttpUrl(embedOf(selected))
            ? <iframe title={titleOf(selected)} src={embedOf(selected)} allowFullScreen sandbox="allow-scripts allow-same-origin allow-presentation" style={{ width: '100%', minHeight: 320, border: 0, borderRadius: 10 }} />
            : isHttpUrl(videoOf(selected))
              ? <video controls autoPlay playsInline src={proxyUrl(videoOf(selected))} style={{ width: '100%', maxHeight: 520, background: '#000' }} />
              : isHttpUrl(selected.url || selected.link)
                ? <a className="btn btn-ghost" href={selected.url || selected.link} target="_blank" rel="noreferrer">Open stream</a>
                : <p>No playable stream URL was provided.</p>}
        </div>
      )}
    </div>
  )
}

function GDriveView({ data }) {
  const dl = data.download_url || data.downloadUrl || data.direct || data.url || data.link || ''
  const name = data.filename || data.fileName || data.name || data.title || 'Google Drive File'
  const size = data.size || data.fileSize || ''
  if (!dl) return null
  return (
    <div style={{ padding: 20, borderRadius: 16, background: 'var(--lime-wash)', border: '1px solid var(--line-strong)', display: 'grid', gap: 14 }}>
      <div>
        <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--ink)', marginBottom: 4 }}>Direct Download Ready</div>
        <h3 style={{ fontSize: 18, fontWeight: 700, color: 'var(--ink)', wordBreak: 'break-word' }}>{name}</h3>
        {size && <div className="metric" style={{ fontSize: 12.5, color: 'var(--muted)', marginTop: 4 }}>{size}</div>}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
        <a className="btn btn-primary" href={dl} target="_blank" rel="noreferrer" download>
          <RiDownloadLine /> Download Now
        </a>
        <button className="btn btn-ghost" onClick={async () => { await copy(dl); toast('Direct link copied!') }}>
          <RiFileCopyLine /> Copy Link
        </button>
      </div>
    </div>
  )
}

function RecipeView({ data }) {
  const list = Array.isArray(data) ? data : (data.recipes || data.meals || data.results || data.items || [data])
  const valid = list.filter((r) => r && typeof r === 'object' && (r.title || r.name || r.strMeal || r.ingredients || r.instructions))
  if (!valid.length) return null
  return (
    <div style={{ display: 'grid', gap: 16 }}>
      {valid.slice(0, 6).map((r, i) => {
        const title = r.title || r.name || r.strMeal || `Recipe ${i + 1}`
        const img = r.image || r.thumbnail || r.strMealThumb || r.img || ''
        const ingredients = Array.isArray(r.ingredients) ? r.ingredients : (typeof r.ingredients === 'string' ? r.ingredients.split('\n').filter(Boolean) : [])
        const steps = Array.isArray(r.instructions) ? r.instructions : (typeof r.instructions === 'string' ? r.instructions.split('\n').filter(Boolean) : (r.strInstructions ? [r.strInstructions] : []))
        return (
          <div key={i} style={{ padding: 18, borderRadius: 16, background: 'var(--panel)', border: '1px solid var(--line)', display: 'grid', gap: 14 }}>
            <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'center' }}>
              {img && <img src={img} alt={title} loading="lazy" style={{ width: 96, height: 96, objectFit: 'cover', borderRadius: 12, flex: 'none' }} />}
              <h3 style={{ fontSize: 19, fontWeight: 700, color: 'var(--ink)', flex: 1, minWidth: 160 }}>{title}</h3>
            </div>
            {ingredients.length > 0 && (
              <div>
                <div style={{ fontSize: 11.5, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--ink)', marginBottom: 6 }}>Ingredients</div>
                <ul style={{ paddingLeft: 18, display: 'grid', gap: 4, fontSize: 13.5, color: 'var(--text)' }}>
                  {ingredients.map((ing, idx) => <li key={idx}>{typeof ing === 'string' ? ing : JSON.stringify(ing)}</li>)}
                </ul>
              </div>
            )}
            {steps.length > 0 && (
              <div>
                <div style={{ fontSize: 11.5, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--muted)', marginBottom: 6 }}>Instructions</div>
                <div style={{ fontSize: 13.5, color: 'var(--text)', lineHeight: 1.65 }}>
                  {steps.map((s, idx) => <p key={idx} style={{ marginBottom: 6 }}>{typeof s === 'string' ? s : JSON.stringify(s)}</p>)}
                </div>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}


function MediaFallbackView({ tool, data }) {
  const b64 = data.base64 || data.image_base64 || data.imageBase64 || data.png || data.svg || ''
  const rawUrl = data.image || data.image_url || data.imageUrl || data.screenshot || data.qr || data.qr_url || data.qrUrl || data.video || data.video_url || data.videoUrl || data.url || data.download_url || data.result || ''
  let imgSrc = ''
  if (typeof b64 === 'string' && b64.length > 50) {
    imgSrc = b64.startsWith('data:') ? b64 : `data:image/png;base64,${b64}`
  } else if (typeof rawUrl === 'string' && /^https?:|^data:image\//i.test(rawUrl.trim())) {
    imgSrc = rawUrl.trim()
  }
  if (!imgSrc) return null
  const isVid = tool.slug === 'screenrecord' || tool.slug === 'capcut' || /\.(mp4|webm|mov)(\?|$)/i.test(imgSrc)
  const dlName = `${tool.slug}.${isVid ? 'mp4' : 'png'}`
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <div style={{ borderRadius: 16, overflow: 'hidden', background: 'var(--panel-2)', border: '1px solid var(--line)' }}>
        {isVid ? (
          <video controls playsInline preload="metadata" src={isLocalUrl(imgSrc) ? imgSrc : proxyUrl(imgSrc)} style={{ width: '100%', maxHeight: 480, display: 'block', background: '#000' }} />
        ) : (
          <img src={isLocalUrl(imgSrc) ? imgSrc : proxyUrl(imgSrc)} alt={tool.name} style={{ width: '100%', maxHeight: 480, objectFit: 'contain', display: 'block', background: 'var(--panel-2)' }} />
        )}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
        <button className="btn btn-primary" onClick={() => download(isLocalUrl(imgSrc) ? imgSrc : proxyUrl(imgSrc, dlName), dlName)}>
          <RiDownloadLine /> Download {isVid ? 'Video' : 'Image'}
        </button>
        {!isLocalUrl(imgSrc) && (
          <button className="btn btn-ghost" onClick={async () => { await copy(imgSrc); toast('Link copied!') }}>
            <RiFileCopyLine /> Copy Link
          </button>
        )}
      </div>
    </div>
  )
}

function AnimeMangaView({ data }) {
  const list = Array.isArray(data) ? data : (data.results || data.items || data.data || data.anime || data.manga || [])
  if (!Array.isArray(list) || list.length === 0) return null
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 240px), 1fr))', gap: 14 }}>
      {list.slice(0, 12).map((item, i) => {
        const attr = item.attributes || item
        const title = decodeHtml(attr.canonicalTitle || attr.title || attr.name || attr.titles?.en || attr.titles?.en_jp || `Entry ${i + 1}`)
        const cover = attr.posterImage?.medium || attr.posterImage?.small || attr.coverImage?.medium || attr.image || attr.thumbnail || attr.poster || ''
        const rating = attr.averageRating || attr.score || attr.rating || ''
        const status = attr.status || ''
        const synopsis = attr.synopsis || attr.description || ''
        const url = item.url || attr.url || ''
        return (
          <div key={i} style={{ borderRadius: 16, overflow: 'hidden', background: 'var(--panel)', border: '1px solid var(--line)', display: 'flex', flexDirection: 'column' }}>
            {cover && <img src={cover} alt={title} loading="lazy" style={{ width: '100%', height: 220, objectFit: 'cover', background: 'var(--panel-2)' }} />}
            <div style={{ padding: 14, display: 'grid', gap: 6, flex: 1 }}>
              <strong style={{ fontSize: 15, color: 'var(--ink)', lineHeight: 1.3 }}>{title}</strong>
              {(rating || status) && (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  {rating && <span className="tag" style={{ color: 'var(--ink)' }}>★ {rating}</span>}
                  {status && <span className="tag">{status}</span>}
                </div>
              )}
              {synopsis && <p style={{ fontSize: 12.5, color: 'var(--muted)', lineHeight: 1.5 }}>{String(synopsis).slice(0, 130)}{String(synopsis).length > 130 ? '…' : ''}</p>}
              {url && (
                <a className="btn btn-ghost" style={{ padding: '6px 12px', fontSize: 12, marginTop: 'auto' }} href={url} target="_blank" rel="noreferrer">
                  <RiExternalLinkLine /> Details
                </a>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function GofileView({ data }) {
  const link =
    data?.downloadPage ||
    data?.data?.downloadPage ||
    data?.url ||
    data?.link ||
    ''

  if (!link) {
    return <p style={{ fontSize: 13.5, color: 'var(--muted)' }}>No download link returned.</p>
  }

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
      <input
        type="text"
        readOnly
        value={link}
        onFocus={(e) => e.target.select()}
        style={{
          flex: '1 1 260px',
          padding: '12px 14px',
          borderRadius: 12,
          background: 'var(--panel)',
          border: '1px solid var(--line)',
          color: 'var(--ink)',
          fontSize: 13.5,
          outline: 'none'
        }}
      />
      <button
        className="btn btn-primary"
        onClick={async () => {
          await copy(link)
          toast('Link copied')
        }}
      >
        <RiFileCopyLine /> Copy Link
      </button>
    </div>
  )
}

const PLATFORM_ICONS = {
  youtube: RiYoutubeFill,
  tiktok: RiTiktokFill,
  instagram: RiInstagramFill,
  facebook: RiFacebookFill,
  twitter: RiTwitterXFill,
  x: RiTwitterXFill,
  telegram: RiTelegramFill,
  whatsapp: RiWhatsappFill,
  twitch: RiTwitchFill,
  snapchat: RiSnapchatFill,
  pinterest: RiPinterestFill,
  github: RiGithubFill
}

function StalkerView({ data }) {
  const username = data.username || data.handle || data.user || data.query || ''
  const source =
    (Array.isArray(data.results) && data.results) ||
    (Array.isArray(data.accounts) && data.accounts) ||
    (Array.isArray(data.platforms) && data.platforms) ||
    (Array.isArray(data.data) && data.data) ||
    (Array.isArray(data) ? data : [])

  const entries = source.length
    ? source.map((item, index) => {
        if (typeof item === 'string') {
          return { platform: item, url: '', status: '', username, index }
        }
        if (!item || typeof item !== 'object') return null
        const platform = item.platform || item.site || item.network || item.name || item.title || item.label || `Platform ${index + 1}`
        return {
          platform,
          username: item.username || item.handle || item.user || username,
          url: item.url || item.link || item.profile_url || item.profileUrl || '',
          status: item.status || (item.exists === true ? 'Found' : item.exists === false ? 'Not found' : ''),
          index
        }
      }).filter(Boolean)
    : Object.entries(data).filter(([key, value]) => {
        if (['username', 'handle', 'user', 'query', 'ok', 'status', 'count', 'results', 'accounts', 'platforms', 'data'].includes(key.toLowerCase())) return false
        return typeof value === 'string' || (value && typeof value === 'object')
      }).map(([key, value], index) => {
        const platform = typeof value === 'object' ? (value.platform || value.name || labelize(key)) : labelize(key)
        const url = typeof value === 'string' ? value : (value.url || value.link || value.profile_url || value.profileUrl || '')
        return {
          platform,
          username: typeof value === 'object' ? (value.username || value.handle || value.user || username) : username,
          url,
          status: typeof value === 'object' ? (value.status || (value.exists === true ? 'Found' : value.exists === false ? 'Not found' : '')) : '',
          index
        }
      })

  if (!entries.length) return null

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 220px), 1fr))', gap: 12 }}>
      {entries.map((entry) => {
        const key = String(entry.platform).trim().toLowerCase().replace(/[^a-z0-9]/g, '')
        const directKey = Object.keys(PLATFORM_ICONS).find((name) => key.includes(name))
        const Icon = directKey ? PLATFORM_ICONS[directKey] : RiGlobalFill
        const found = /^found$|^exists$/i.test(entry.status)
        const notFound = /not found|missing|absent|false/i.test(entry.status)
        return (
          <div key={`${entry.platform}-${entry.index}`} style={{ display: 'flex', alignItems: 'center', gap: 12, minHeight: 76, padding: 14, borderRadius: 14, background: 'var(--panel)', border: '1px solid var(--line)' }}>
            <span style={{ width: 42, height: 42, display: 'grid', placeItems: 'center', flex: 'none', borderRadius: 12, background: '#fff', border: '1px solid var(--line)', color: 'var(--ink)', fontSize: 21 }}>
              <Icon aria-hidden="true" />
            </span>
            <div style={{ minWidth: 0, flex: 1 }}>
              <strong style={{ display: 'block', fontSize: 14.5, color: 'var(--ink)', lineHeight: 1.25 }}>{entry.platform}</strong>
              {entry.username && <span className="metric" style={{ display: 'block', marginTop: 3, color: 'var(--muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{entry.username}</span>}
              {entry.status && <span style={{ display: 'block', marginTop: 4, fontSize: 11.5, color: found ? 'var(--ink)' : notFound ? 'var(--muted)' : 'var(--muted)' }}>{entry.status}</span>}
            </div>
            {isHttpUrl(entry.url) && (
              <a className="btn btn-quiet" style={{ width: 40, height: 40, minWidth: 40, padding: 0, borderRadius: '50%' }} href={entry.url} target="_blank" rel="noreferrer" aria-label={`Open ${entry.platform}`}>
                <RiExternalLinkLine />
              </a>
            )}
          </div>
        )
      })}
    </div>
  )
}

export default function ResultView({ tool, data }) {
  const payload = data && typeof data === 'object' ? data : { result: String(data ?? '') }

  if (tool.slug === 'shorten') return <ShortenView data={payload} />
  if (tool.slug === 'stalker') {
    const sv = <StalkerView data={payload} />
    if (sv) return sv
  }
  if (['qr', 'screenshot', 'screenrecord', 'maker', 'image', 'capcut'].includes(tool.slug)) {
    const mf = MediaFallbackView({ tool, data: payload })
    if (mf) return mf
  }
  if (['anime', 'manga'].includes(tool.slug)) {
    const am = AnimeMangaView({ data: payload })
    if (am) return am
  }
  if (tool.slug === 'gdrive') {
    const gv = <GDriveView data={payload} />
    if (gv) return gv
  }
  if (tool.slug === 'recipe') {
    const rpv = <RecipeView data={payload} />
    if (rpv) return rpv
  }
  if (tool.slug === 'crypto') {
    const cv = <CryptoView data={payload} />
    if (cv) return cv
  }
  if (tool.slug === 'dictionary') return <DictionaryView data={payload} />
  if (tool.slug === 'books') return <BooksView data={payload} />
  if (['wikipedia', 'wiki', 'encyclopedia'].includes(tool.slug)) return <WikiView data={payload} />
  if (tool.slug === 'fancytext') return <FancyTextView data={payload} />
  if (tool.slug === 'tempmail') {
    const mailData = payload.data && typeof payload.data === 'object' && !Array.isArray(payload.data) ? { ...payload.data, provider: payload.provider || payload.data.provider } : payload
    if (mailData.address || mailData.email || mailData.mail) return <TempMailView data={mailData} />
  }

  const withRaw = (el) => <div style={{ display: 'grid', gap: 12 }}>{el}<RawResponse data={payload} /></div>
  if (tool.slug === 'tempnumber') return withRaw(<TempNumberView data={payload} />)
  if (tool.slug === 'gofile') return <GofileView data={payload} />

  if (tool.slug === 'web2apk') return <Web2ApkView data={payload} />
  if (tool.slug === 'getmodapk') return <GetModApkView data={payload} />
  if (tool.slug === 'moviebox') return withRaw(<MovieBoxView data={payload} />)
  if (['football', 'basketball', 'cricket'].includes(tool.slug)) return withRaw(<LiveStreamsView data={payload} />)
  if (['sports'].includes(tool.slug)) {
    const matches = Array.isArray(payload) ? payload : (payload.matches || payload.games || payload.fixtures || payload.events || payload.data || [])
    if (Array.isArray(matches) && matches.length > 0) {
      return <SportsView items={matches.slice(0, 30)} />
    }
  }

  const { videos, audios, images, links } = collectMedia(payload, tool.slug)

  const title = decodeHtml(payload.title || payload.name || payload.song || payload.track || '')
  const author = payload.author || payload.creator || payload.artist || payload.channel || payload.uploader || ''
  const duration = payload.duration || payload.length || ''
  const description = payload.description || payload.caption || payload.summary || ''

  const mainText = payload.translation || payload.translatedText || payload.translated
    || payload.response || payload.reply || payload.answer
    || payload.lyrics || payload.lrc || payload.transcript || payload.markdown || payload.content
    || (typeof payload.result === 'string' ? payload.result : '')
    || payload.output || (tool.slug !== 'tr2' ? payload.text : '') || ''

  const primaryVideo = videos[0]?.url
  const primaryAudio = audios[0]?.url

  const metaEntries = Object.entries(payload).filter(([k, v]) => {
    if (v === null || v === undefined || v === '') return false
    if (typeof v === 'object') return false
    if (isHttpUrl(v)) return false
    if (['title', 'name', 'song', 'track', 'author', 'creator', 'artist', 'channel', 'uploader', 'duration', 'length', 'description', 'caption', 'summary', 'text', 'response', 'reply', 'translated', 'translation', 'translatedText', 'lyrics', 'transcript', 'answer', 'result', 'output', 'markdown', 'content', 'ok', 'media_type', 'provider', 'source', 'note', 'trending', 'count', 'lines_count', 'linescount', 'processing_ms', 'processingms', 'matched_from_other_source', 'matchedfromothersource', 'lrc', 'op', 'owner'].includes(k)) return false
    return true
  })

  const arrayItems = Object.entries(payload).find(([, v]) => Array.isArray(v) && v.length > 0 && typeof v[0] === 'object')

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      {(title || author || duration || description) && (
        <div style={{ display: 'grid', gap: 8 }}>
          {title && <h3 style={{ fontSize: 20, fontWeight: 700, color: 'var(--ink)', lineHeight: 1.3 }}>{title}</h3>}
          {(author || duration) && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, fontSize: 13, color: 'var(--muted)' }}>
              {author && <span>By <strong style={{ color: 'var(--text)' }}>{author}</strong></span>}
              {duration && <span className="tag">{duration}</span>}
            </div>
          )}
          {description && <p style={{ fontSize: 13.5, color: 'var(--muted)', lineHeight: 1.6 }}>{String(description).slice(0, 420)}</p>}
        </div>
      )}

      {primaryVideo && (
        <div style={{ display: 'grid', gap: 12 }}>
          <div style={{ borderRadius: 16, overflow: 'hidden', background: 'var(--panel-2)', border: '1px solid var(--line)' }}>
            <video
              controls
              playsInline
              preload="metadata"
              src={proxyUrl(primaryVideo)}
              style={{ width: '100%', maxHeight: 480, display: 'block', background: '#000' }}
            />
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <button
              className="btn btn-primary"
              onClick={() => download(proxyUrl(primaryVideo, fileName(primaryVideo, `${tool.slug}.mp4`)), fileName(primaryVideo, `${tool.slug}.mp4`))}
            >
              <RiDownloadLine /> Download Video
            </button>
            {videos.slice(1).map((v, i) => (
              <button
                key={v.url}
                className="btn btn-ghost"
                onClick={() => download(proxyUrl(v.url, fileName(v.url, `${tool.slug}-${i + 2}.mp4`)), fileName(v.url, `${tool.slug}-${i + 2}.mp4`))}
              >
                <RiPlayCircleFill /> {v.label || `Quality ${i + 2}`}
              </button>
            ))}
            <button
              className="btn btn-quiet"
              onClick={async () => {
                const ok = await copy(primaryVideo)
                toast(ok ? 'Direct video link copied' : 'Copy blocked', ok ? 'ok' : 'bad')
              }}
            >
              <RiFileCopyLine /> Copy Link
            </button>
          </div>
        </div>
      )}

      {primaryAudio && (
        <div style={{ display: 'grid', gap: 12, padding: 16, borderRadius: 16, background: 'var(--panel)', border: '1px solid var(--line)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--ink)', fontWeight: 600 }}>
            <RiVolumeUpLine /> Audio Ready
          </div>
          <audio controls src={proxyUrl(primaryAudio)} style={{ width: '100%' }} />
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            {audios.map((a, i) => (
              <button
                key={a.url}
                className={i === 0 ? 'btn btn-primary' : 'btn btn-ghost'}
                onClick={() => download(proxyUrl(a.url, fileName(a.url, `${tool.slug}.mp3`)), fileName(a.url, `${tool.slug}.mp3`))}
              >
                <RiDownloadLine /> {/preview/i.test(a.label || '') ? 'Download Audio' : (a.label || 'Download Audio')}
              </button>
            ))}
          </div>
        </div>
      )}

      {images.length > 0 && !primaryVideo && (
        <div style={{ display: 'grid', gridTemplateColumns: images.length > 1 ? 'repeat(auto-fill, minmax(min(100%, 220px), 1fr))' : '1fr', gap: 12 }}>
          {images.map((img, i) => (
            <div key={img.url} style={{ borderRadius: 14, overflow: 'hidden', background: 'var(--panel-2)', border: '1px solid var(--line)', display: 'flex', flexDirection: 'column' }}>
              <img src={isLocalUrl(img.url) ? img.url : proxyUrl(img.url)} alt={img.label || 'Generated result'} style={{ width: '100%', maxHeight: 420, objectFit: 'contain', display: 'block', background: 'var(--panel-2)' }} loading="lazy" />
              <div style={{ display: 'flex', gap: 8, padding: 10, justifyContent: 'space-between' }}>
                <button className="btn btn-primary" style={{ flex: 1, padding: '8px 12px', fontSize: 12.5 }} onClick={() => download(isLocalUrl(img.url) ? img.url : proxyUrl(img.url, `${tool.slug}-${i + 1}.png`), `${tool.slug}-${i + 1}.png`)}>
                  <RiDownloadLine /> Download
                </button>
                <a className="btn btn-quiet" style={{ padding: '8px 12px' }} href={img.url} target="_blank" rel="noreferrer" aria-label="Open full image">
                  <RiExternalLinkLine />
                </a>
              </div>
            </div>
          ))}
        </div>
      )}

      {mainText && (
        <div style={{ display: 'grid', gap: 10, padding: 20, borderRadius: 16, background: 'var(--panel)', border: '1px solid var(--line)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 4 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5, color: 'var(--ink)', fontWeight: 600 }}>
              <RiFileTextLine /> Response
            </span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn-ghost" style={{ padding: '6px 12px', fontSize: 12 }} onClick={async () => { await copy(mainText); toast('Text copied') }}>
                <RiFileCopyLine /> Copy
              </button>
              <button className="btn btn-quiet" style={{ padding: '6px 12px', fontSize: 12 }} onClick={() => downloadText(mainText, `${tool.slug}.txt`)}>
                <RiDownloadLine /> Save .txt
              </button>
            </div>
          </div>
          <div>{formatRichText(mainText)}</div>
        </div>
      )}

      {metaEntries.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 180px), 1fr))', gap: 10 }}>
          {metaEntries.map(([k, v]) => {
            const isLang = ['from', 'to', 'detected', 'detected_language', 'detectedlanguage', 'lang', 'language'].includes(k.toLowerCase())
            const displayVal = isLang ? fullLang(v) : String(v)
            return (
              <div key={k} style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--panel)', border: '1px solid var(--line)' }}>
                <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--muted)', marginBottom: 4 }}>{labelize(k)}</div>
                <div style={{ fontSize: 13.5, color: 'var(--ink)', fontWeight: 500, wordBreak: 'break-word' }}>{displayVal}</div>
              </div>
            )
          })}
        </div>
      )}

      {arrayItems && !primaryVideo && !images.length && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 260px), 1fr))', gap: 12 }}>
          {arrayItems[1].slice(0, 24).map((item, idx) => {
            const itemUrl = item.url || item.link || item.download_url
            const itemTitle = item.platform || item.site || item.network || item.title || item.name || item.label || item.word || item.match || item.endpoint || item.slug || item.key
              || Object.entries(item).find(([k, v]) => typeof v === 'string' && !/^https?:/.test(v) && !['url', 'link', 'download_url', 'downloadUrl', 'profile_url', 'profileUrl'].includes(k))?.[1]
            const itemSub = item.description || item.definition || item.snippet || item.score || item.status || item.author || item.date
              || Object.entries(item).filter(([k, v]) =>
                k !== 'platform' && k !== 'site' && k !== 'network'
                && k !== 'title' && k !== 'name' && k !== 'label'
                && k !== 'url' && k !== 'link' && k !== 'download_url' && k !== 'downloadUrl'
                && k !== 'profile_url' && k !== 'profileUrl'
                && (typeof v === 'number' || (typeof v === 'string' && v !== itemTitle && !/^https?:/.test(v)))
              ).slice(0, 3).map(([k, v]) => `${labelize(k)}: ${v}`).join(' · ')
            const displayTitle = itemTitle ? String(itemTitle) : `Item ${idx + 1}`
            return (
              <div key={idx} style={{ padding: 14, borderRadius: 14, background: 'var(--panel)', border: '1px solid var(--line)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <strong style={{ fontSize: 14, color: 'var(--ink)', lineHeight: 1.35 }}>{displayTitle}</strong>
                {itemSub && <span style={{ fontSize: 12.5, color: 'var(--muted)', lineHeight: 1.5 }}>{String(itemSub).slice(0, 200)}</span>}
                {isHttpUrl(itemUrl) && !isPageUrl(itemUrl) && (
                  <a className="btn btn-ghost" style={{ padding: '6px 12px', fontSize: 12, marginTop: 'auto' }} href={itemUrl} target="_blank" rel="noreferrer">
                    <RiExternalLinkLine /> Open
                  </a>
                )}
              </div>
            )
          })}
        </div>
      )}

      {links.length > 0 && !primaryVideo && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {links.map((l, i) => (
            <a key={l.url} className="btn btn-quiet" href={l.url} target="_blank" rel="noreferrer">
              <RiExternalLinkLine /> {l.label || `Open Link ${i + 1}`}
            </a>
          ))}
        </div>
      )}
    </div>
  )
}
