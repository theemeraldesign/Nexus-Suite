// Cloudflare Pages Function: the only place API keys exist.
import { TOOLS } from '../../src/data/tools.js'

const UPSTREAM = 'https://api.pakidev.com/v1'
const BLOCKED = new Set(['curl'])
const EXTRA_ALLOWED = new Set(['tempmail/inbox', 'tempnumber/messages', 'randomknowledge', 'removebg', 'gofile', 'bible'])
const hits = new Map()
const fail = (status, code, message) => Response.json({ ok: false, error: { code, message } }, { status })

export async function onRequest({ request, env, params }) {
  const rawSlug = Array.isArray(params.slug) ? params.slug.join('/') : params.slug
  const tool = TOOLS.find((t) => t.slug === rawSlug)
  const upstreamSlug = tool?.endpoint || rawSlug
  const isExtra = EXTRA_ALLOWED.has(rawSlug)

  if ((!tool && !isExtra) || BLOCKED.has(rawSlug)) {
    return fail(404, 'unavailable', 'This tool is not available.')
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
