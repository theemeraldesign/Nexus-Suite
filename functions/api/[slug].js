// Cloudflare Pages Function: the only place the API key exists.
import { TOOLS } from '../../src/data/tools.js'

const UPSTREAM = 'https://api.pakidev.com/v1'
const BLOCKED = new Set(['curl'])
const EXTRA_ALLOWED = new Set(['tempmail/inbox', 'tempnumber/messages'])
const hits = new Map()
const fail = (status, code, message) => Response.json({ ok: false, error: { code, message } }, { status })

export async function onRequest({ request, env, params }) {
  const rawSlug = Array.isArray(params.slug) ? params.slug.join('/') : params.slug
  const tool = TOOLS.find((t) => t.slug === rawSlug)
  const isExtra = EXTRA_ALLOWED.has(rawSlug)

  if ((!tool && !isExtra) || BLOCKED.has(rawSlug)) {
    return fail(404, 'unavailable', 'This tool is not available.')
  }
  const method = tool ? tool.method.toUpperCase() : 'GET'
  if (request.method !== method && request.method !== 'GET' && request.method !== 'POST') {
    return fail(405, 'method', 'Method not allowed.')
  }
  // --- TranscriptAPI v2 integration (yttranscript & ytinfo) ---
  if (rawSlug === 'yttranscript' || rawSlug === 'ytinfo') {
    if (!env.TRANSCRIPT_API_KEY) {
      return fail(503, 'not_configured', 'Add TRANSCRIPT_API_KEY in Cloudflare Pages environment variables.')
    }
    const urlObj = new URL(request.url)
    const videoUrl = urlObj.searchParams.get('url') || urlObj.searchParams.get('video_url') || ''
    const channel = urlObj.searchParams.get('q') || urlObj.searchParams.get('channel') || ''

    let apiPath = ''
    if (rawSlug === 'yttranscript') {
      if (!videoUrl) return fail(400, 'invalid_url', 'Please provide a YouTube video URL or 11-char ID.')
      const params = new URLSearchParams({
        video_url: videoUrl,
        format: 'text',
        include_timestamp: 'true',
        send_metadata: 'true'
      })
      apiPath = `/youtube/transcript?${params.toString()}`
    } else {
      if (!channel) return fail(400, 'invalid_input', 'Please provide a YouTube channel @handle, URL, or ID.')
      const params = new URLSearchParams({ channel })
      apiPath = `/youtube/channel/info?${params.toString()}`
    }

    try {
      const res = await fetch(`https://transcriptapi.com/api/v2${apiPath}`, {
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
      if (rawSlug === 'yttranscript') {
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
      }
      return Response.json({ ok: true, data }, { status: 200, headers: { 'Cache-Control': 'no-store' } })
    } catch (err) {
      return fail(504, 'timeout', err?.name === 'TimeoutError' ? 'TranscriptAPI took too long.' : err.message)
    }
  }

  if (!env.PAKI_API_KEY) {
    return fail(503, 'not_configured', 'The service is not set up yet.')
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

  let body
  if (request.method === 'POST') {
    body = await request.text()
    if (body.length > 100000) return fail(413, 'too_large', 'That input is too large.')
  }

  try {
    const reqSearch = new URL(request.url).search
    const res = await fetch(`${UPSTREAM}/${rawSlug}${reqSearch}`, {
      method: request.method,
      headers: {
        'x-api-key': env.PAKI_API_KEY,
        'Accept': 'application/json, text/plain, */*',
        ...(body ? { 'Content-Type': 'application/json' } : {})
      },
      body,
      signal: AbortSignal.timeout(45000)
    })

    const contentType = res.headers.get('Content-Type') || ''
    const text = await res.text()

    // Always return valid JSON when possible so the frontend never crashes with "unreadable"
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
