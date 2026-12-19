// Adds link-preview (Open Graph / Twitter) tags to every HTML page, per tool.
// The app is a single-page app, so scrapers (WhatsApp, X, Telegram...) only see the raw HTML.
import { TOOLS } from '../src/data/tools.js'

const SITE_TITLE = 'Nexus Suite: paste a link, get the right tool'
const SITE_DESC = 'Paste a link, a number or a word and Nexus Suite opens the right tool. Downloaders, AI, converters, live sports and search. No account, no watermarks.'
const SKIP = /^\/(api|og|assets)(\/|$)/

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

function describe(pathname, origin) {
  const clean = (pathname || '/').replace(/\/+$/, '') || '/'
  const tool = clean === '/' ? null : TOOLS.find((t) => t.slug === clean.slice(1))
  if (!tool) {
    return { title: SITE_TITLE, desc: SITE_DESC, image: `${origin}/og/site.png`, url: `${origin}${clean === '/home' ? '/' : clean}` }
  }
  const name = tool.name.replace(/\s*\(alias\)\s*/i, '').trim()
  const blurb = tool.blurb.replace(/\s*\([^)]*\)(\.?)\s*$/, '$1').trim()
  return {
    title: `${name} | Nexus Suite`,
    desc: `${blurb} Free, no account needed.`,
    image: `${origin}/og/${tool.slug.replace(/[^a-z0-9_-]/gi, '_')}.png`,
    url: `${origin}/${tool.slug}`
  }
}

export async function onRequest({ request, next }) {
  const res = await next()
  if (request.method !== 'GET' && request.method !== 'HEAD') return res

  const url = new URL(request.url)
  if (SKIP.test(url.pathname)) return res
  if (!(res.headers.get('content-type') || '').includes('text/html')) return res

  const m = describe(url.pathname, url.origin)
  const tags = [
    `<meta name="description" content="${esc(m.desc)}" />`,
    `<link rel="canonical" href="${esc(m.url)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="Nexus Suite" />`,
    `<meta property="og:title" content="${esc(m.title)}" />`,
    `<meta property="og:description" content="${esc(m.desc)}" />`,
    `<meta property="og:url" content="${esc(m.url)}" />`,
    `<meta property="og:image" content="${esc(m.image)}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${esc(m.title)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(m.title)}" />`,
    `<meta name="twitter:description" content="${esc(m.desc)}" />`,
    `<meta name="twitter:image" content="${esc(m.image)}" />`
  ].join('\n    ')

  return new HTMLRewriter()
    .on('meta[name="description"]', { element: (e) => e.remove() })
    .on('meta[property^="og:"]', { element: (e) => e.remove() })
    .on('meta[name^="twitter:"]', { element: (e) => e.remove() })
    .on('link[rel="canonical"]', { element: (e) => e.remove() })
    .on('title', { element: (e) => e.setInnerContent(m.title) })
    .on('head', { element: (e) => e.append('\n    ' + tags + '\n  ', { html: true }) })
    .transform(res)
}
