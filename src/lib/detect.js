// Reads what the person pasted and says which tools fit it.
// Pure string matching on the link's domain, no network calls.
import { bySlug } from '../data/tools.js'
import { LISTED } from './format.js'

const HOSTS = [
  [/(^|\.)(youtube\.com|youtu\.be)$/, ['youtube', 'yttranscript'], 'YouTube'],
  [/(^|\.)tiktok\.com$/, ['tiktok'], 'TikTok'],
  [/(^|\.)instagram\.com$/, ['instagram'], 'Instagram'],
  [/(^|\.)(facebook\.com|fb\.watch)$/, ['facebook'], 'Facebook'],
  [/(^|\.)twitter\.com$/, ['twitter'], 'X'],
  [/(^|\.)x\.com$/, ['x'], 'X'],
  [/(^|\.)threads\.(net|com)$/, ['threads'], 'Threads'],
  [/(^|\.)(pinterest\.[a-z.]+|pin\.it)$/, ['pinterest'], 'Pinterest'],
  [/(^|\.)snapchat\.com$/, ['snapchat'], 'Snapchat'],
  [/(^|\.)capcut\.com$/, ['capcut'], 'CapCut'],
  [/(^|\.)(xiaohongshu\.com|xhslink\.com)$/, ['rednote'], 'RedNote'],
  [/(^|\.)(bilibili\.com|b23\.tv)$/, ['bilibili'], 'Bilibili'],
  [/^drive\.google\.com$/, ['gdrive'], 'Google Drive'],
  [/(^|\.)mediafire\.com$/, ['mediafire'], 'MediaFire'],
  [/(^|\.)(spotify\.com|spotify\.link)$/, ['spotify'], 'Spotify'],
  [/^music\.apple\.com$/, ['applemusic'], 'Apple Music'],
  [/(^|\.)audiomack\.com$/, ['audiomack'], 'Audiomack'],
  [/(^|\.)archive\.org$/, ['internetarchive'], 'Internet Archive'],
  [/(^|\.)github\.com$/, ['github'], 'GitHub'],
  [/(^|\.)npmjs\.com$/, ['npm'], 'npm'],
  [/(^|\.)pypi\.org$/, ['pypi'], 'PyPI']
]

const toTools = (slugs) => slugs.map(bySlug).filter(Boolean)

export function parseLink(input) {
  const raw = (input || '').trim()
  if (!raw || /\s/.test(raw)) return null
  const candidate = /^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : /^[^/]+\.[a-z]{2,}(\/|$)/i.test(raw) ? `https://${raw}` : null
  if (!candidate) return null
  try {
    const u = new URL(candidate)
    return /^https?:$/.test(u.protocol) && u.hostname.includes('.') ? u : null
  } catch {
    return null
  }
}

// -> { type: 'known' | 'link' | 'number' | 'text' | 'empty', tools, label }
export function detect(input) {
  const raw = (input || '').trim()
  if (!raw) return { type: 'empty', tools: [], label: '' }

  if (/^\+?\d[\d\s().-]{6,}$/.test(raw)) {
    return { type: 'number', tools: toTools(['bancheck']), label: 'a phone number' }
  }

  const url = parseLink(raw)
  if (url) {
    const host = url.hostname.toLowerCase()
    for (const [re, slugs, label] of HOSTS) {
      if (re.test(host)) return { type: 'known', tools: toTools(slugs), label: `a ${label} link` }
    }
    return {
      type: 'link',
      tools: LISTED.filter((t) => t.fields[0]?.k === 'url'),
      label: 'a link'
    }
  }
  return { type: 'text', tools: [], label: '' }
}

// What to put in the tool's first field when a pasted value opens it.
export function prefillFor(tool, value) {
  const f = tool?.fields?.[0]
  return f && value ? { [f.k]: value.trim() } : null
}
