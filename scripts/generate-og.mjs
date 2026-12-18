// Renders link-preview PNGs (1200x630) at build time: public/og/site.png and public/og/<slug>.png
// Never fails the build: if anything goes wrong it logs a warning and exits 0.
import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const FONT_DIR = path.join(root, 'scripts', 'fonts')
const OUT = path.join(root, 'public', 'og')

const BG = '#060608', LIME = '#d9ff3f', CRYO = '#38bdf8', ASH = '#a1a1aa', HIGH = '#fafafa', PANEL = '#12121a'
const HEAD = "font-family=\"Plus Jakarta Sans\" font-weight=\"800\""
const BODY = "font-family=\"Inter\""

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

async function main() {
  const { Resvg } = await import('@resvg/resvg-js')
  const { TOOLS, CATEGORIES } = await import('../src/data/tools.js')
  const opts = {
    font: {
      fontFiles: ['PlusJakartaSans_800ExtraBold.ttf', 'Inter_500Medium.ttf', 'Inter_400Regular.ttf'].map((f) => path.join(FONT_DIR, f)),
      loadSystemFonts: false,
      defaultFontFamily: 'Inter'
    }
  }

  const measure = (text, size, ls = 0) => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="3000" height="400"><text x="10" y="200" ${HEAD} font-size="${size}" letter-spacing="${ls}">${esc(text)}</text></svg>`
    const box = new Resvg(svg, opts).getBBox()
    return box ? box.width : text.length * size * 0.6
  }

  const fitTitle = (title, maxW, maxSize) => {
    const sizeFor = (lines) => Math.min(maxSize, ...lines.map((l) => (maxSize * maxW) / Math.max(1, measure(l, maxSize, -maxSize * 0.03))))
    const one = [title]
    const s1 = sizeFor(one)
    if (s1 >= 68 || !title.includes(' ')) return { lines: one, size: Math.floor(s1) }
    const words = title.split(' ')
    let best = null
    for (let i = 1; i < words.length; i++) {
      const lines = [words.slice(0, i).join(' '), words.slice(i).join(' ')]
      const s = sizeFor(lines)
      if (!best || s > best.s) best = { lines, s }
    }
    const size = Math.min(best.s, 84)
    return size > s1 ? { lines: best.lines, size: Math.floor(size) } : { lines: one, size: Math.floor(s1) }
  }

  const wrap = (text, max, maxLines) => {
    const words = text.split(' ')
    const lines = []
    let cur = ''
    for (const w of words) {
      if ((cur + ' ' + w).trim().length > max && cur) { lines.push(cur); cur = w } else cur = (cur + ' ' + w).trim()
    }
    if (cur) lines.push(cur)
    if (lines.length > maxLines) {
      const kept = lines.slice(0, maxLines)
      kept[maxLines - 1] = kept[maxLines - 1].replace(/[.,;:]?$/, '') + '…'
      return kept
    }
    return lines
  }

  const frame = (inner, id) => `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
<defs><pattern id="d${id}" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.2" fill="#ffffff" fill-opacity="0.05"/></pattern></defs>
<rect width="1200" height="630" fill="${BG}"/><rect width="1200" height="630" fill="url(#d${id})"/>
<rect x="72" y="56" width="60" height="60" rx="18" fill="#0a0a0c" stroke="${LIME}" stroke-width="2"/>
<path d="M102 70 Q105 83 118 86 Q105 89 102 102 Q99 89 86 86 Q99 83 102 70 Z" fill="${LIME}"/>
<path d="M102 79 Q103.5 84.5 109 86 Q103.5 87.5 102 93 Q100.5 87.5 95 86 Q100.5 84.5 102 79 Z" fill="#0a0a0c"/>
<text x="152" y="97" ${HEAD} font-size="30" fill="${HIGH}" letter-spacing="-0.5">Nexus Suite</text>
${inner}</svg>`

  const domain = (t) => `<text x="72" y="572" ${BODY} font-size="24" fill="${ASH}">${esc(t)}</text>`

  const stroke = `fill="none" stroke="${LIME}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"`
  const tile = (x, y, hot = false) => `<rect x="${x}" y="${y}" width="120" height="120" rx="30" fill="${hot ? LIME : PANEL}" ${hot ? '' : 'stroke="#ffffff" stroke-opacity="0.12"'}/>`

  const siteCard = () => {
    const lines = ['Every digital', 'tool you need.', 'One fast space.']
    const maxW = 610
    const size = Math.floor(Math.min(90, ...lines.map((l) => (90 * maxW) / measure(l, 90, -2.7))))
    const ls = -(size * 0.03).toFixed(1)
    const y0 = 360 - size * 0.55
    const text = lines.map((l, i) => `<text x="72" y="${Math.round(y0 + i * size * 1.08)}" ${HEAD} font-size="${size}" fill="${i === 2 ? LIME : HIGH}" letter-spacing="${ls}">${l}</text>`).join('')
    const grid = [[730,146],[864,146],[998,146],[730,280],[998,280],[730,414],[864,414],[998,414]].map(([x, y]) => tile(x, y)).join('') + tile(864, 280, true)
    const icons = `<g ${stroke}>
<g transform="translate(730,146)"><line x1="60" y1="36" x2="60" y2="74"/><polyline points="44,60 60,76 76,60"/><line x1="42" y1="88" x2="78" y2="88"/></g>
<g transform="translate(864,146)"><path d="M48 38 L82 60 L48 82 Z"/></g>
<g transform="translate(998,146)"><rect x="38" y="38" width="44" height="32" rx="9"/><path d="M52 70 L52 84 L66 70"/></g>
<g transform="translate(730,280)"><rect x="40" y="40" width="16" height="16" rx="3"/><rect x="64" y="40" width="16" height="16" rx="3"/><rect x="40" y="64" width="16" height="16" rx="3"/><line x1="68" y1="72" x2="80" y2="72"/><line x1="72" y1="64" x2="72" y2="80"/></g>
<g transform="translate(998,280)"><line x1="38" y1="54" x2="38" y2="66"/><line x1="49" y1="44" x2="49" y2="76"/><line x1="60" y1="34" x2="60" y2="86"/><line x1="71" y1="46" x2="71" y2="74"/><line x1="82" y1="54" x2="82" y2="66"/></g>
<g transform="translate(730,414)"><rect x="36" y="40" width="48" height="40" rx="8"/><circle cx="50" cy="54" r="4"/><polyline points="38,76 54,62 66,72 84,56"/></g>
<g transform="translate(864,414)"><circle cx="55" cy="55" r="16"/><line x1="67" y1="67" x2="84" y2="84"/></g>
<g transform="translate(998,414)"><polyline points="52,42 36,60 52,78"/><polyline points="68,42 84,60 68,78"/></g></g>
<path d="M924 316 Q928 336 948 340 Q928 344 924 364 Q920 344 900 340 Q920 336 924 316 Z" fill="${BG}"/>`
    return frame(text + domain('nexussuite.cc.cd') + grid + icons, 's')
  }

  const KIND = {
    video: { btn: 'Get video', file: 'video.mp4', sub: 'Ready to save' },
    image: { btn: 'Get image', file: 'image.png', sub: 'Ready to download' },
    audio: { btn: 'Get audio', file: 'track.mp3', sub: 'Ready to play' },
    links: { btn: 'Get links', file: 'direct-link', sub: 'Ready to open' },
    text: { btn: 'Get text', file: 'result.txt', sub: 'Ready to copy' },
    json: { btn: 'Run tool', file: 'result.json', sub: 'Clean output' }
  }

  const thumb = (kind) => {
    const c = `fill="none" stroke="${LIME}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"`
    if (kind === 'video') return `<path d="M0 -14 L22 0 L0 14 Z" fill="${LIME}"/>`
    if (kind === 'image') return `<g ${c}><circle cx="-10" cy="-8" r="4"/><polyline points="-22,16 -6,2 4,10 22,-4"/></g>`
    if (kind === 'audio') return `<g ${c}><line x1="-18" y1="-4" x2="-18" y2="4"/><line x1="-9" y1="-12" x2="-9" y2="12"/><line x1="0" y1="-18" x2="0" y2="18"/><line x1="9" y1="-10" x2="9" y2="10"/><line x1="18" y1="-4" x2="18" y2="4"/></g>`
    if (kind === 'links') return `<g ${c}><line x1="-14" y1="14" x2="14" y2="-14"/><polyline points="-2,-14 14,-14 14,2"/></g>`
    if (kind === 'text') return `<g ${c}><line x1="-18" y1="-12" x2="18" y2="-12"/><line x1="-18" y1="0" x2="18" y2="0"/><line x1="-18" y1="12" x2="4" y2="12"/></g>`
    return `<g ${c}><polyline points="-6,-16 -16,0 -6,16"/><polyline points="6,-16 16,0 6,16"/></g>`
  }

  const toolCard = (t) => {
    const name = t.name.replace(/\s*\(alias\)\s*/i, '').trim()
    const cat = (CATEGORIES.find((c) => c.id === t.category) || {}).label || ''
    const k = KIND[t.kind] || KIND.json
    const field = t.fields.find((f) => f.req) || t.fields[0]
    let ph = field ? field.ph.split(' | ')[0] : ''
    if (ph.length > 26) ph = ph.slice(0, 25).replace(/…$/, '') + '…'

    const { lines, size } = fitTitle(name, 600, 96)
    const descLines = wrap(t.blurb.replace(/\s*\([^)]*\)\s*$/, ''), 34, 2)
    const titleH = size * 1.06 * lines.length
    const descH = descLines.length * 44
    const total = 28 + 30 + titleH + 22 + descH
    const top = 330 - total / 2
    const kickerY = Math.round(top + 26)
    const titleY0 = Math.round(kickerY + 30 + size * 0.86)
    const descY0 = Math.round(titleY0 + (lines.length - 1) * size * 1.06 + 22 + 32)
    const left =
      `<text x="72" y="${kickerY}" ${BODY} font-size="28" font-weight="500" fill="${CRYO}">${esc(cat)}</text>` +
      lines.map((l, i) => `<text x="72" y="${Math.round(titleY0 + i * size * 1.06)}" ${HEAD} font-size="${size}" fill="${HIGH}" letter-spacing="${-(size * 0.03).toFixed(1)}">${esc(l)}</text>`).join('') +
      descLines.map((l, i) => `<text x="72" y="${descY0 + i * 44}" ${BODY} font-size="32" fill="${ASH}">${esc(l)}</text>`).join('')

    const hasField = !!field
    const h = hasField ? 388 : 270
    const cy = 146 + (388 - h) / 2
    let y = cy + 58
    let card = `<rect x="700" y="${cy}" width="428" height="${h}" rx="32" fill="#0c0c10" stroke="#ffffff" stroke-opacity="0.12"/>`
    if (hasField) {
      card += `<text x="732" y="${y}" ${BODY} font-size="22" fill="${ASH}">${esc(field.label.slice(0, 30))}</text>`
      card += `<rect x="732" y="${y + 20}" width="364" height="64" rx="16" fill="${PANEL}" stroke="#ffffff" stroke-opacity="0.12"/>`
      card += `<text x="752" y="${y + 60}" ${BODY} font-size="22" fill="#6b6b76">${esc(ph)}</text>`
      y += 104
    }
    card += `<rect x="732" y="${y}" width="364" height="64" rx="16" fill="${LIME}"/>`
    card += `<text x="914" y="${y + 41}" text-anchor="middle" ${BODY} font-size="26" font-weight="500" fill="#0a0a0c">${esc(k.btn)}</text>`
    y += 96
    card += `<line x1="732" y1="${y}" x2="1096" y2="${y}" stroke="#ffffff" stroke-opacity="0.1"/>`
    y += 24
    card += `<rect x="732" y="${y}" width="80" height="64" rx="14" fill="#1a1a24"/><g transform="translate(772,${y + 32})">${thumb(t.kind)}</g>`
    card += `<text x="832" y="${y + 28}" ${BODY} font-size="24" font-weight="500" fill="${HIGH}">${esc(k.file)}</text>`
    card += `<text x="832" y="${y + 58}" ${BODY} font-size="20" fill="${ASH}">${esc(k.sub)}</text>`
    card += `<circle cx="1070" cy="${y + 32}" r="16" fill="none" stroke="${LIME}" stroke-width="3"/><polyline points="1062,${y + 32} 1068,${y + 38} 1079,${y + 26}" fill="none" stroke="${LIME}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`
    return frame(left + domain('nexussuite.cc.cd/' + t.slug) + card, 't')
  }

  const render = (svg) => new Resvg(svg, { ...opts, fitTo: { mode: 'width', value: 1200 } }).render().asPng()

  mkdirSync(OUT, { recursive: true })
  writeFileSync(path.join(OUT, 'site.png'), render(siteCard()))
  let n = 1
  for (const t of TOOLS) {
    const file = t.slug.replace(/[^a-z0-9_-]/gi, '_') + '.png'
    writeFileSync(path.join(OUT, file), render(toolCard(t)))
    n++
  }
  console.log(`[og] generated ${n} link-preview images in public/og`)
}

main().catch((err) => {
  console.warn('[og] skipped, link preview images were not generated:', err && err.message ? err.message : err)
})
