// Cloudflare Pages Function: the only place the API key exists.
import { TOOLS } from '../../src/data/tools.js'

const UPSTREAM = 'https://api.pakidev.com/v1'
const BLOCKED = new Set(['curl']) // open request runner: unsafe to expose publicly
const hits = new Map() // best-effort limit, per server instance
const fail = (status, code, message) => Response.json({ ok: false, error: { code, message } }, { status })

export async function onRequest({ request, env, params }) {
  const tool = TOOLS.find((t) => t.slug === params.slug)
  if (!tool || BLOCKED.has(tool.slug)) return fail(404, 'unavailable', 'This tool is not available.')
  if (request.method !== tool.method.toUpperCase()) return fail(405, 'method', 'Method not allowed.')
  if (!env.PAKI_API_KEY) return fail(503, 'not_configured', 'The service is not set up yet.')
  const origin = request.headers.get('Origin')
  if (origin && origin !== new URL(request.url).origin) return fail(403, 'origin', 'Not allowed.')

  const ip = request.headers.get('CF-Connecting-IP') || 'local'
  const now = Date.now()
  const recent = (hits.get(ip) || []).filter((t) => now - t < 60000)
  if (recent.length >= 15) return fail(429, 'rate_limited', 'Too many requests.')
  if (hits.size > 5000) hits.clear()
  hits.set(ip, [...recent, now])

  let body
  if (tool.method === 'post') {
    body = await request.text()
    if (body.length > 100000) return fail(413, 'too_large', 'That input is too large.')
  }
  try {
    const res = await fetch(`${UPSTREAM}/${tool.slug}${new URL(request.url).search}`, {
      method: request.method,
      headers: { 'x-api-key': env.PAKI_API_KEY, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body,
      signal: AbortSignal.timeout(30000)
    })
    const type = res.headers.get('Content-Type') || 'application/json'
    return new Response(res.body, { status: res.status, headers: { 'Content-Type': type, 'Cache-Control': 'no-store' } })
  } catch {
    return fail(504, 'timeout', 'The source took too long.')
  }
}
