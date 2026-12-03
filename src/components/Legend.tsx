import { CATEGORY } from '../theme'

interface Props {
  showServices: boolean
  onToggleServices: () => void
  walls: boolean
  onToggleWalls: () => void
}

export default function Legend({ showServices, onToggleServices, walls, onToggleWalls }: Props) {
  return (
    <aside className="legend">
      {(Object.keys(CATEGORY) as (keyof typeof CATEGORY)[])
        .filter((k) => k !== 'service')
        .map((k) => (
          <div key={k} className="legend-row">
            <span className="dot" style={{ background: CATEGORY[k].color }} /> {CATEGORY[k].label}
          </div>
        ))}
      <label className="legend-row toggle">
        <input type="checkbox" checked={showServices} onChange={onToggleServices} /> Services (WC, corridors…)
      </label>
      <label className="legend-row toggle-plain">
        <input type="checkbox" checked={walls} onChange={onToggleWalls} /> Murs
      </label>
    </aside>
  )
}
