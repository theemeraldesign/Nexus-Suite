import {
  RiDownloadLine, RiFileCopyLine, RiExternalLinkLine,
  RiPlayCircleFill, RiVolumeUpLine, RiImageLine, RiFileTextLine
} from 'react-icons/ri'
import { download, copy, fileName } from '../services/engine.js'
import { toast } from '../lib/bus.js'

const isVideoUrl = (u) => typeof u === 'string' && /\.(mp4|webm|mov|m3u8)(\?|$)/i.test(u)
const isAudioUrl = (u) => typeof u === 'string' && /\.(mp3|wav|m4a|ogg|flac)(\?|$)/i.test(u)
const isImageUrl = (u) => typeof u === 'string' && /\.(jpg|jpeg|png|webp|gif|svg)(\?|$)/i.test(u)
const isHttpUrl = (u) => typeof u === 'string' && /^https?:\/\/\S+$/i.test(u)

function labelize(key) {
  return String(key)
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/^./, (c) => c.toUpperCase())
}

function collectMedia(data) {
  const videos = []
  const audios = []
  const images = []
  const links = []
  const seen = new Set()

  const push = (url, label) => {
    if (!isHttpUrl(url) || seen.has(url)) return
    seen.add(url)
    if (isVideoUrl(url)) videos.push({ url, label })
    else if (isAudioUrl(url)) audios.push({ url, label })
    else if (isImageUrl(url)) images.push({ url, label })
    else links.push({ url, label })
  }

  const walk = (node, key = '') => {
    if (!node) return
    if (typeof node === 'string') {
      if (isHttpUrl(node)) push(node, labelize(key || 'File'))
      return
    }
    if (Array.isArray(node)) {
      node.forEach((item, idx) => {
        if (item && typeof item === 'object') {
          const itemLabel = item.quality || item.resolution || item.format || item.label || item.title || item.type || `${labelize(key || 'Option')} ${idx + 1}`
          const targetUrl = item.url || item.download_url || item.link || item.src
          if (isHttpUrl(targetUrl)) {
            if (item.type === 'video' || isVideoUrl(targetUrl)) {
              if (!seen.has(targetUrl)) { seen.add(targetUrl); videos.push({ url: targetUrl, label: itemLabel }) }
            } else if (item.type === 'audio' || isAudioUrl(targetUrl)) {
              if (!seen.has(targetUrl)) { seen.add(targetUrl); audios.push({ url: targetUrl, label: itemLabel }) }
            } else if (item.type === 'image' || isImageUrl(targetUrl)) {
              if (!seen.has(targetUrl)) { seen.add(targetUrl); images.push({ url: targetUrl, label: itemLabel }) }
            } else {
              push(targetUrl, itemLabel)
            }
          } else {
            walk(item, itemLabel)
          }
        } else {
          walk(item, key)
        }
      })
      return
    }
    if (typeof node === 'object') {
      Object.entries(node).forEach(([k, v]) => {
        if (['thumb', 'thumbnail', 'poster', 'cover', 'avatar'].includes(k.toLowerCase()) && isHttpUrl(v)) {
          push(v, labelize(k))
        } else {
          walk(v, k)
        }
      })
    }
  }

  walk(data)
  return { videos, audios, images, links }
}

function downloadText(content, filename) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  download(url, filename)
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

export default function ResultView({ tool, data }) {
  const payload = data && typeof data === 'object' ? data : { result: String(data ?? '') }
  const { videos, audios, images, links } = collectMedia(payload)

  const title = payload.title || payload.name || payload.song || payload.track || ''
  const author = payload.author || payload.creator || payload.artist || payload.channel || payload.uploader || ''
  const duration = payload.duration || payload.length || ''
  const description = payload.description || payload.caption || payload.summary || ''
  const mainText = payload.text || payload.translated || payload.lyrics || payload.transcript || payload.answer || (typeof payload.result === 'string' ? payload.result : '')

  const poster = images.find((i) => /thumb|poster|cover/i.test(i.label))?.url || images[0]?.url
  const primaryVideo = videos[0]?.url || (tool.kind === 'video' && links[0]?.url)
  const primaryAudio = audios[0]?.url || (tool.kind === 'audio' && links[0]?.url)

  const metaEntries = Object.entries(payload).filter(([k, v]) => {
    if (v === null || v === undefined || v === '') return false
    if (typeof v === 'object') return false
    if (isHttpUrl(v)) return false
    if (['title', 'name', 'song', 'track', 'author', 'creator', 'artist', 'channel', 'uploader', 'duration', 'length', 'description', 'caption', 'summary', 'text', 'translated', 'lyrics', 'transcript', 'answer', 'result', 'ok'].includes(k)) return false
    return true
  })

  const arrayItems = Object.entries(payload).find(([, v]) => Array.isArray(v) && v.length > 0 && typeof v[0] === 'object')

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      {/* Header metadata */}
      {(title || author || duration || description) && (
        <div style={{ display: 'grid', gap: 8 }}>
          {title && <h3 style={{ fontSize: 20, fontWeight: 700, color: '#f5f5f7', lineHeight: 1.3 }}>{title}</h3>}
          {(author || duration) && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, fontSize: 13, color: '#a1a1aa' }}>
              {author && <span>By <strong style={{ color: '#e4e4e7' }}>{author}</strong></span>}
              {duration && <span className="tag">{duration}</span>}
            </div>
          )}
          {description && <p style={{ fontSize: 13.5, color: '#b4b4bc', lineHeight: 1.6 }}>{String(description).slice(0, 420)}</p>}
        </div>
      )}

      {/* Video Player */}
      {primaryVideo && (
        <div style={{ display: 'grid', gap: 12 }}>
          <div style={{ borderRadius: 16, overflow: 'hidden', background: '#09090b', border: '1px solid rgba(255,255,255,0.08)' }}>
            <video
              controls
              playsInline
              poster={poster}
              src={primaryVideo}
              style={{ width: '100%', maxHeight: 460, display: 'block', background: '#000' }}
            />
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <button
              className="btn btn-primary"
              onClick={() => download(primaryVideo, fileName(primaryVideo, `${tool.slug}.mp4`))}
            >
              <RiDownloadLine /> Download Video
            </button>
            {videos.slice(1).map((v, i) => (
              <button
                key={v.url}
                className="btn btn-ghost"
                onClick={() => download(v.url, fileName(v.url, `${tool.slug}-${i + 2}.mp4`))}
              >
                <RiPlayCircleFill /> {v.label || `Option ${i + 2}`}
              </button>
            ))}
            <button
              className="btn btn-quiet"
              onClick={async () => {
                const ok = await copy(primaryVideo)
                toast(ok ? 'Video link copied' : 'Copy blocked', ok ? 'ok' : 'bad')
              }}
            >
              <RiFileCopyLine /> Copy Link
            </button>
          </div>
        </div>
      )}

      {/* Audio Player */}
      {(primaryAudio || audios.length > 0) && (
        <div style={{ display: 'grid', gap: 12, padding: 16, borderRadius: 16, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#D9FF3F', fontWeight: 600 }}>
            <RiVolumeUpLine /> Audio Ready
          </div>
          <audio controls src={primaryAudio || audios[0].url} style={{ width: '100%' }} />
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            {(audios.length > 0 ? audios : [{ url: primaryAudio, label: 'Download Audio (MP3)' }]).map((a, i) => (
              <button
                key={a.url}
                className={i === 0 ? 'btn btn-primary' : 'btn btn-ghost'}
                onClick={() => download(a.url, fileName(a.url, `${tool.slug}.mp3`))}
              >
                <RiDownloadLine /> {a.label || 'Download Audio'}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Image Gallery */}
      {images.length > 0 && !primaryVideo && (
        <div style={{ display: 'grid', gap: 12 }}>
          <div style={{ display: 'grid', gridTemplateColumns: images.length > 1 ? 'repeat(auto-fill, minmax(220px, 1fr))' : '1fr', gap: 12 }}>
            {images.map((img, i) => (
              <div key={img.url} style={{ borderRadius: 14, overflow: 'hidden', background: '#09090b', border: '1px solid rgba(255,255,255,0.08)', display: 'flex', flexDirection: 'column' }}>
                <img src={img.url} alt={img.label || `Result ${i + 1}`} style={{ width: '100%', maxHeight: 420, objectFit: 'cover', display: 'block' }} loading="lazy" />
                <div style={{ display: 'flex', gap: 8, padding: 10, justifyContent: 'space-between' }}>
                  <button className="btn btn-primary" style={{ flex: 1, padding: '8px 12px', fontSize: 12.5 }} onClick={() => download(img.url, fileName(img.url, `${tool.slug}-${i + 1}.jpg`))}>
                    <RiDownloadLine /> Download
                  </button>
                  <a className="btn btn-quiet" style={{ padding: '8px 12px' }} href={img.url} target="_blank" rel="noreferrer" aria-label="Open full image">
                    <RiExternalLinkLine />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Text / AI / Lyrics / Transcript */}
      {mainText && (
        <div style={{ display: 'grid', gap: 12, padding: 18, borderRadius: 16, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5, color: '#D9FF3F', fontWeight: 600 }}>
              <RiFileTextLine /> Output
            </span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                className="btn btn-ghost"
                style={{ padding: '6px 12px', fontSize: 12 }}
                onClick={async () => {
                  const ok = await copy(mainText)
                  toast(ok ? 'Text copied' : 'Copy blocked', ok ? 'ok' : 'bad')
                }}
              >
                <RiFileCopyLine /> Copy Text
              </button>
              <button
                className="btn btn-quiet"
                style={{ padding: '6px 12px', fontSize: 12 }}
                onClick={() => downloadText(mainText, `${tool.slug}.txt`)}
              >
                <RiDownloadLine /> Save .txt
              </button>
            </div>
          </div>
          <div style={{ whiteSpace: 'pre-wrap', fontSize: 14.5, lineHeight: 1.7, color: '#e4e4e7' }}>
            {mainText}
          </div>
        </div>
      )}

      {/* Clean key-value details grid */}
      {metaEntries.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 10 }}>
          {metaEntries.map(([k, v]) => (
            <div key={k} style={{ padding: '12px 14px', borderRadius: 12, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
              <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#8f8f99', marginBottom: 4 }}>{labelize(k)}</div>
              <div style={{ fontSize: 13.5, color: '#f5f5f7', fontWeight: 500, wordBreak: 'break-word' }}>{String(v)}</div>
            </div>
          ))}
        </div>
      )}

      {/* Clean list/cards for array results (e.g. search results, sports scores, items) */}
      {arrayItems && !primaryVideo && !images.length && (
        <div style={{ display: 'grid', gap: 10 }}>
          <div style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#8f8f99' }}>
            {labelize(arrayItems[0])} ({arrayItems[1].length})
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 12 }}>
            {arrayItems[1].slice(0, 24).map((item, idx) => {
              const itemUrl = item.url || item.link || item.download_url
              const itemTitle = item.title || item.name || item.label || item.match || `Item ${idx + 1}`
              const itemSub = item.description || item.snippet || item.score || item.status || item.author || item.date || ''
              const itemThumb = item.thumbnail || item.image || item.cover
              return (
                <div key={idx} style={{ padding: 14, borderRadius: 14, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {isHttpUrl(itemThumb) && (
                    <img src={itemThumb} alt={itemTitle} style={{ width: '100%', height: 140, objectFit: 'cover', borderRadius: 10 }} loading="lazy" />
                  )}
                  <strong style={{ fontSize: 14, color: '#f5f5f7', lineHeight: 1.35 }}>{String(itemTitle)}</strong>
                  {itemSub && <span style={{ fontSize: 12.5, color: '#a1a1aa', lineHeight: 1.5 }}>{String(itemSub).slice(0, 160)}</span>}
                  {isHttpUrl(itemUrl) && (
                    <div style={{ display: 'flex', gap: 8, marginTop: 'auto', paddingTop: 6 }}>
                      <a className="btn btn-ghost" style={{ padding: '6px 12px', fontSize: 12 }} href={itemUrl} target="_blank" rel="noreferrer">
                        <RiExternalLinkLine /> Open
                      </a>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Extra downloadable links */}
      {links.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {links.map((l, i) => (
            <a key={l.url} className="btn btn-quiet" href={l.url} target="_blank" rel="noreferrer">
              <RiExternalLinkLine /> {l.label || `Open Link ${i + 1}`}
            </a>
          ))}
        </div>
      )}

      {/* Fallback when only copyable info exists */}
      {!primaryVideo && !primaryAudio && !images.length && !mainText && !metaEntries.length && !arrayItems && !links.length && (
        <div style={{ padding: 16, borderRadius: 14, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', fontSize: 13.5, color: '#d4d4d8' }}>
          Completed successfully. Copy the result below if you need it for another tool.
          <div style={{ marginTop: 12 }}>
            <button
              className="btn btn-ghost"
              onClick={async () => {
                const ok = await copy(payload)
                toast(ok ? 'Copied to clipboard' : 'Copy blocked', ok ? 'ok' : 'bad')
              }}
            >
              <RiFileCopyLine /> Copy Output
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
