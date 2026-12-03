import type { Floor } from '../types'
import type { FloorView } from '../App'

export default function FloorSwitcher({ floors, view, onChange }: { floors: Floor[]; view: FloorView; onChange: (v: FloorView) => void }) {
  const items: { id: FloorView; name: string }[] = [
    { id: 'out', name: 'Extérieur' },
    ...floors.map((f) => ({ id: f.id, name: f.name })),
    { id: 'all', name: 'Tous' },
  ]
  return (
    <nav className="floors" role="group" aria-label="Étages">
      {items.map((it) => (
        <button key={it.id} aria-pressed={view === it.id} onClick={() => onChange(it.id)}>
          {it.name}
        </button>
      ))}
    </nav>
  )
}
