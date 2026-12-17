export async function onRequestGet({ request }) {
  const reqUrl = new URL(request.url)
  const target = reqUrl.searchParams.get('url')

  if (!target || !/^https?:\/\//i.test(target)) {
    return new Response('Missing or invalid url parameter', { status: 400 })
  }

  const upstreamHeaders = new Headers()
  const range = request.headers.get('Range')
  if (range) upstreamHeaders.set('Range', range)
  upstreamHeaders.set(
    'User-Agent',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36'
  )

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
    for (const h of ['content-type', 'content-length', 'content-range', 'accept-ranges', 'cache-control']) {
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
