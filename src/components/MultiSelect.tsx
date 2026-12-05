/** Menu déroulant à choix multiples : on ajoute une option à la fois, les choix s'affichent en dessous. */
export default function MultiSelect({ label, options, value, onChange, placeholder }: {
  label: string
  options: string[]
  value: string[]
  onChange: (v: string[]) => void
  placeholder: string
}) {
  const rest = options.filter((o) => !value.includes(o))
  return (
    <div className="multi">
      <label>
        {label}
        <select value="" disabled={!rest.length} onChange={(e) => e.target.value && onChange([...value, e.target.value])}>
          <option value="">{rest.length ? placeholder : 'Tout est choisi'}</option>
          {rest.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      </label>
      {value.length > 0 && (
        <div className="chips">
          {value.map((v) => (
            <span key={v} className="chip">
              {v}
              <button type="button" aria-label={`Retirer ${v}`} onClick={() => onChange(value.filter((x) => x !== v))}>×</button>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
