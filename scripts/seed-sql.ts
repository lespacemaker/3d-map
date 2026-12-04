// Génère supabase/setup.sql : schéma complet + données de départ (étages, plans, locaux, murs).
// Usage : node --experimental-strip-types scripts/seed-sql.ts
import { readFileSync, writeFileSync } from 'node:fs'
import { demoData } from '../src/data/seed.ts'

const q = (s: unknown) => (s === undefined || s === null ? 'null' : `'${String(s).replace(/'/g, "''")}'`)
const j = (v: unknown) => (v === undefined ? 'null' : `${q(JSON.stringify(v))}::jsonb`)

const out: string[] = []
const mig = (f: string) => readFileSync(new URL(`../supabase/migrations/${f}`, import.meta.url), 'utf8')
out.push('-- LESPACEMAKER · installation complète : coller tout ce fichier dans Supabase > SQL Editor, puis Run.')
out.push(mig('0001_init.sql'), mig('0002_walls.sql'))
out.push('\n-- ---------------------------------------------------------------- Données de départ')
for (const f of demoData.floors) {
  const file = f.planUrl.split('/').pop()
  out.push(`insert into public.floors (id, name, level) values (${q(f.id)}, ${q(f.name)}, ${f.level});`)
  out.push(`insert into public.plan_versions (floor_id, path, aspect, note, is_active) values (${q(f.id)}, ${q('bundled:' + file)}, ${f.aspect.toFixed(4)}, 'Plans d''architecte, directive 11 (mai 2026)', true);`)
}
for (const z of demoData.zones) {
  out.push(`insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values (${q(z.id)}, ${q(z.floorId)}, ${q(z.code)}, ${q(z.label)}, ${q(z.category)}, ${z.x.toFixed(5)}, ${z.y.toFixed(5)}, ${j(z.polygon)});`)
}
for (const w of demoData.walls) {
  out.push(`insert into public.walls (id, floor_id, points) values (${q(w.id)}, ${q(w.floorId)}, ${j(w.points)});`)
}
writeFileSync(new URL('../supabase/setup.sql', import.meta.url), out.join('\n') + '\n')
console.log(`setup.sql : ${demoData.zones.length} locaux, ${demoData.walls.length} murs`)
