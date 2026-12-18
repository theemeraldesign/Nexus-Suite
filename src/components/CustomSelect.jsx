import { useState, useRef, useEffect } from 'react'
import { RiArrowDownSLine, RiCheckLine } from 'react-icons/ri'

export default function CustomSelect({ id, value, options = [], placeholder = 'Select an option', onChange }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  const normalized = options.map((opt) =>
    typeof opt === 'string'
      ? { value: opt, label: opt.charAt(0).toUpperCase() + opt.slice(1) }
      : opt
  )

  const selected = normalized.find((o) => String(o.value).toLowerCase() === String(value || '').toLowerCase())

  useEffect(() => {
    const onDoc = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    const onEsc = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onEsc)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onEsc)
    }
  }, [])

  return (
    <div ref={ref} style={{ position: 'relative', width: '100%' }}>
      <button
        type="button"
        id={id}
        onClick={() => setOpen((o) => !o)}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          padding: '13px 15px',
          borderRadius: 14,
          background: 'rgba(255,255,255,0.035)',
          border: open ? '1px solid rgba(217,255,63,0.55)' : '1px solid rgba(255,255,255,0.1)',
          color: selected ? '#fafafa' : '#71717a',
          fontSize: 15,
          fontWeight: 500,
          textAlign: 'left',
          cursor: 'pointer',
          outline: 'none',
          transition: 'border-color 150ms ease, background 150ms ease'
        }}
      >
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {selected ? selected.label : placeholder}
        </span>
        <RiArrowDownSLine
          style={{
            fontSize: 20,
            color: open ? '#D9FF3F' : '#a1a1aa',
            flex: 'none',
            transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
            transition: 'transform 160ms ease'
          }}
        />
      </button>

      {open && (
        <div
          role="listbox"
          style={{
            position: 'absolute',
            top: 'calc(100% + 6px)',
            left: 0,
            right: 0,
            zIndex: 80,
            maxHeight: 240,
            overflowY: 'auto',
            padding: 6,
            borderRadius: 14,
            background: '#111114',
            border: '1px solid rgba(255,255,255,0.14)',
            boxShadow: '0 18px 44px rgba(0,0,0,0.65)',
            backdropFilter: 'blur(16px)'
          }}
        >
          {normalized.map((opt) => {
            const active = selected && selected.value === opt.value
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  onChange(opt.value)
                  setOpen(false)
                }}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  padding: '10px 12px',
                  borderRadius: 10,
                  border: 'none',
                  background: active ? 'rgba(217,255,63,0.14)' : 'transparent',
                  color: active ? '#D9FF3F' : '#e4e4e7',
                  fontSize: 14,
                  fontWeight: active ? 600 : 400,
                  textAlign: 'left',
                  cursor: 'pointer'
                }}
              >
                <span>{opt.label}</span>
                {active && <RiCheckLine style={{ fontSize: 17, color: '#D9FF3F' }} />}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
