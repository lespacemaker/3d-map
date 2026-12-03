import rooms from './rooms.json'
import type { Floor, MapData, Zone, ZoneCategory } from '../types'

const base = import.meta.env.BASE_URL

/** Plans extraits du jeu de plans d'architecte (directive 11, mai 2026). */
export const demoFloors: Floor[] = [
  { id: 'rdc', name: 'Rez', level: 0, planUrl: `${base}plans/rdc.webp`, aspect: 2952 / 2052 },
  { id: 'etage2b', name: '2e · Phase B', level: 1, planUrl: `${base}plans/etage2b.webp`, aspect: 2952 / 2052 },
  { id: 'etage2c', name: '2e · Phase C', level: 2, planUrl: `${base}plans/etage2c.webp`, aspect: 2952 / 2052 },
]

const SERVICE = /CORRIDOR|TOILETTES|WC|CONC|SALLE ÉLECTR|SALLE ASC|SERVEURS|TELECOM|CONCIERGE|DÉPOUSSI|RANGEMENT|VESTIBULE|SALLE$/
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

export const demoZones: Zone[] = Object.entries(rooms as Record<string, { id: string; name: string; x: number; y: number }[]>)
  .flatMap(([floorId, list]) =>
    list.map((r) => ({
      id: `${floorId}-${r.id}`,
      floorId,
      code: r.id,
      label: pretty(r.name),
      category: categorize(r.name),
      x: r.x,
      y: r.y,
    })),
  )

export const demoData: MapData = { floors: demoFloors, zones: demoZones, source: 'demo' }
