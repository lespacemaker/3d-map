import type { Floor, Zone } from '../types'
import { CATEGORY } from '../theme'

export default function ZonePanel({ zone, floor, onClose }: { zone: Zone; floor?: Floor; onClose: () => void }) {
  const w = zone.workshop
  const cat = CATEGORY[zone.category]
  return (
    <aside className="panel" aria-label="Fiche du local">
      <button className="panel-close" onClick={onClose} aria-label="Fermer">×</button>
      <div className="panel-ribbon" style={{ background: cat.color }}>
        {w?.type ?? cat.label.replace(/s$/, '')}
      </div>
      <h2>{w?.name ?? zone.label}</h2>
      <div className="panel-meta">
        {w && <span>{zone.label}</span>}
        {zone.code && <span>Local {zone.code}</span>}
        {floor && <span>{floor.name}</span>}
      </div>
      {w?.description && <p className="panel-desc">{w.description}</p>}
      {w && w.photos.length > 0 && (
        <div className="panel-photos">
          {w.photos.map((p) => (
            <figure key={p.id}>
              <img src={p.url} alt={p.caption ?? w.name} loading="lazy" />
              {p.caption && <figcaption>{p.caption}</figcaption>}
            </figure>
          ))}
        </div>
      )}
      {(w?.website || w?.instagram) && (
        <div className="panel-links">
          {w.website && <a href={w.website} target="_blank" rel="noreferrer">Site web</a>}
          {w.instagram && <a href={`https://instagram.com/${w.instagram.replace(/^@/, '')}`} target="_blank" rel="noreferrer">Instagram</a>}
        </div>
      )}
      {!w && <p className="panel-empty">🎁 Aucune fiche pour ce local pour l'instant.</p>}
    </aside>
  )
}
