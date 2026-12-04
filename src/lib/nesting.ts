import type { Zone } from '../types.ts'

type P = [number, number]

export function inside([x, y]: P, poly: P[]) {
  let c = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]
    const [xj, yj] = poly[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c
  }
  return c
}

const area = (p: P[]) => Math.abs(p.reduce((a, [x0, y0], i) => { const [x1, y1] = p[(i + 1) % p.length]; return a + x0 * y1 - x1 * y0 }, 0) / 2)

/**
 * Locaux dessinés à l'intérieur d'un autre (ex. un atelier privé dans une zone « Ateliers ») :
 * renvoie, pour chaque local, le local qui le contient le plus étroitement.
 */
export function parents(zones: Zone[]): Map<string, string> {
  const out = new Map<string, string>()
  const withPoly = zones.filter((z) => z.polygon && z.polygon.length >= 3)
  for (const z of zones) {
    const a = z.polygon ? area(z.polygon) : 0
    let best: Zone | undefined
    for (const o of withPoly) {
      if (o.id === z.id || o.floorId !== z.floorId) continue
      const ao = area(o.polygon!)
      if (ao <= a || !inside([z.x, z.y], o.polygon!)) continue
      if (!best || ao < area(best.polygon!)) best = o
    }
    if (best) out.set(z.id, best.id)
  }
  return out
}
