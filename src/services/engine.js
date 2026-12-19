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
  timeout: 'The source took too long. Try again.',
  quota: 'This tool has reached its usage limit for now. Try again later.'
}

function responseError(status, json, html) {
  const code = json?.error?.code || json?.code || ''
  if (FRIENDLY[code]) return new EngineError(FRIENDLY[code], code)
  if (status === 401) return new EngineError('The service rejected its API key. Please try again later.', 'unauthorized')
  if (status === 403) return new EngineError('This request is not allowed.', 'forbidden')
  if (status === 404) return new EngineError(FRIENDLY.not_found, 'not_found')
  if (status === 429) return new EngineError(FRIENDLY.rate_limited, 'rate_limited')
  if (status >= 500) return new EngineError('The service is temporarily unavailable. Please try again in a moment.', 'upstream')
  if (html) return new EngineError('The service returned an unexpected webpage. Please check your input and try again.', 'bad_body')

  const message = json?.error?.message || json?.message || json?.error
  if (typeof message === 'string' && message.trim()) {
    return new EngineError(message.trim().slice(0, 180), code || 'source')
  }
  return new EngineError(`The request failed (${status}). Please check your input and try again.`, 'request')
}

async function dispatch(tool, params) {
  const isPost = tool.method === 'post'
  const hasFile = Object.values(params).some((v) => v instanceof File)
  const clean = Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
  const url = `${BASE}/${tool.endpoint || tool.slug}${isPost ? '' : '?' + new URLSearchParams(clean).toString()}`
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), tool.slug === 'web2apk' ? 100000 : TIMEOUT)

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
      body = JSON.stringify(tool.slug === 'web2apk' ? Object.fromEntries(clean) : params)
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
    const isHtml = cType.includes('text/html') || /^\s*(?:<!doctype\s+html|<html[\s>])/i.test(text)
    if (!res.ok) throw responseError(res.status, json, isHtml)
    if (!json) {
      if (isHtml) throw responseError(res.status, null, true)
      if (res.ok && text.trim()) return { ok: true, data: { result: text.trim() } }
      throw responseError(res.status, null, isHtml)
    }
    if (json.ok === false || json.success === false) {
      throw responseError(res.status, json, false)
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
