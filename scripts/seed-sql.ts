// Génère supabase/setup.sql : schéma complet + données de départ (étages, plans, locaux, murs).
// Usage : node --experimental-strip-types scripts/seed-sql.ts
import { readFileSync, writeFileSync } from 'node:fs'
import { centroid } from '../src/data/building.ts'
import { demoData } from '../src/data/seed.ts'
import { SHARED_WEBSITE, SHARED_WORKSHOPS } from '../src/data/sharedWorkshops.ts'
import { PRIVATE_WORKSHOPS, privateZoneId, specialtiesOf } from '../src/data/privateWorkshops.ts'
import { SPECIALTIES, typeFrom } from '../src/data/options.ts'

const q = (s: unknown) => (s === undefined || s === null ? 'null' : `'${String(s).replace(/'/g, "''")}'`)
const j = (v: unknown) => (v === undefined ? 'null' : `${q(JSON.stringify(v))}::jsonb`)

const out: string[] = []
const mig = (f: string) => readFileSync(new URL(`../supabase/migrations/${f}`, import.meta.url), 'utf8')
out.push('-- LESPACEMAKER · installation complète : coller tout ce fichier dans Supabase > SQL Editor, puis Run.')
out.push(`
-- Remise à zéro : le script peut être relancé sans erreur (il recrée tout).
drop trigger if exists on_auth_user_created on auth.users;
drop view if exists public.floors_public;
drop table if exists public.list_options, public.feedback, public.admin_invites, public.workshop_invites, public.walls, public.workshop_photos, public.workshop_managers, public.workshops,
  public.zones, public.plan_versions, public.floors, public.profiles cascade;
drop function if exists public.handle_new_user() cascade;
drop function if exists public.is_admin() cascade;
drop function if exists public.manages(text) cascade;
drop function if exists public.manages(uuid) cascade;
drop function if exists public.activate_plan(uuid) cascade;
drop function if exists public.workshop_access() cascade;
drop function if exists public.invite_admin(text) cascade;
drop function if exists public.grant_workshop(text, text) cascade;
drop function if exists public.revoke_workshop(text, text) cascade;
drop policy if exists "plans : admin" on storage.objects;
drop policy if exists "photos : admin" on storage.objects;
drop policy if exists "photos : gérant" on storage.objects;
`)
out.push(mig('0001_init.sql'), mig('0002_walls.sql'), mig('0003_plan_versions.sql'), mig('0004_grants.sql'), mig('0005_managers.sql'), mig('0006_specialties.sql'), mig('0007_admin_invites.sql'), mig('0008_prive.sql').split('-- ateliers loués')[0], mig('0009_circulations.sql').split('-- les corridors')[0], mig('0010_stairs.sql'), mig('0011_feedback.sql'), mig('0013_sorties.sql'), mig('0014_authentik.sql'), mig('0015_premiers_soins.sql'), mig('0016_contours.sql'), mig('0017_vide_toilettes_conciergerie.sql'))
// listes de choix : après les locaux (références)
const optionsSql = mig('0012_options.sql')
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
// Ateliers partagés (formations) : script à part, relançable, qui ne touche pas aux gérants déjà ajoutés
const shared: string[] = ['-- Ateliers partagés de LESPACEMAKER (accessibles après formation), avec les photos du site.', '-- Relançable : met à jour les fiches sans toucher aux gérants ni aux photos ajoutées depuis.']
for (const w of SHARED_WORKSHOPS) {
  shared.push(`insert into public.workshops (id, zone_id, name, type, description, website) values (${q('atelier-' + w.zoneId)}, ${q(w.zoneId)}, ${q(w.name)}, ${q(w.type)}, ${q(w.description)}, ${q(SHARED_WEBSITE)})
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type,
    description = coalesce(nullif(public.workshops.description, ''), excluded.description), website = coalesce(nullif(public.workshops.website, ''), excluded.website);`)
  w.photos.forEach((url, i) => {
    shared.push(`insert into public.workshop_photos (workshop_id, path, position)
  select id, ${q(url)}, ${i} from public.workshops where zone_id = ${q(w.zoneId)}
  and not exists (select 1 from public.workshop_photos p where p.workshop_id = workshops.id and p.path = ${q(url)});`)
  })
}
out.push('\n-- ---------------------------------------------------------------- Ateliers partagés', ...shared.slice(2))
// Ateliers privés (plan « Espaces réservés : 2nd ») : locaux + fiches, relançable
const priv: string[] = [readFileSync(new URL('../supabase/migrations/0006_specialties.sql', import.meta.url), 'utf8') + readFileSync(new URL('../supabase/migrations/0008_prive.sql', import.meta.url), 'utf8').split('-- ateliers loués')[0], '-- Ateliers privés du 2e étage et de la phase C : contours relevés sur le plan « Espaces réservés : 2nd », noms selon la liste des locations.', '-- Relançable : remet les contours et noms d\'origine, sans toucher aux gérants, photos ni descriptions.']
for (const w of PRIVATE_WORKSHOPS) {
  const zid = privateZoneId(w)
  const [x, y] = centroid(w.polygon)
  priv.push(`insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values (${q(zid)}, ${q(w.floorId)}, ${q(w.code)}, ${q('Atelier ' + w.code)}, 'prive', ${x.toFixed(5)}, ${y.toFixed(5)}, ${j(w.polygon)})
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;`)
  const sp = specialtiesOf(w.type)
  for (const x of sp) if (!SPECIALTIES.includes(x)) throw new Error(`Spécialité hors liste : ${x} (${w.code})`)
  const arr = `array[${sp.map(q).join(', ')}]::text[]`
  priv.push(`insert into public.workshops (id, zone_id, name, type, specialties) values (${q('atelier-' + zid)}, ${q(zid)}, ${q(w.name)}, ${q(typeFrom(sp, w.type))}, ${arr})
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;`)
}
out.push('\n-- ---------------------------------------------------------------- Ateliers privés', ...priv.slice(3).filter((l) => l.startsWith('insert into public.workshops')))
out.push(optionsSql)
writeFileSync(new URL('../supabase/setup.sql', import.meta.url), out.join('\n') + '\n')
writeFileSync(new URL('../supabase/ateliers-prives.sql', import.meta.url), priv.join('\n') + '\n')
writeFileSync(new URL('../supabase/ateliers-partages.sql', import.meta.url), shared.join('\n') + '\n')
console.log(`setup.sql : ${demoData.zones.length} locaux, ${demoData.walls.length} murs`)
