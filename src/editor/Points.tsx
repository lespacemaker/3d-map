import { useEffect, useState } from 'react'
import { FRAME_D, FRAME_W, type Pt } from '../data/building'

/**
 * Saisie des points au clavier, en mètres depuis le coin haut-gauche du plan (X vers la droite, Y vers le bas).
 * « +3 » ou « -1.5 » = relatif au point précédent ; « 12,5 » accepte la virgule.
 */
export function parseCoord(raw: string, prev: number | undefined, max: number): number | null {
  const s = raw.trim().replace(',', '.').replace(/\s*m$/, '')
  if (!s) return null
  const rel = /^[+-]/.test(s) && prev !== undefined
  const n = Number(s)
  if (!Number.isFinite(n)) return null
  const v = rel ? prev! + n : n
  return Math.min(max, Math.max(0, Math.round(v * 100) / 100))
}

const fmt = (v: number) => (Math.round(v * 100) / 100).toFixed(2)

function CoordInput({ value, prev, max, label, onCommit }: { value: number; prev?: number; max: number; label: string; onCommit: (v: number) => void }) {
  const [text, setText] = useState(fmt(value))
  useEffect(() => setText(fmt(value)), [value])
  const commit = () => {
    const v = parseCoord(text, prev, max)
    if (v === null || Math.abs(v - value) < 0.005) setText(fmt(value))
    else onCommit(v)
  }
  return (
    <input className="ed-coord" inputMode="decimal" aria-label={label} value={text}
      onChange={(e) => setText(e.target.value)} onBlur={commit}
      onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); if (e.key === 'Escape') { setText(fmt(value)); (e.target as HTMLInputElement).blur() } }} />
  )
}

interface Props {
  points: Pt[] // en mètres
  closed?: boolean // contour fermé (local) : 3 points minimum
  onChange: (pts: Pt[]) => void
  onHover?: (i: number | null) => void
}

/** Tableau des points d'un mur ou d'un local, modifiable au clavier. */
export function PointsTable({ points, closed, onChange, onHover }: Props) {
  const min = closed ? 3 : 2
  const set = (i: number, axis: 0 | 1, v: number) => onChange(points.map((p, j) => (j === i ? (axis ? [p[0], v] : [v, p[1]]) as Pt : p)))
  return (
    <div className="ed-points">
      <div className="ed-points-head"><span>#</span><span>X (m)</span><span>Y (m)</span><span /></div>
      {points.map((p, i) => {
        const prev = points[i - 1]
        const len = prev ? Math.hypot(p[0] - prev[0], p[1] - prev[1]) : null
        return (
          <div key={i} className="ed-points-row" onMouseEnter={() => onHover?.(i)} onMouseLeave={() => onHover?.(null)}>
            <span className="ed-points-n" title={len !== null ? `${len.toFixed(2)} m depuis le point ${i}` : undefined}>{i + 1}</span>
            <CoordInput label={`X du point ${i + 1}`} value={p[0]} prev={prev?.[0]} max={FRAME_W} onCommit={(v) => set(i, 0, v)} />
            <CoordInput label={`Y du point ${i + 1}`} value={p[1]} prev={prev?.[1]} max={FRAME_D} onCommit={(v) => set(i, 1, v)} />
            <button type="button" className="ed-points-x" title="Enlever ce point" disabled={points.length <= min}
              onClick={() => onChange(points.filter((_, j) => j !== i))}>×</button>
          </div>
        )
      })}
    </div>
  )
}

/** Petite ligne « ajouter un point » : X, Y, Entrée. */
export function AddPoint({ last, onAdd }: { last?: Pt; onAdd: (p: Pt) => void }) {
  const [x, setX] = useState('')
  const [y, setY] = useState('')
  const add = () => {
    const px = parseCoord(x || '+0', last?.[0], FRAME_W)
    const py = parseCoord(y || '+0', last?.[1], FRAME_D)
    if (px === null || py === null || (!last && (!x || !y))) return
    onAdd([px, py])
    setX(''); setY('')
  }
  const key = (e: React.KeyboardEvent) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); add() } }
  return (
    <div className="ed-points-row ed-points-add">
      <span className="ed-points-n">+</span>
      <input className="ed-coord" inputMode="decimal" placeholder={last ? '+0' : 'X'} aria-label="X du nouveau point" value={x} onChange={(e) => setX(e.target.value)} onKeyDown={key} />
      <input className="ed-coord" inputMode="decimal" placeholder={last ? '+0' : 'Y'} aria-label="Y du nouveau point" value={y} onChange={(e) => setY(e.target.value)} onKeyDown={key} />
      <button type="button" className="ed-points-x ed-points-ok" title="Ajouter le point (Entrée)" onClick={add}>✓</button>
    </div>
  )
}

export const COORD_HELP = 'En mètres depuis le coin haut-gauche du plan (X vers la droite, Y vers le bas). Tape « +3 » ou « -1,5 » pour te placer par rapport au point précédent ; une case vide = même valeur que le point précédent.'
