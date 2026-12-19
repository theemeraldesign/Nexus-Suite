// Cloudflare Pages Function: the only place API keys exist.
import { TOOLS } from '../../src/data/tools.js'

const UPSTREAM = 'https://api.pakidev.com/v1'
const BLOCKED = new Set(['curl'])
const EXTRA_ALLOWED = new Set([
  'tempmail/inbox', 'tempmail/create', 'tempmail/david-inbox', 'tempnumber/messages',
  'tempnumber/hs3x/numbers', 'api/socialboost/wamessagereact',
  'api/tiktok/boost', 'api/tiktok/boost2', 'api/instagram/boost', 'api/instagram/boost2',
  'livesport/streams', 'movie/moviebox/download', 'apk/getmod', 'getmodsapk/search',
  'randomknowledge', 'removebg', 'gofile', 'bible'
])
const DAVID_ENDPOINTS = new Map([
  ['tempmail/create', 'tempmail/create'],
  ['tempmail/david-inbox', 'tempmail/inbox'],
  ['tempnumber/messages', 'tempnumber/hs3x/inbox'],
  ['tempnumber/hs3x/numbers', 'tempnumber/hs3x/numbers'],
  ['api/socialboost/wamessagereact', 'api/socialboost/wamessagereact'],
  ['api/tiktok/boost', 'api/tiktok/boost'],
  ['api/tiktok/boost2', 'api/tiktok/boost2'],
  ['api/instagram/boost', 'api/instagram/boost'],
  ['api/instagram/boost2', 'api/instagram/boost2'],
  ['livesport/streams', 'livesport/streams'],
  ['movie/moviebox/download', 'movie/moviebox/download'],
  ['apk/getmod', 'apk/getmod']
])
// Lists that barely change are cached briefly so repeat visits do not spend the provider's small free allowance.
const CACHE_SECONDS = { 'tempnumber/hs3x/numbers': 600, 'livesport/streams': 120, 'movie/moviebox/download': 600 }
const HEAVSTAL_ENDPOINT = 'https://heavstal.com.ng/api/v1/tools/web2apk'
const hits = new Map()
const fail = (status, code, message) => Response.json({ ok: false, error: { code, message } }, { status })
const decodeHtml = (value) => String(value || '')
  .replace(/&amp;/g, '&')
  .replace(/&quot;/g, '"')
  .replace(/&#0*39;|&apos;/g, "'")
  .replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>')
  .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
  .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
const plainText = (value) => decodeHtml(String(value || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim())
const htmlAttr = (tag, name) => tag?.match(new RegExp(`\\b${name}\\s*=\\s*(["'])(.*?)\\1`, 'i'))?.[2] || ''

function parseGetModsSearch(html) {
  const blocks = html.match(/<[^>]+class=["'][^"']*\bpost-item\b[^"']*["'][^>]*>[\s\S]*?(?=<[^>]+class=["'][^"']*\bpost-item\b|$)/gi) || []
  return blocks.map((block) => {
    const content = block.match(/<[^>]+class=["'][^"']*\bpost-content\b[^"']*["'][^>]*>([\s\S]*)/i)?.[1] || block
    const heading = content.match(/<h3\b[^>]*>[\s\S]*?<a\b([^>]*)>([\s\S]*?)<\/a>[\s\S]*?<\/h3>/i)
    const href = htmlAttr(`<a ${heading?.[1] || ''}>`, 'href')
    const imageTag = content.match(/<img\b[^>]*>/i)?.[0] || ''
    const labels = content.match(/<[^>]+class=["'][^"']*\blabel\b[^"']*["'][^>]*>([\s\S]*?)<\/[^>]+>/i)
    const paragraphs = [...content.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)]
    const listItems = [...content.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/gi)].map((item) => plainText(item[1]))
    const version = listItems[1] || ''
    const size = listItems[2] || ''
    return {
      title: plainText(heading?.[2]),
      url: decodeHtml(href),
      image: decodeHtml(htmlAttr(imageTag, 'src') || htmlAttr(imageTag, 'data-src')),
      label: plainText(labels?.[1]),
      category: plainText(paragraphs[0]?.[1]),
      version,
      size
    }
  }).filter((item) => item.title && /^https?:\/\//i.test(item.url)).slice(0, 40)
}

export async function onRequest({ request, env, params, waitUntil }) {
  const rawSlug = Array.isArray(params.slug) ? params.slug.join('/') : params.slug
  const tool = TOOLS.find((t) => t.slug === rawSlug)
  const upstreamSlug = tool?.endpoint || rawSlug
  const isExtra = EXTRA_ALLOWED.has(rawSlug)
  const providerSlug = tool?.endpoint || rawSlug

  if ((!tool && !isExtra) || BLOCKED.has(rawSlug)) {
    return fail(404, 'unavailable', 'This tool is not available.')
  }
  if (tool?.provider === 'david' && !DAVID_ENDPOINTS.has(providerSlug)) {
    return fail(404, 'unavailable', 'This provider endpoint is not available.')
  }

  const origin = request.headers.get('Origin')
  if (origin && origin !== new URL(request.url).origin) {
    return fail(403, 'origin', 'Not allowed.')
  }

  const ip = request.headers.get('CF-Connecting-IP') || 'local'
  const now = Date.now()
  const recent = (hits.get(ip) || []).filter((t) => now - t < 60000)
  if (recent.length >= 25) return fail(429, 'rate_limited', 'Too many requests.')
  if (hits.size > 5000) hits.clear()
  hits.set(ip, [...recent, now])

  if (rawSlug === 'getmodsapk/search') {
    if (request.method !== 'GET') return fail(405, 'method', 'This search requires a GET request.')
    const url = new URL(request.url)
    const query = (url.searchParams.get('q') || '').trim()
    const page = Number(url.searchParams.get('page') || 1)
    if (query.length < 2 || query.length > 80) return fail(400, 'invalid_input', 'Enter an app name between 2 and 80 characters.')
    if (!Number.isInteger(page) || page < 1 || page > 50) return fail(400, 'invalid_input', 'Choose a page from 1 to 50.')
    try {
      const q = encodeURIComponent(query)
      const candidates = [`https://getmodsapk.com/search/${q}`, `https://getmodsapk.com/?s=${q}`]
      let html = ''
      let lastStatus = 0
      for (const base of candidates) {
        const searchUrl = new URL(base)
        if (page > 1) searchUrl.searchParams.set('page', String(page))
        const res = await fetch(searchUrl, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (compatible; NexusSuite/1.0)',
            'Accept': 'text/html'
          },
          signal: AbortSignal.timeout(30000)
        })
        lastStatus = res.status
        if (!res.ok) continue
        const text = await res.text()
        if (text.length > 1500000) return fail(502, 'invalid_response', 'The app catalogue response was too large.')
        if (parseGetModsSearch(text).length || !html) html = text
        if (parseGetModsSearch(text).length) break
      }
      if (!html) return fail(502, 'search_error', `The app catalogue is not responding right now (${lastStatus}).`)
      const results = parseGetModsSearch(html)
      return Response.json({ ok: true, data: { query, page, results } }, { headers: { 'Cache-Control': 'no-store' } })
    } catch (err) {
      return fail(504, 'timeout', err?.name === 'TimeoutError' ? 'App search took too long.' : 'The app catalogue could not be reached.')
    }
  }

  if (tool?.provider === 'david' || DAVID_ENDPOINTS.has(rawSlug)) {
    if (!env.DAVID_CYRIL_API_KEY) {
      return fail(503, 'not_configured', 'Add DAVID_CYRIL_API_KEY in Cloudflare Pages environment variables.')
    }

    const endpointKey = tool?.provider === 'david' ? providerSlug : rawSlug
    const endpoint = DAVID_ENDPOINTS.get(endpointKey)
    const isPost = request.method === 'POST'
    if (endpoint === 'api/socialboost/wamessagereact') {
      if (!isPost) return fail(405, 'method', 'This tool requires a POST request.')
    } else if (endpoint.startsWith('api/tiktok/') || endpoint.startsWith('api/instagram/')) {
      if (isPost) return fail(405, 'method', 'This tool requires a GET request.')
    } else if (isPost) {
      return fail(405, 'method', 'This tool requires a GET request.')
    }

    let body
    if (isPost) {
      body = await request.text()
      if (body.length > 100000) return fail(413, 'too_large', 'That input is too large.')
      if (endpoint === 'api/socialboost/wamessagereact') {
        let input
        try { input = JSON.parse(body || '{}') } catch {
          return fail(400, 'invalid_input', 'Provide valid reaction details.')
        }
        const link = input.link || input.url || ''
        const emojis = Array.isArray(input.emojis) ? input.emojis : []
        const targetBots = Number(input.targetBots)
        let validLink = false
        try {
          const parsed = new URL(link)
          validLink = ['whatsapp.com', 'www.whatsapp.com'].includes(parsed.hostname) && parsed.protocol === 'https:'
        } catch {}
        if (!validLink || emojis.length === 0 || emojis.length > 15 || emojis.some((emoji) => typeof emoji !== 'string' || !emoji) || !Number.isInteger(targetBots) || targetBots < 1 || targetBots > 500) {
          return fail(400, 'invalid_input', 'Provide a channel post URL, reactions and a target from 1 to 500.')
        }
        body = JSON.stringify({ link, emojis, targetBots })
      }
    }

    const query = new URL(request.url).search
    if (endpoint.startsWith('api/tiktok/') || endpoint.startsWith('api/instagram/')) {
      const params = new URLSearchParams(query)
      const url = params.get('url') || ''
      const type = params.get('type') || ''
      const allowedHost = endpoint.startsWith('api/tiktok/') ? /(^|\.)tiktok\.com$/i : /(^|\.)instagram\.com$/i
      let validUrl = false
      try {
        const parsed = new URL(url)
        validUrl = parsed.protocol === 'https:' && allowedHost.test(parsed.hostname)
      } catch {}
      if (!validUrl || !['views', 'likes', 'followers'].includes(type)) {
        return fail(400, 'invalid_input', 'Choose a supported boost type and a matching public platform URL.')
      }
    }
    if (endpoint === 'livesport/streams') {
      const type = new URLSearchParams(query).get('type') || ''
      if (!['football', 'basketball', 'cricket'].includes(type)) {
        return fail(400, 'invalid_input', 'Choose football, basketball or cricket.')
      }
    }
    if (endpoint === 'movie/moviebox/download') {
      const params = new URLSearchParams(query)
      const id = params.get('id') || ''
      const title = params.get('q') || ''
      const type = params.get('type') || ''
      if ((!id && title.trim().length < 2) || !['1', '2'].includes(type)) {
        return fail(400, 'invalid_input', 'Provide a movie or series title/ID and choose its content type.')
      }
      for (const key of ['se', 'ep']) {
        const value = params.get(key)
        if (value && (!/^\d+$/.test(value) || Number(value) < 1)) {
          return fail(400, 'invalid_input', `${key === 'se' ? 'Season' : 'Episode'} must be a positive number.`)
        }
      }
    }
    if (endpoint === 'apk/getmod') {
      const url = new URL(request.url).searchParams.get('url') || ''
      try {
        const parsed = new URL(url)
        if (parsed.protocol !== 'https:' || !['getmodsapk.com', 'www.getmodsapk.com'].includes(parsed.hostname)) throw new Error()
      } catch {
        return fail(400, 'invalid_input', 'Choose an app result from the catalogue first.')
      }
    }
    if (endpoint === 'tempmail/create') {
      const type = new URLSearchParams(query).get('type') || ''
      if (!['gmail', 'outlook', 'hotmail', 'edu', 'random'].includes(type)) {
        return fail(400, 'invalid_input', 'Choose a supported mailbox provider.')
      }
    }
    const upstreamUrl = `https://apis.davidcyril.name.ng/${endpoint}${query}`
    const ttl = request.method === 'GET' ? CACHE_SECONDS[endpoint] : 0
    const cacheKey = new Request(upstreamUrl)
    if (ttl) {
      const hit = await caches.default.match(cacheKey)
      if (hit) return new Response(hit.body, { status: 200, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Cache': 'HIT' } })
    }
    try {
      const res = await fetch(upstreamUrl, {
        method: request.method,
        headers: {
          'x-api-key': env.DAVID_CYRIL_API_KEY,
          'Accept': 'application/json',
          ...(body ? { 'Content-Type': 'application/json' } : {})
        },
        body,
        signal: AbortSignal.timeout(90000)
      })
      const contentType = (res.headers.get('Content-Type') || '').toLowerCase()
      const text = await res.text()
      let data = null
      try { data = JSON.parse(text) } catch {}
      if (!res.ok || data?.success === false || data?.status === 'error') {
        const message = data?.error?.message || data?.error || data?.message || `David Cyril API error (${res.status}).`
        if (res.status === 429 || /limit|quota|exceed/i.test(String(message))) {
          return fail(429, 'quota', 'This tool has reached its usage limit for now. Try again later.')
        }
        return fail(res.status || 502, 'provider_error', typeof message === 'string' ? message.slice(0, 180) : 'The provider could not complete this request.')
      }
      if (!data && contentType.includes('text/html')) {
        return fail(502, 'provider_error', 'The provider returned an unexpected webpage.')
      }
      if (endpoint === 'tempmail/create') {
        const result = data?.data || data?.result || data
        const email = result?.email || result?.address || result?.mail || ''
        if (!email) return fail(502, 'invalid_response', 'The mailbox provider did not return an email address.')
        return Response.json({ ok: true, data: { email, provider: 'david', token: result?.token || result?.id || '' } }, {
          headers: { 'Cache-Control': 'no-store' }
        })
      }
      if (ttl && data) {
        waitUntil(caches.default.put(cacheKey, new Response(JSON.stringify(data), {
          headers: { 'Content-Type': 'application/json', 'Cache-Control': `public, max-age=${ttl}` }
        })))
      }
      return new Response(data ? JSON.stringify(data) : JSON.stringify({ ok: true, result: text.slice(0, 8000) }), {
        status: 200,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
      })
    } catch (err) {
      return fail(504, 'timeout', err?.name === 'TimeoutError' ? 'The provider took too long.' : 'The provider could not be reached.')
    }
  }

  if (tool?.provider === 'heavstal') {
    if (!env.HEAVSTAL_API_KEY) {
      return fail(503, 'not_configured', 'Add HEAVSTAL_API_KEY in Cloudflare Pages environment variables.')
    }
    if (request.method !== 'POST') return fail(405, 'method', 'This tool requires a POST request.')

    const input = await request.json().catch(() => null)
    if (!input || typeof input !== 'object') return fail(400, 'invalid_input', 'Provide valid app details.')
    for (const key of ['website_url', 'icon_url']) {
      try {
        const url = new URL(input[key])
        if (!['http:', 'https:'].includes(url.protocol)) throw new Error()
      } catch {
        return fail(400, 'invalid_input', `${key === 'website_url' ? 'Website URL' : 'Icon URL'} must be a valid HTTP or HTTPS URL.`)
      }
    }
    if (typeof input.app_name !== 'string' || !input.app_name.trim()) {
      return fail(400, 'invalid_input', 'App name is required.')
    }
    if (input.version_code !== undefined && (!Number.isInteger(Number(input.version_code)) || Number(input.version_code) < 1)) {
      return fail(400, 'invalid_input', 'Version code must be a positive whole number.')
    }

    try {
      const res = await fetch(HEAVSTAL_ENDPOINT, {
        method: 'POST',
        headers: {
          'x-api-key': env.HEAVSTAL_API_KEY,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(input),
        signal: AbortSignal.timeout(90000)
      })
      const data = await res.json().catch(() => null)
      if (!res.ok || data?.status === 'error' || data?.success === false) {
        const message = data?.error || data?.details || data?.message || `Web2APK error (${res.status}).`
        return fail(res.status || 502, 'provider_error', typeof message === 'string' ? message.slice(0, 180) : 'APK generation failed.')
      }
      if (!data) return fail(502, 'invalid_response', 'The APK service returned an unexpected response.')
      return Response.json({ ok: true, data: data?.data || data }, { headers: { 'Cache-Control': 'no-store' } })
    } catch (err) {
      return fail(504, 'timeout', err?.name === 'TimeoutError' ? 'APK generation took too long. Try again.' : 'The APK service could not be reached.')
    }
  }

  // --- SocialKit YouTube Video Download API ---
  if (rawSlug === 'youtube') {
    if (!env.SOCIALKIT_ACCESS_KEY) {
      return fail(503, 'not_configured', 'Add SOCIALKIT_ACCESS_KEY in Cloudflare Pages environment variables.')
    }
    const urlObj = new URL(request.url)
    let input = {}
    if (request.method === 'POST') {
      input = await request.json().catch(() => ({}))
    } else {
      input = Object.fromEntries(urlObj.searchParams.entries())
    }
    const rawUrl = input.url || ''
    if (!rawUrl) return fail(400, 'invalid_url', 'Please provide a YouTube video URL.')
    const m = rawUrl.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?.*v=|shorts\/|embed\/))([a-zA-Z0-9_-]{11})/)
    const cleanUrl = m ? `https://www.youtube.com/watch?v=${m[1]}` : rawUrl
    const payload = {
      access_key: env.SOCIALKIT_ACCESS_KEY,
      url: cleanUrl,
      format: input.format || 'mp4',
      quality: input.quality || '480p',
      ...(input.country ? { country: input.country } : {})
    }
    try {
      const res = await fetch('https://api.socialkit.dev/youtube/download', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(45000)
      })
      const data = await res.json().catch(() => null)
      if (!res.ok || data?.success === false) {
        const msg = data?.error || data?.message || `SocialKit error (${res.status}).`
        return fail(res.status, data?.errorCode || 'youtube_error', msg)
      }
      const d = data?.data || data
      return Response.json({
        ok: true,
        data: {
          title: d.title || 'YouTube Download',
          duration: d.duration || '',
          thumbnail: d.thumbnail || '',
          downloadUrl: d.downloadUrl || d.url || '',
          fileSizeMB: d.fileSizeMB || '',
          format: d.format || payload.format,
          quality: d.quality || payload.quality,
          expiresIn: d.expiresIn || '1 hour'
        }
      }, { status: 200, headers: { 'Cache-Control': 'no-store' } })
    } catch (err) {
      return fail(504, 'timeout', err?.name === 'TimeoutError' ? 'SocialKit took too long.' : err.message)
    }
  }

  // --- ApyHub Skycraft Random Knowledge API ---
  if (rawSlug === 'randomknowledge') {
    if (!env.APYHUB_TOKEN) {
      return fail(503, 'not_configured', 'Add APYHUB_TOKEN in Cloudflare Pages environment variables.')
    }
    const urlObj = new URL(request.url)
    const type = (urlObj.searchParams.get('type') || 'trivia').toLowerCase()
    const difficulty = urlObj.searchParams.get('difficulty') || 'easy'
    const BASE = 'https://api.eu.apyhub.com/skycraft/random-trivia-quotes-life-hacks-api'
    const map = {
      riddle: `${BASE}/retrieve-random-riddle?difficulty=${encodeURIComponent(difficulty)}`,
      trivia: `${BASE}/retrieve-random-trivia`,
      lifehack: `${BASE}/retrieve-random-life-hack`,
      quote: `${BASE}/retrieve-random-quote`,
      affirmation: `${BASE}/retrieve-random-affirmation`
    }
    const target = map[type] || map.trivia
    try {
      const res = await fetch(target, {
        method: 'GET',
        headers: { 'apy-token': env.APYHUB_TOKEN, 'Accept': 'application/json' },
        signal: AbortSignal.timeout(30000)
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) return fail(res.status, 'apyhub_error', data?.message || `ApyHub error (${res.status}).`)
      return Response.json({ ok: true, data }, { status: 200, headers: { 'Cache-Control': 'no-store' } })
    } catch (err) {
      return fail(504, 'timeout', err?.name === 'TimeoutError' ? 'ApyHub took too long.' : err.message)
    }
  }

  // --- ApyHub Remove Background API ---
  if (rawSlug === 'removebg') {
    if (!env.APYHUB_TOKEN) {
      return fail(503, 'not_configured', 'Add APYHUB_TOKEN in Cloudflare Pages environment variables.')
    }
    const cType = (request.headers.get('Content-Type') || '').toLowerCase()
    try {
      let res
      if (cType.includes('multipart/form-data')) {
        const formData = await request.formData()
        res = await fetch('https://api.eu.apyhub.com/apyhub/remove-background-from-images/multi-part/link', {
          method: 'POST',
          headers: { 'apy-token': env.APYHUB_TOKEN },
          body: formData,
          signal: AbortSignal.timeout(45000)
        })
      } else {
        const body = request.method === 'POST' ? await request.json().catch(() => ({})) : Object.fromEntries(new URL(request.url).searchParams.entries())
        const imageUrl = body.image_url || body.url || ''
        if (!imageUrl) return fail(400, 'invalid_url', 'Please provide an image_url or upload an image.')
        res = await fetch('https://api.eu.apyhub.com/apyhub/remove-background-from-images/url/link', {
          method: 'POST',
          headers: { 'apy-token': env.APYHUB_TOKEN, 'Content-Type': 'application/json' },
          body: JSON.stringify({ image_url: imageUrl }),
          signal: AbortSignal.timeout(45000)
        })
      }
      const data = await res.json().catch(() => null)
      if (!res.ok) return fail(res.status, 'apyhub_error', data?.message || `Background Remover error (${res.status}).`)
      return Response.json({ ok: true, data: { image: data?.data || '', url: data?.data || '' } }, { status: 200, headers: { 'Cache-Control': 'no-store' } })
    } catch (err) {
      return fail(504, 'timeout', err?.name === 'TimeoutError' ? 'Background Remover took too long.' : err.message)
    }
  }

  // --- Gofile Upload API ---
  if (rawSlug === 'gofile') {
    if (!env.GOFILE_API_KEY) {
      return fail(503, 'not_configured', 'Add GOFILE_API_KEY in Cloudflare Pages environment variables.')
    }
    try {
      const formData = await request.formData()
      const res = await fetch('https://upload.gofile.io/uploadfile', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${env.GOFILE_API_KEY}` },
        body: formData,
        signal: AbortSignal.timeout(60000)
      })
      const data = await res.json().catch(() => null)
      if (!res.ok || data?.status !== 'ok') {
        return fail(res.status, 'gofile_error', data?.message || `Gofile error (${res.status}).`)
      }
      return Response.json({ ok: true, data: data.data }, { status: 200, headers: { 'Cache-Control': 'no-store' } })
    } catch (err) {
      return fail(504, 'timeout', err?.name === 'TimeoutError' ? 'Gofile upload took too long.' : err.message)
    }
  }

  // --- Bible API (zero-key) ---
  if (rawSlug === 'bible') {
    const passage = new URL(request.url).searchParams.get('passage') || new URL(request.url).searchParams.get('q') || 'John 3:16'
    try {
      const res = await fetch(`https://bible-api.com/${encodeURIComponent(passage)}`, {
        signal: AbortSignal.timeout(20000)
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) return fail(res.status, 'bible_error', data?.error || `Bible API error (${res.status}).`)
      return Response.json({ ok: true, data }, { status: 200, headers: { 'Cache-Control': 'no-store' } })
    } catch (err) {
      return fail(504, 'timeout', err?.name === 'TimeoutError' ? 'Bible API took too long.' : err.message)
    }
  }

  // --- TranscriptAPI v2 integration (yttranscript only) ---
  if (rawSlug === 'yttranscript') {
    if (!env.TRANSCRIPT_API_KEY) {
      return fail(503, 'not_configured', 'Add TRANSCRIPT_API_KEY in Cloudflare Pages environment variables.')
    }
    const urlObj = new URL(request.url)
    const videoUrl = urlObj.searchParams.get('url') || urlObj.searchParams.get('video_url') || ''
    if (!videoUrl) return fail(400, 'invalid_url', 'Please provide a YouTube video URL or 11-char ID.')

    const q = new URLSearchParams({
      video_url: videoUrl,
      format: 'text',
      include_timestamp: 'true',
      send_metadata: 'true'
    })

    try {
      const res = await fetch(`https://transcriptapi.com/api/v2/youtube/transcript?${q.toString()}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${env.TRANSCRIPT_API_KEY}`,
          'Accept': 'application/json'
        },
        signal: AbortSignal.timeout(45000)
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) {
        const msg = data?.detail?.message || data?.detail || `TranscriptAPI error (${res.status}).`
        return fail(res.status, data?.code || 'transcript_error', typeof msg === 'string' ? msg : JSON.stringify(msg))
      }
      return Response.json({
        ok: true,
        data: {
          title: data.metadata?.title || data.video_id || 'YouTube Transcript',
          author: data.metadata?.author_name || '',
          duration: data.lengthText || '',
          language: data.language || '',
          transcript: typeof data.transcript === 'string'
            ? data.transcript
            : Array.isArray(data.transcript)
              ? data.transcript.map((s) => (s.start !== undefined ? `[${Number(s.start).toFixed(1)}s] ${s.text}` : s.text)).join('\n')
              : '',
          thumbnail: data.metadata?.thumbnail_url || ''
        }
      }, { status: 200, headers: { 'Cache-Control': 'no-store' } })
    } catch (err) {
      return fail(504, 'timeout', err?.name === 'TimeoutError' ? 'TranscriptAPI took too long.' : err.message)
    }
  }

  if (!env.PAKI_API_KEY) {
    return fail(503, 'not_configured', 'The service is not set up yet.')
  }

  let body
  if (request.method === 'POST') {
    body = await request.text()
    if (body.length > 100000) return fail(413, 'too_large', 'That input is too large.')
  }

  try {
    const reqSearch = new URL(request.url).search
    const res = await fetch(`${UPSTREAM}/${upstreamSlug}${reqSearch}`, {
      method: request.method,
      headers: {
        'x-api-key': env.PAKI_API_KEY,
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
        'Accept': 'application/json, image/*, audio/*, video/*, text/plain, */*',
        ...(body ? { 'Content-Type': 'application/json' } : {})
      },
      body,
      signal: AbortSignal.timeout(45000)
    })

    const contentType = (res.headers.get('Content-Type') || '').toLowerCase()

    // Pass binary media directly through so /maker and /qr render properly
    if (contentType.startsWith('image/') || contentType.startsWith('audio/') || contentType.startsWith('video/')) {
      return new Response(res.body, {
        status: res.status,
        headers: { 'Content-Type': contentType, 'Cache-Control': 'no-store' }
      })
    }

    const text = await res.text()
    if (contentType.includes('application/json')) {
      return new Response(text, {
        status: res.status,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
      })
    }

    try {
      JSON.parse(text)
      return new Response(text, {
        status: res.status,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
      })
    } catch {
      if (!res.ok) {
        return fail(res.status, 'upstream_error', `Upstream (${rawSlug}) returned status ${res.status}.`)
      }
      return Response.json(
        { ok: true, result: text.slice(0, 8000) },
        { status: 200, headers: { 'Cache-Control': 'no-store' } }
      )
    }
  } catch (err) {
    return fail(504, 'timeout', err?.name === 'TimeoutError' ? 'The source took too long.' : `Request failed: ${err.message}`)
  }
}
