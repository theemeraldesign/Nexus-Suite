// Renders link-preview PNGs (1200x630) at build time: public/og/site.png and public/og/<slug>.png
// Never fails the build: if anything goes wrong it logs a warning and exits 0.
import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const FONT_DIR = path.join(root, 'scripts', 'fonts')
const OUT = path.join(root, 'public', 'og')

const BG = '#ffffff', INK = '#0a0a0a', LIME = '#d9ff3f', ASH = '#666666', HIGH = '#0a0a0a', PANEL = '#f5f5f5', LINE = '#e5e5e5', FAINT = '#6f6f6f'
const HEAD = "font-family=\"Onest\" font-weight=\"700\""
const BODY = "font-family=\"Onest\""

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

async function main() {
  const { Resvg } = await import('@resvg/resvg-js')
  const { TOOLS, CATEGORIES } = await import('../src/data/tools.js')
  const opts = {
    font: {
      fontFiles: ['Onest_700Bold.ttf', 'Onest_600SemiBold.ttf', 'Onest_500Medium.ttf', 'Onest_400Regular.ttf'].map((f) => path.join(FONT_DIR, f)),
      loadSystemFonts: false,
      defaultFontFamily: 'Onest'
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

  const frame = (inner) => `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
<rect width="1200" height="630" fill="${BG}"/>
<rect x="72" y="56" width="60" height="60" rx="19" fill="${INK}"/>
<path d="M102 70 Q105 83 118 86 Q105 89 102 102 Q99 89 86 86 Q99 83 102 70 Z" fill="${LIME}"/>
<path d="M102 79 Q103.5 84.5 109 86 Q103.5 87.5 102 93 Q100.5 87.5 95 86 Q100.5 84.5 102 79 Z" fill="${INK}"/>
<text x="152" y="97" ${BODY} font-weight="600" font-size="30" fill="${HIGH}" letter-spacing="-0.6">Nexus Suite</text>
${inner}</svg>`

  const domain = (t) => `<text x="72" y="572" ${BODY} font-size="24" fill="${ASH}">${esc(t)}</text>`

  const siteCard = () => {
    const lines = ['Paste a link.', 'We pick the tool.']
    const size = Math.floor(Math.min(104, ...lines.map((l) => (104 * 1040) / measure(l, 104, -3.1))))
    const ls = -(size * 0.03).toFixed(1)
    const text = lines.map((l, i) => `<text x="72" y="${Math.round(262 + i * size * 1.02)}" ${HEAD} font-size="${size}" fill="${HIGH}" letter-spacing="${ls}">${l}</text>`).join('')
    const pill = `<rect x="72" y="436" width="700" height="88" rx="44" fill="${PANEL}" stroke="${LINE}" stroke-width="2"/>
<g fill="none" stroke="${FAINT}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M118 478 l10 -10 a8 8 0 0 1 11 11 l-4 4"/><path d="M134 482 l-10 10 a8 8 0 0 1 -11 -11 l4 -4"/></g>
<text x="162" y="490" ${BODY} font-size="30" fill="${HIGH}">tiktok.com/@user/video/72…</text>
<circle cx="722" cy="480" r="32" fill="${INK}"/>
<g fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><line x1="708" y1="480" x2="736" y2="480"/><polyline points="724,468 736,480 724,492"/></g>`
    const chip = `<rect x="808" y="446" width="262" height="68" rx="34" fill="${LIME}" stroke="${INK}" stroke-opacity="0.18" stroke-width="2"/>
<polyline points="836,480 846,490 862,470" fill="none" stroke="${INK}" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>
<text x="880" y="489" ${BODY} font-weight="600" font-size="27" fill="${INK}">TikTok saver</text>`
    return frame(text + pill + chip + domain('nexussuite.cc.cd'))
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
    const c = `fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"`
    if (kind === 'video') return `<path d="M0 -14 L22 0 L0 14 Z" fill="${INK}"/>`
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
    const descLines = wrap(t.blurb.replace(/\s*\([^)]*\)(\.?)\s*$/, '$1'), 34, 2)
    const titleH = size * 1.06 * lines.length
    const descH = descLines.length * 44
    const total = 28 + 30 + titleH + 22 + descH
    const top = 330 - total / 2
    const kickerY = Math.round(top + 26)
    const titleY0 = Math.round(kickerY + 30 + size * 0.86)
    const descY0 = Math.round(titleY0 + (lines.length - 1) * size * 1.06 + 22 + 32)
    const left =
      `<text x="72" y="${kickerY}" ${BODY} font-size="28" font-weight="500" fill="${ASH}">${esc(cat)}</text>` +
      lines.map((l, i) => `<text x="72" y="${Math.round(titleY0 + i * size * 1.06)}" ${HEAD} font-size="${size}" fill="${HIGH}" letter-spacing="${-(size * 0.03).toFixed(1)}">${esc(l)}</text>`).join('') +
      descLines.map((l, i) => `<text x="72" y="${descY0 + i * 44}" ${BODY} font-size="32" fill="${ASH}">${esc(l)}</text>`).join('')

    const hasField = !!field
    const h = hasField ? 388 : 270
    const cy = 146 + (388 - h) / 2
    let y = cy + 58
    let card = `<rect x="700" y="${cy}" width="428" height="${h}" rx="32" fill="#ffffff" stroke="${LINE}" stroke-width="2"/>`
    if (hasField) {
      card += `<text x="732" y="${y}" ${BODY} font-size="22" fill="${ASH}">${esc(field.label.slice(0, 30))}</text>`
      card += `<rect x="732" y="${y + 20}" width="364" height="64" rx="16" fill="${PANEL}" stroke="${LINE}" stroke-width="2"/>`
      card += `<text x="752" y="${y + 60}" ${BODY} font-size="22" fill="${FAINT}">${esc(ph)}</text>`
      y += 104
    }
    card += `<rect x="732" y="${y}" width="364" height="64" rx="32" fill="${INK}"/>`
    card += `<text x="914" y="${y + 41}" text-anchor="middle" ${BODY} font-size="26" font-weight="600" fill="#ffffff">${esc(k.btn)}</text>`
    y += 96
    card += `<line x1="732" y1="${y}" x2="1096" y2="${y}" stroke="${LINE}" stroke-width="2"/>`
    y += 24
    card += `<rect x="732" y="${y}" width="80" height="64" rx="14" fill="#ebebeb"/><g transform="translate(772,${y + 32})">${thumb(t.kind)}</g>`
    card += `<text x="832" y="${y + 28}" ${BODY} font-size="24" font-weight="600" fill="${HIGH}">${esc(k.file)}</text>`
    card += `<text x="832" y="${y + 58}" ${BODY} font-size="20" fill="${ASH}">${esc(k.sub)}</text>`
    card += `<circle cx="1070" cy="${y + 32}" r="17" fill="${LIME}" stroke="${INK}" stroke-opacity="0.2" stroke-width="2"/><polyline points="1062,${y + 32} 1068,${y + 38} 1079,${y + 26}" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>`
    return frame(left + domain('nexussuite.cc.cd/' + t.slug) + card)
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
