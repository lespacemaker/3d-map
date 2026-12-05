import rooms from './rooms.json' with { type: 'json' }
import type { Floor, MapData, Wall, Zone, ZoneCategory } from '../types.ts'
import { centroid, EXTRA_ROOMS, ROOM_SHAPES } from './building.ts'
import { SHARED_WEBSITE, SHARED_WORKSHOPS, workshopId } from './sharedWorkshops.ts'
import { PRIVATE_WORKSHOPS, privateZoneId, specialtiesOf } from './privateWorkshops.ts'
import { typeFrom } from './options.ts'

const base = import.meta.env?.BASE_URL ?? '/'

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
  if (/^CORRIDOR/.test(l)) return 'corridor'
  if (/^ESCALIER/.test(l)) return 'escalier'
  if (SERVICE.test(l)) return 'service'
  if (/^ATELIERS$|^ESPACES RÉSERVÉS$/.test(l)) return 'prive'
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
  return { id: `${e.floorId}-${e.id}`, floorId: e.floorId, label: e.label, category: 'prive', x, y, polygon: e.shape }
})

const privates: Zone[] = PRIVATE_WORKSHOPS.map((w) => {
  const id = privateZoneId(w)
  const [x, y] = centroid(w.polygon)
  return {
    id, floorId: w.floorId, code: w.code, label: `Atelier ${w.code}`, category: 'prive', x, y, polygon: w.polygon,
    workshop: { id: workshopId(id), name: w.name, type: typeFrom(specialtiesOf(w.type), w.type), specialties: specialtiesOf(w.type), memberships: [], photos: [] },
  }
})

export const demoZones: Zone[] = [...fromPlan, ...extras, ...privates].map((z) => {
  const w = SHARED_WORKSHOPS.find((s) => s.zoneId === z.id)
  if (!w) return z
  const id = workshopId(z.id)
  return {
    ...z,
    workshop: { id, name: w.name, type: w.type, description: w.description, website: SHARED_WEBSITE, photos: w.photos.map((url, i) => ({ id: `${id}-${i}`, url })) },
  }
})

/** Murs de départ : les côtés des locaux relevés, sans doublons. */
function wallsFromRooms(zones: Zone[]): Wall[] {
  const seen = new Set<string>()
  const out: Wall[] = []
  const k = ([x, y]: [number, number]) => `${x.toFixed(4)},${y.toFixed(4)}`
  for (const z of zones) {
    const p = z.polygon
    if (!p) continue
    p.forEach((a, i) => {
      const b = p[(i + 1) % p.length]
      const key = [k(a), k(b)].sort().join('|') + z.floorId
      if (seen.has(key)) return
      seen.add(key)
      out.push({ id: `w-${z.floorId}-${out.length}`, floorId: z.floorId, points: [a, b] })
    })
  }
  return out
}

export const demoWalls: Wall[] = wallsFromRooms(demoZones.filter((z) => !privates.includes(z) && !privates.some((p) => p.id === z.id)))

export const demoData: MapData = { floors: demoFloors, zones: demoZones, walls: demoWalls, source: 'demo' }
