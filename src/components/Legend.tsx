import { CATEGORY } from '../theme'

interface Props {
  showExits: boolean
  showFirstAid: boolean
  showAmenities: boolean
  onToggleAmenities: () => void
  onToggleFirstAid: () => void
  onToggleExits: () => void
  showPrivate: boolean
  onTogglePrivate: () => void
  showServices: boolean
  onToggleServices: () => void
  walls: boolean
  onToggleWalls: () => void
}

export default function Legend({ showExits, showFirstAid, showAmenities, onToggleAmenities, onToggleFirstAid, onToggleExits, showPrivate, onTogglePrivate, showServices, onToggleServices, walls, onToggleWalls }: Props) {
  return (
    <aside className="legend">
      {(Object.keys(CATEGORY) as (keyof typeof CATEGORY)[])
        .filter((k) => !['service', 'prive', 'corridor', 'escalier', 'sortie', 'secours', 'toilettes', 'conciergerie', 'vide'].includes(k))
        .map((k) => (
          <div key={k} className="legend-row">
            <span className="dot" style={{ background: CATEGORY[k].color }} /> {CATEGORY[k].label}
          </div>
        ))}
      <label className="legend-row toggle-private" style={{ ['--c' as string]: CATEGORY.prive.color }}>
        <input type="checkbox" checked={showPrivate} onChange={onTogglePrivate} />
        <span className="dot" style={{ background: CATEGORY.prive.color }} /> Ateliers privés
      </label>
      <label className="legend-row toggle-private">
        <input type="checkbox" checked={showExits} onChange={onToggleExits} />
        <span className="dot" style={{ background: CATEGORY.sortie.color }} /> Sorties de secours
      </label>
      <label className="legend-row toggle-private">
        <input type="checkbox" checked={showFirstAid} onChange={onToggleFirstAid} />
        <span className="first-aid-dot">✚</span> Premiers soins
      </label>
      <label className="legend-row toggle-private">
        <input type="checkbox" checked={showAmenities} onChange={onToggleAmenities} />
        <span className="legend-icon">🚻</span><span className="legend-icon">🧹</span> Toilettes, conciergerie
      </label>
      <label className="legend-row toggle">
        <input type="checkbox" checked={showServices} onChange={onToggleServices} /> Services, corridors, escaliers
      </label>
      <label className="legend-row toggle-plain">
        <input type="checkbox" checked={walls} onChange={onToggleWalls} /> Murs
      </label>
    </aside>
  )
}
