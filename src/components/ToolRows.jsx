import { RiArrowRightUpLine } from 'react-icons/ri'
import { Icon } from '../lib/icons.jsx'
import { displayName, displayBlurb, categoryLabel } from '../lib/format.js'

export default function ToolRows({ tools, onOpen, showCategory = false, empty }) {
  if (!tools.length) return empty ? <p className="empty">{empty}</p> : null
  return (
    <div className="rows">
      {tools.map((t) => (
        <button key={t.slug} className="row" onClick={() => onOpen(t)}>
          <Icon name={t.icon} className="ri" aria-hidden="true" />
          <span className="rt">
            <b>{displayName(t)}</b>
            <span className="d">{displayBlurb(t)}</span>
          </span>
          {showCategory && <span className="cat">{categoryLabel(t.category)}</span>}
          <RiArrowRightUpLine className="arr" aria-hidden="true" />
        </button>
      ))}
    </div>
  )
}
