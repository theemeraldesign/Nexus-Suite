export default function Pills({ items, value, onChange, label = 'Tool categories' }) {
  return (
    <div className="pills" role="group" aria-label={label}>
      {items.map((c) => (
        <button key={c.id} className="pill" aria-pressed={value === c.id} onClick={() => onChange(c.id)}>
          {c.label}
        </button>
      ))}
    </div>
  )
}
