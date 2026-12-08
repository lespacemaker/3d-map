import type { Zone, ZoneCategory } from '../types'

/** Priorité au clic quand des locaux se chevauchent : plus grand = au-dessus. */
const RANK: Record<ZoneCategory, number> = { sortie: 5, secours: 5, toilettes: 5, conciergerie: 5, vide: 1, escalier: 4, corridor: 3, service: 2, atelier: 1, commun: 1, bureau: 1, prive: 0 }

const area = (p: [number, number][]) => Math.abs(p.reduce((a, [x0, y0], i) => { const [x1, y1] = p[(i + 1) % p.length]; return a + x0 * y1 - x1 * y0 }, 0) / 2)

/** Trie du plus prioritaire au moins prioritaire : catégorie, puis le plus petit contour. */
export function byPriority(a: Zone, b: Zone) {
  return RANK[b.category] - RANK[a.category] || (a.polygon ? area(a.polygon) : 0) - (b.polygon ? area(b.polygon) : 0)
}
export const rankOf = (z: Zone) => RANK[z.category]
