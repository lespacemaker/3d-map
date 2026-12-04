import { FRAME_D, FRAME_W, type Pt } from '../data/building'

/** Mètres (repère de l'éditeur) ↔ coordonnées normalisées du plan. */
export const toNorm = ([x, y]: Pt): Pt => [x / FRAME_W, y / FRAME_D]
export const toM = ([x, y]: Pt): Pt => [x * FRAME_W, y * FRAME_D]

export interface SnapOptions {
  grid: boolean
  ortho: boolean
  /** Points existants (en mètres) vers lesquels s'aimanter */
  targets: Pt[]
  /** Rayon d'aimantation, en mètres */
  radius: number
  /** Point précédent du tracé, pour les angles droits */
  prev?: Pt
}

/** Aimante un point (en mètres) : extrémités existantes, puis angles droits, puis grille de 25 cm. */
export function snapPoint(p: Pt, o: SnapOptions): { p: Pt; hit: boolean } {
  let best: Pt | null = null
  let bestD = o.radius
  for (const t of o.targets) {
    const d = Math.hypot(t[0] - p[0], t[1] - p[1])
    if (d < bestD) {
      bestD = d
      best = t
    }
  }
  if (best) return { p: best, hit: true }
  let [x, y] = p
  if (o.ortho && o.prev) {
    const dx = x - o.prev[0]
    const dy = y - o.prev[1]
    const ang = Math.abs(Math.atan2(dy, dx))
    const tol = (8 * Math.PI) / 180
    if (ang < tol || Math.abs(ang - Math.PI) < tol) y = o.prev[1]
    else if (Math.abs(ang - Math.PI / 2) < tol) x = o.prev[0]
  }
  if (o.grid) {
    const g = 0.25
    if (!(o.ortho && o.prev && y === o.prev[1])) y = Math.round(y / g) * g
    if (!(o.ortho && o.prev && x === o.prev[0])) x = Math.round(x / g) * g
  }
  return { p: [x, y], hit: false }
}

export function distToSegment(p: Pt, a: Pt, b: Pt) {
  const dx = b[0] - a[0], dy = b[1] - a[1]
  const l2 = dx * dx + dy * dy
  const t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)) : 0
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy))
}

export const polylineLength = (pts: Pt[]) => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0)
