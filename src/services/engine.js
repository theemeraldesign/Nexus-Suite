const BASE = '/api'
const TIMEOUT = 35000

export class EngineError extends Error {
  constructor(message, code = 'engine') {
    super(message)
    this.name = 'EngineError'
    this.code = code
  }
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms))

const FLAKY = new Set([
  'youtube', 'tiktok', 'instagram', 'facebook', 'twitter', 'x', 'threads', 'pinterest',
  'snapchat', 'capcut', 'rednote', 'bilibili', 'dramafren', 'anydrama', 'dramabox',
  'dramaboxshare', 'goodshort', 'flextv', 'moboreels', 'reelshort', 'shortmax',
  'flickreels', 'spotify', 'applemusic', 'apple', 'audiomack', 'internetarchive',
  'gdrive', 'mediafire', 'silentscraper', 'devtools'
])

const FRIENDLY = {
  missing_api_key: 'Add your key to unlock live results.',
  rate_limited: 'Rate limit reached, try again in a moment.',
  not_found: 'Nothing found for that input.',
  invalid_url: "That link doesn't look right.",
  timeout: 'The source took too long. Try again.'
}

async function dispatch(tool, params) {
  const isPost = tool.method === 'post'
  const hasFile = Object.values(params).some((v) => v instanceof File)
  const clean = Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
  const url = `${BASE}/${tool.slug}${isPost ? '' : '?' + new URLSearchParams(clean).toString()}`
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT)

  let body
  let headers = {}
  if (isPost) {
    if (hasFile) {
      const fd = new FormData()
      for (const [k, v] of clean) {
        if (v instanceof File) {
          fd.append(tool.slug === 'removebg' ? 'image' : k, v, v.name)
        } else {
          fd.append(k, v)
        }
      }
      body = fd
    } else {
      headers = { 'Content-Type': 'application/json' }
      body = JSON.stringify(params)
    }
  }

  try {
    const res = await fetch(url, {
      method: isPost ? 'POST' : 'GET',
      headers,
      body,
      signal: ctrl.signal
    })
    const cType = (res.headers.get('content-type') || '').toLowerCase()
    if (cType.startsWith('image/')) {
      const blob = await res.blob()
      const objUrl = URL.createObjectURL(blob)
      return { ok: true, data: { image: objUrl, url: objUrl, contentType: cType } }
    }
    if (cType.startsWith('audio/')) {
      const blob = await res.blob()
      const objUrl = URL.createObjectURL(blob)
      return { ok: true, data: { audio: objUrl, url: objUrl, contentType: cType } }
    }
    if (cType.startsWith('video/')) {
      const blob = await res.blob()
      const objUrl = URL.createObjectURL(blob)
      return { ok: true, data: { video: objUrl, url: objUrl, contentType: cType } }
    }
    const text = await res.text()
    let json = null
    try { json = JSON.parse(text) } catch {}
    if (!json) {
      if (res.ok && text.trim()) return { ok: true, data: { result: text.trim() } }
      throw new EngineError(`Upstream error (${res.status}). ${text.slice(0, 120).replace(/<[^>]*>/g, '').trim() || 'Empty or unreadable response.'}`, 'bad_body')
    }
    if (json.ok === false) {
      const code = json.error?.code || 'source'
      throw new EngineError(FRIENDLY[code] || json.error?.message || 'The source refused that request.', code)
    }
    return json
  } catch (err) {
    if (err.name === 'AbortError') throw new EngineError(FRIENDLY.timeout, 'timeout')
    throw err
  } finally {
    clearTimeout(timer)
  }
}

const NO_RETRY = new Set(['rate_limited', 'not_found', 'invalid_url', 'unavailable', 'not_configured', 'method', 'origin', 'too_large'])

export async function execute(tool, params) {
  // Only repeat safe GET requests, to spare the monthly quota
  const attempts = tool.method === 'get' && FLAKY.has(tool.slug) ? 2 : 1
  for (let i = 1; ; i++) {
    try {
      return await dispatch(tool, params)
    } catch (err) {
      if (i >= attempts || NO_RETRY.has(err.code)) throw err
      await wait(800)
    }
  }
}

export function collectUrls(data, limit = 8) {
  const found = new Set()
  const walk = (node) => {
    if (found.size >= limit) return
    if (typeof node === 'string') {
      if (/^https?:\/\/\S+$/i.test(node)) found.add(node)
      return
    }
    if (Array.isArray(node)) return node.forEach(walk)
    if (node && typeof node === 'object') Object.values(node).forEach(walk)
  }
  walk(data)
  return [...found]
}

export function fileName(url, fallback = 'nexus-download') {
  try {
    const clean = url.split('?')[0].split('/').pop()
    return clean && clean.includes('.') ? clean : fallback
  } catch {
    return fallback
  }
}

export function download(url, name) {
  const a = document.createElement('a')
  a.href = url
  a.download = name || fileName(url)
  a.rel = 'noopener'
  a.target = '_blank'
  document.body.appendChild(a)
  a.click()
  a.remove()
}

export async function copy(text) {
  try {
    await navigator.clipboard.writeText(typeof text === 'string' ? text : JSON.stringify(text, null, 2))
    return true
  } catch {
    return false
  }
}
