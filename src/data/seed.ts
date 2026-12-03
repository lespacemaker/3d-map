import rooms from './rooms.json'
import type { Floor, MapData, Zone, ZoneCategory } from '../types'
import { centroid, EXTRA_ROOMS, ROOM_SHAPES } from './building'

const base = import.meta.env.BASE_URL

/** Plans extraits du jeu de plans d'architecte (directive 11, mai 2026). */
export const demoFloors: Floor[] = [
  { id: 'rdc', name: 'Rez', level: 0, planUrl: `${base}plans/rdc.webp`, aspect: 2952 / 2052 },
  { id: 'etage2b', name: '2e · Mezzanine', level: 1, planUrl: `${base}plans/etage2b.webp`, aspect: 2952 / 2052 },
  { id: 'etage2c', name: 'Phase C', level: 2, planUrl: `${base}plans/etage2c.webp`, aspect: 2952 / 2052 },
]

const SERVICE = /CORRIDOR|TOILETTES|WC|CONC|SALLE ÉLECTR|SALLE ASC|SERVEURS|TELECOM|CONCIERGE|DÉPOUSSI|RANGEMENT|VESTIBULE|^SALLE$/
const COMMUN = /LOBBY|CUISINE|SALON|CAFÉ|MEZZANINE|RÉUNION|FORMATION|GRANDS PROJETS|ENTREPOSAGE/
const BUREAU = /BUREAU/

export function categorize(label: string): ZoneCategory {
  const l = label.toUpperCase()
  if (SERVICE.test(l)) return 'service'
  if (BUREAU.test(l)) return 'bureau'
  if (COMMUN.test(l)) return 'commun'
  return 'atelier'
}

function pretty(label: string) {
  const s = label.toLowerCase().replace(/\s+/g, ' ').trim()
  return s.charAt(0).toUpperCase() + s.slice(1)
}

const fromPlan: Zone[] = Object.entries(rooms as Record<string, { id: string; name: string; x: number; y: number }[]>).flatMap(
  ([floorId, list]) =>
    list.map((r) => {
      const polygon = ROOM_SHAPES[floorId]?.[r.id]
      const [x, y] = polygon ? centroid(polygon) : [r.x, r.y]
      return {
        id: `${floorId}-${r.id}`,
        floorId,
        code: r.id,
        label: pretty(r.name),
        category: categorize(r.name),
        x,
        y,
        polygon,
      }
    }),
)

const extras: Zone[] = EXTRA_ROOMS.map((e) => {
  const [x, y] = centroid(e.shape)
  return { id: `${e.floorId}-${e.id}`, floorId: e.floorId, label: e.label, category: 'atelier', x, y, polygon: e.shape }
})

export const demoZones: Zone[] = [...fromPlan, ...extras]

export const demoData: MapData = { floors: demoFloors, zones: demoZones, source: 'demo' }
