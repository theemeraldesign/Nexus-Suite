import { motion } from 'framer-motion'
import { CATEGORIES } from '../data/tools.js'
import { Icon } from '../lib/icons.jsx'

export default function LiquidGlassTabBar({ value, onChange }) {
  return (
    <div className="tabbar" role="tablist" aria-label="Tool categories">
      {CATEGORIES.map((c) => (
        <button
          key={c.id}
          role="tab"
          aria-selected={value === c.id}
          className="tab"
          data-on={value === c.id}
          onClick={() => onChange(c.id)}
        >
          {value === c.id && (
            <motion.span layoutId="toolCategoryLens" className="tab-lens" transition={{ type: 'spring', stiffness: 480, damping: 36 }} />
          )}
          <Icon name={c.icon} />
          {c.label}
        </button>
      ))}
    </div>
  )
}
