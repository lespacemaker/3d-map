// Génère supabase/setup.sql : schéma complet + données de départ (étages, plans, locaux, murs).
// Usage : node --experimental-strip-types scripts/seed-sql.ts
import { readFileSync, writeFileSync } from 'node:fs'
import { demoData } from '../src/data/seed.ts'

const q = (s: unknown) => (s === undefined || s === null ? 'null' : `'${String(s).replace(/'/g, "''")}'`)
const j = (v: unknown) => (v === undefined ? 'null' : `${q(JSON.stringify(v))}::jsonb`)

const out: string[] = []
const mig = (f: string) => readFileSync(new URL(`../supabase/migrations/${f}`, import.meta.url), 'utf8')
out.push('-- LESPACEMAKER · installation complète : coller tout ce fichier dans Supabase > SQL Editor, puis Run.')
out.push(`
-- Remise à zéro : le script peut être relancé sans erreur (il recrée tout).
drop trigger if exists on_auth_user_created on auth.users;
drop view if exists public.floors_public;
drop table if exists public.workshop_invites, public.walls, public.workshop_photos, public.workshop_managers, public.workshops,
  public.zones, public.plan_versions, public.floors, public.profiles cascade;
drop function if exists public.handle_new_user() cascade;
drop function if exists public.is_admin() cascade;
drop function if exists public.manages(text) cascade;
drop function if exists public.manages(uuid) cascade;
drop function if exists public.activate_plan(uuid) cascade;
drop function if exists public.workshop_access() cascade;
drop function if exists public.grant_workshop(text, text) cascade;
drop function if exists public.revoke_workshop(text, text) cascade;
drop policy if exists "plans : admin" on storage.objects;
drop policy if exists "photos : admin" on storage.objects;
drop policy if exists "photos : gérant" on storage.objects;
`)
out.push(mig('0001_init.sql'), mig('0002_walls.sql'), mig('0003_plan_versions.sql'), mig('0004_grants.sql'), mig('0005_managers.sql'))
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
