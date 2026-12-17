import { Brand } from '../lib/icons.jsx'

const PLATFORMS = ['youtube', 'tiktok', 'instagram', 'spotify', 'x', 'telegram', 'whatsapp', 'github']
const CAPS = ['ZERO WATERMARKS', 'MOBILE-FIRST SPEED', 'NO APP INSTALL NEEDED', 'INSTANT DOWNLOADS', 'PRIVACY-FIRST PROCESSING']

export default function DualMarquee() {
  return (
    <>
      <div className="marq" aria-hidden="true">
        <div className="marq-track">
          {[0, 1].map((pass) =>
            PLATFORMS.map((p) => {
              const Cmp = Brand[p]
              return (
                <span className="marq-item" key={`${p}-${pass}`}>
                  <Cmp /> {p}
                </span>
              )
            })
          )}
        </div>
      </div>
      <div className="marq" aria-hidden="true">
        <div className="marq-track rev">
          {[0, 1].map((pass) =>
            CAPS.map((c) => (
              <span className="marq-cap" key={`${c}-${pass}`}>• {c}</span>
            ))
          )}
        </div>
      </div>
    </>
  )
}
