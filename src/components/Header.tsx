import { useMemo, useState } from 'react'
import type { Floor, Zone } from '../types'
import { CATEGORY } from '../theme'

interface Props {
  zones: Zone[]
  floors: Floor[]
  onPick: (z: Zone) => void
  demo: boolean
}

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

export default function Header({ zones, floors, onPick, demo }: Props) {
  const [q, setQ] = useState('')
  const results = useMemo(() => {
    const n = norm(q.trim())
    if (!n) return []
    return zones
      .filter((z) => [z.label, z.code, z.workshop?.name, z.workshop?.type].some((v) => v && norm(v).includes(n)))
      .slice(0, 8)
  }, [q, zones])

  return (
    <header className="header">
      <div className="brand">
        <div className="brand-title">LESPACEMAKER</div>
        <div className="brand-sub">✦ Carte des ateliers · Édition de Noël ✦</div>
        <div className="brand-row">
          {demo && <span className="demo-badge">Données de démo</span>}
          <a className="admin-link" href="#atelier">🎨 Mon atelier</a>
          <a className="admin-link" href="#organisateur">✏️ Organisateur</a>
        </div>
      </div>
      <div className="search">
        <input
          type="search"
          placeholder="⌕ Chercher un atelier, un local…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Chercher un atelier"
        />
        {results.length > 0 && (
          <ul className="search-results">
            {results.map((z) => (
              <li key={z.id}>
                <button
                  onClick={() => {
                    onPick(z)
                    setQ('')
                  }}
                >
                  <span className="dot" style={{ background: CATEGORY[z.category].color }} />
                  <span className="sr-name">{z.workshop?.name ?? z.label}</span>
                  <span className="sr-meta">
                    {z.code ? `${z.code} · ` : ''}
                    {floors.find((f) => f.id === z.floorId)?.name}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </header>
  )
}
