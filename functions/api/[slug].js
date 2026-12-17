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
