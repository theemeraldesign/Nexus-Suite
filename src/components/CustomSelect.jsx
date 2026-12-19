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
          padding: '0 16px', minHeight: 52,
          borderRadius: 16,
          background: 'var(--panel)',
          border: open ? '1px solid var(--ink)' : '1px solid var(--line)',
          color: selected ? 'var(--ink)' : 'var(--faint)',
          fontSize: 16,
          fontWeight: 400,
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
            color: 'var(--muted)',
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
            borderRadius: 16,
            background: '#fff',
            border: '1px solid var(--line-strong)',
            boxShadow: 'none',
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
                  background: active ? 'var(--lime)' : 'transparent',
                  color: 'var(--ink)',
                  fontSize: 14,
                  fontWeight: active ? 600 : 400,
                  textAlign: 'left',
                  cursor: 'pointer'
                }}
              >
                <span>{opt.label}</span>
                {active && <RiCheckLine style={{ fontSize: 17, color: 'var(--ink)' }} />}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
