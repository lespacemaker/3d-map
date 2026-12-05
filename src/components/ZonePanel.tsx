import type { Floor, Zone } from '../types'
import { CATEGORY } from '../theme'
import { useOptions } from '../lib/options'

interface Props {
  zone: Zone
  floor?: Floor
  /** Locaux dessinés à l'intérieur de celui-ci (ateliers privés d'une zone « Ateliers ») */
  inner: Zone[]
  parent?: Zone
  /** Tous les locaux, pour relier un atelier aux ateliers partagés dont il fait partie */
  all: Zone[]
  onPick: (z: Zone) => void
  onClose: () => void
}

export default function ZonePanel({ zone, floor, inner, parent, all, onPick, onClose }: Props) {
  const w = zone.workshop
  const cat = CATEGORY[zone.category]
  const { shared } = useOptions()
  return (
    <aside className="panel" aria-label="Fiche du local">
      <button className="panel-close" onClick={onClose} aria-label="Fermer">×</button>
      <div className="panel-ribbon" style={{ background: cat.color }}>
        {w?.specialties?.[0] ?? w?.type ?? cat.label.replace(/s$/, '')}
      </div>
      <h2>{w?.name ?? zone.label}</h2>
      <div className="panel-meta">
        {w && zone.label !== `Atelier ${zone.code}` && <span>{zone.label}</span>}
        {zone.code && <span>Local {zone.code}</span>}
        {floor && <span>{floor.name}</span>}
        {parent && <button className="panel-up" onClick={() => onPick(parent)}>↑ {parent.workshop?.name ?? parent.label}</button>}
      </div>
      {w?.specialties && w.specialties.length > 0 && (
        <div className="panel-chips">{w.specialties.map((s) => <span key={s}>{s}</span>)}</div>
      )}
      {w?.memberships && w.memberships.length > 0 && (
        <div className="panel-member">
          <strong>Fait partie des ateliers</strong>
          {w.memberships.map((m) => {
            const target = all.find((z) => z.id === shared.find((a) => a.name === m)?.zoneId)
            return <button key={m} disabled={!target} onClick={() => target && onPick(target)}>{m}</button>
          })}
        </div>
      )}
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
      {inner.length > 0 && (
        <div className="panel-inner">
          <h3>Ateliers dans cet espace</h3>
          <ul>
            {[...inner].sort((a, b) => (a.workshop?.name ?? a.label).localeCompare(b.workshop?.name ?? b.label)).map((z) => (
              <li key={z.id}>
                <button onClick={() => onPick(z)}>
                  <strong>{z.workshop?.name ?? z.label}</strong>
                  {z.workshop?.type && <span>{z.workshop.type}</span>}
                  {z.code && <em>{z.code}</em>}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {!w && inner.length === 0 && <p className="panel-empty">🎁 Aucune fiche pour ce local pour l'instant.</p>}
    </aside>
  )
}
