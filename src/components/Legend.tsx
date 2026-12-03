import { CATEGORY } from '../theme'

export default function Legend({ showServices, onToggleServices }: { showServices: boolean; onToggleServices: () => void }) {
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
    </aside>
  )
}
