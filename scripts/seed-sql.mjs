// Génère supabase/seed.sql à partir des locaux extraits du plan d'architecte.
// Usage : node scripts/seed-sql.mjs > supabase/seed.sql
import { readFileSync } from 'node:fs'

const rooms = JSON.parse(readFileSync(new URL('../src/data/rooms.json', import.meta.url), 'utf8'))
const floors = [
  ['rdc', 'Rez', 0],
  ['etage2b', '2e · Phase B', 1],
  ['etage2c', '2e · Phase C', 2],
]
const SERVICE = /CORRIDOR|TOILETTES|WC|CONC|SALLE ÉLECTR|SALLE ASC|SERVEURS|TELECOM|CONCIERGE|DÉPOUSSI|RANGEMENT|VESTIBULE|SALLE$/
const COMMUN = /LOBBY|CUISINE|SALON|CAFÉ|MEZZANINE|RÉUNION|FORMATION|GRANDS PROJETS|ENTREPOSAGE/
const cat = (n) => (SERVICE.test(n) ? 'service' : /BUREAU/.test(n) ? 'bureau' : COMMUN.test(n) ? 'commun' : 'atelier')
const q = (s) => `'${String(s).replace(/'/g, "''")}'`
const pretty = (s) => { const l = s.toLowerCase().replace(/\s+/g, ' ').trim(); return l[0].toUpperCase() + l.slice(1) }

const out = ['-- Données initiales : étages, plans (à uploader dans le bucket « plans ») et locaux.']
for (const [id, name, level] of floors) {
  out.push(`insert into public.floors (id, name, level) values (${q(id)}, ${q(name)}, ${level});`)
  out.push(`insert into public.plan_versions (floor_id, path, aspect, note, is_active) values (${q(id)}, ${q(id + '.webp')}, ${(2952 / 2052).toFixed(4)}, 'Plans d''architecte, directive 11 (mai 2026)', true);`)
}
for (const [floorId, list] of Object.entries(rooms)) {
  for (const r of list) {
    out.push(`insert into public.zones (floor_id, code, label, category, x, y) values (${q(floorId)}, ${q(r.id)}, ${q(pretty(r.name))}, ${q(cat(r.name))}, ${r.x}, ${r.y});`)
  }
}
console.log(out.join('\n'))
