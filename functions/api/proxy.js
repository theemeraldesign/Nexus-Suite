export async function onRequestGet({ request }) {
  const reqUrl = new URL(request.url)
  const target = (reqUrl.searchParams.get('url') || '').replace(/\\+$/, '').trim()

  if (!target || !/^https?:\/\//i.test(target)) {
    return new Response('Missing or invalid url parameter', { status: 400 })
  }

  let parsed
  try {
    parsed = new URL(target)
  } catch {
    return new Response('Invalid URL', { status: 400 })
  }

  const upstreamHeaders = new Headers()
  const range = request.headers.get('Range')
  if (range) upstreamHeaders.set('Range', range)
  upstreamHeaders.set(
    'User-Agent',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36'
  )
  upstreamHeaders.set('Accept', '*/*')
  upstreamHeaders.set('Accept-Language', 'en-US,en;q=0.9')

  // Host-specific Referer so CDNs like video.twimg.com / tiktokcdn allow playback
  const host = parsed.hostname.toLowerCase()
  if (host.includes('twimg.com') || host.includes('twitter.com') || host.includes('x.com')) {
    upstreamHeaders.set('Referer', 'https://x.com/')
    upstreamHeaders.set('Origin', 'https://x.com')
  } else if (host.includes('tiktok')) {
    upstreamHeaders.set('Referer', 'https://www.tiktok.com/')
  } else if (host.includes('instagram') || host.includes('cdninstagram') || host.includes('fbcdn')) {
    upstreamHeaders.set('Referer', 'https://www.instagram.com/')
  } else {
    upstreamHeaders.set('Referer', `${parsed.protocol}//${parsed.host}/`)
  }

  try {
    const upstream = await fetch(target, {
      method: 'GET',
      headers: upstreamHeaders,
      redirect: 'follow'
    })

    if (!upstream.ok && upstream.status !== 206) {
      return new Response(`Upstream error: ${upstream.status}`, { status: upstream.status })
    }

    const resHeaders = new Headers()
    for (const h of ['content-type', 'content-length', 'content-range', 'cache-control']) {
      const val = upstream.headers.get(h)
      if (val) resHeaders.set(h, val)
    }
    resHeaders.set('Access-Control-Allow-Origin', '*')
    resHeaders.set('Accept-Ranges', 'bytes')

    const dlName = reqUrl.searchParams.get('download')
    if (dlName) {
      resHeaders.set('Content-Disposition', `attachment; filename="${dlName.replace(/"/g, '')}"`)
    }

    return new Response(upstream.body, {
      status: upstream.status,
      headers: resHeaders
    })
  } catch (err) {
    return new Response(`Proxy failed: ${err.message}`, { status: 502 })
  }
}
