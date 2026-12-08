-- LESPACEMAKER · installation complète : coller tout ce fichier dans Supabase > SQL Editor, puis Run.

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

-- LESPACEMAKER · carte des ateliers
-- Schéma initial : étages, versions de plan, zones, ateliers, gérants, photos.
-- À exécuter dans Supabase > SQL Editor (ou via `supabase db push`).

-- ---------------------------------------------------------------- Rôles
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  display_name text,
  role text not null default 'manager' check (role in ('admin', 'manager')),
  created_at timestamptz not null default now()
);

-- Crée automatiquement un profil à l'inscription
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- le tout premier compte créé devient administrateur, les suivants sont gérants
  insert into public.profiles (id, email, role)
  values (new.id, new.email, case when exists (select 1 from public.profiles where role = 'admin') then 'manager' else 'admin' end);
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
$$;

-- ---------------------------------------------------------------- Étages et plans
create table public.floors (
  id text primary key,                -- ex. 'rdc', 'etage2b'
  name text not null,                 -- libellé affiché
  level int not null,                 -- ordre d'empilement, 0 = rez
  created_at timestamptz not null default now()
);

-- Chaque upload de plan crée une version ; une seule est active par étage.
create table public.plan_versions (
  id uuid primary key default gen_random_uuid(),
  floor_id text not null references public.floors (id) on delete cascade,
  path text not null,                 -- chemin dans le bucket 'plans'
  aspect real not null,               -- largeur / hauteur de l'image
  note text,
  is_active boolean not null default false,
  uploaded_by uuid references auth.users (id),
  uploaded_at timestamptz not null default now()
);
create unique index plan_versions_one_active on public.plan_versions (floor_id) where is_active;

create view public.floors_public with (security_invoker = true) as
  select f.id, f.name, f.level, p.path as plan_path, p.aspect as plan_aspect
  from public.floors f
  join public.plan_versions p on p.floor_id = f.id and p.is_active;

-- ---------------------------------------------------------------- Zones et ateliers
create table public.zones (
  id text primary key default gen_random_uuid()::text,
  floor_id text not null references public.floors (id) on delete cascade,
  code text,                          -- numéro de local sur le plan
  label text not null,
  category text not null default 'atelier' check (category in ('atelier', 'commun', 'bureau', 'service')),
  x real not null,                    -- repère, coordonnées normalisées 0..1
  y real not null,
  polygon jsonb,                      -- [[x, y], ...] normalisés, optionnel
  created_at timestamptz not null default now()
);

create table public.workshops (
  id text primary key default gen_random_uuid()::text,
  zone_id text unique references public.zones (id) on delete set null,
  name text not null,
  type text not null default 'Atelier',
  description text,
  website text,
  instagram text,
  updated_at timestamptz not null default now()
);

create table public.workshop_managers (
  workshop_id text not null references public.workshops (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  primary key (workshop_id, user_id)
);

create table public.workshop_photos (
  id uuid primary key default gen_random_uuid(),
  workshop_id text not null references public.workshops (id) on delete cascade,
  path text not null,                 -- chemin dans le bucket 'photos' : <workshop_id>/<fichier>
  caption text,
  position int not null default 0,
  created_at timestamptz not null default now()
);

create function public.manages(w text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.workshop_managers where workshop_id = w and user_id = auth.uid())
$$;

-- ---------------------------------------------------------------- Sécurité (RLS)
alter table public.profiles enable row level security;
alter table public.floors enable row level security;
alter table public.plan_versions enable row level security;
alter table public.zones enable row level security;
alter table public.workshops enable row level security;
alter table public.workshop_managers enable row level security;
alter table public.workshop_photos enable row level security;

-- Lecture publique de la carte
create policy "lecture publique" on public.floors for select using (true);
create policy "lecture publique" on public.plan_versions for select using (true);
create policy "lecture publique" on public.zones for select using (true);
create policy "lecture publique" on public.workshops for select using (true);
create policy "lecture publique" on public.workshop_photos for select using (true);

-- Les admins gèrent tout
create policy "admin" on public.floors for all using (public.is_admin()) with check (public.is_admin());
create policy "admin" on public.plan_versions for all using (public.is_admin()) with check (public.is_admin());
create policy "admin" on public.zones for all using (public.is_admin()) with check (public.is_admin());
create policy "admin" on public.workshops for all using (public.is_admin()) with check (public.is_admin());
create policy "admin" on public.workshop_managers for all using (public.is_admin()) with check (public.is_admin());
create policy "admin" on public.workshop_photos for all using (public.is_admin()) with check (public.is_admin());
create policy "admin" on public.profiles for all using (public.is_admin()) with check (public.is_admin());

-- Chacun voit son profil et ses ateliers
create policy "soi-même" on public.profiles for select using (id = auth.uid());
create policy "soi-même" on public.workshop_managers for select using (user_id = auth.uid());

-- Les gérants modifient la fiche et les photos de leur atelier
create policy "gérant" on public.workshops for update using (public.manages(id)) with check (public.manages(id));
create policy "gérant : ajout" on public.workshop_photos for insert with check (public.manages(workshop_id));
create policy "gérant : modification" on public.workshop_photos for update using (public.manages(workshop_id));
create policy "gérant : suppression" on public.workshop_photos for delete using (public.manages(workshop_id));

-- ---------------------------------------------------------------- Stockage
insert into storage.buckets (id, name, public) values ('plans', 'plans', true), ('photos', 'photos', true)
on conflict (id) do nothing;

create policy "plans : admin" on storage.objects for all
  using (bucket_id = 'plans' and public.is_admin())
  with check (bucket_id = 'plans' and public.is_admin());

create policy "photos : admin" on storage.objects for all
  using (bucket_id = 'photos' and public.is_admin())
  with check (bucket_id = 'photos' and public.is_admin());

create policy "photos : gérant" on storage.objects for all
  using (bucket_id = 'photos' and public.manages((storage.foldername(name))[1]))
  with check (bucket_id = 'photos' and public.manages((storage.foldername(name))[1]));

-- Murs intérieurs dessinés dans l'éditeur (lignes brisées en coordonnées normalisées du plan).
create table public.walls (
  id text primary key default gen_random_uuid()::text,
  floor_id text not null references public.floors (id) on delete cascade,
  points jsonb not null,              -- [[x, y], [x, y], ...]
  updated_at timestamptz not null default now()
);
alter table public.walls enable row level security;
create policy "lecture publique" on public.walls for select using (true);
create policy "admin" on public.walls for all using (public.is_admin()) with check (public.is_admin());


-- Calage des plans uploadés et activation d'une version.
-- rect = [x0, y0, x1, y1] : rectangle couvert par l'image dans le cadrage commun des plans (0..1).
alter table public.plan_versions add column if not exists rect jsonb not null default '[0, 0, 1, 1]'::jsonb;

create or replace view public.floors_public with (security_invoker = true) as
  select f.id, f.name, f.level, p.path as plan_path, p.aspect as plan_aspect, p.id as plan_id, p.rect as plan_rect
  from public.floors f
  join public.plan_versions p on p.floor_id = f.id and p.is_active;

-- Rend une version active (et désactive l'ancienne) en une seule opération. Réservé aux admins par RLS.
create or replace function public.activate_plan(v uuid) returns void
language plpgsql as $$
declare f text;
begin
  select floor_id into f from public.plan_versions where id = v;
  update public.plan_versions set is_active = false where floor_id = f and is_active and id <> v;
  update public.plan_versions set is_active = true where id = v;
end $$;

-- Droits d'accès de l'API : les nouveaux projets Supabase ne les donnent plus automatiquement.
-- Les règles RLS décident ensuite qui peut lire ou modifier quoi.
grant usage on schema public to anon, authenticated;
grant select on public.floors, public.plan_versions, public.floors_public, public.zones, public.workshops,
  public.workshop_photos, public.walls to anon, authenticated;
grant select, insert, update, delete on public.floors, public.plan_versions, public.zones, public.workshops,
  public.workshop_managers, public.workshop_photos, public.walls, public.profiles to authenticated;
grant execute on function public.is_admin(), public.manages(text), public.activate_plan(uuid) to anon, authenticated;

-- Gérants d'atelier : l'admin donne l'accès à un atelier par courriel.
-- Si la personne n'a pas encore de compte, l'invitation l'attend et s'applique à son inscription.
-- Ce script peut être relancé sans erreur.

create table if not exists public.workshop_invites (
  workshop_id text not null references public.workshops (id) on delete cascade,
  email text not null,
  created_at timestamptz not null default now(),
  primary key (workshop_id, email)
);
alter table public.workshop_invites enable row level security;
drop policy if exists "admin" on public.workshop_invites;
create policy "admin" on public.workshop_invites for all using (public.is_admin()) with check (public.is_admin());

-- À l'inscription : profil (le premier compte devient admin) et application des invitations en attente
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, role)
  values (new.id, new.email, case when exists (select 1 from public.profiles where role = 'admin') then 'manager' else 'admin' end);
  insert into public.workshop_managers (workshop_id, user_id)
    select workshop_id, new.id from public.workshop_invites where lower(email) = lower(new.email)
    on conflict do nothing;
  delete from public.workshop_invites where lower(email) = lower(new.email);
  return new;
end $$;

-- Qui a accès à quoi (admin seulement) : gérants actifs et invitations en attente
create or replace function public.workshop_access()
returns table (workshop_id text, email text, pending boolean)
language sql stable security definer set search_path = public as $$
  select m.workshop_id, p.email, false from public.workshop_managers m join public.profiles p on p.id = m.user_id
  where public.is_admin()
  union all
  select i.workshop_id, i.email, true from public.workshop_invites i
  where public.is_admin()
  order by 2
$$;

-- Donner l'accès à un atelier : lien direct si le compte existe, sinon invitation
create or replace function public.grant_workshop(w text, mail text) returns text
language plpgsql security definer set search_path = public as $$
declare uid uuid;
begin
  if not public.is_admin() then raise exception 'Réservé aux organisateurs'; end if;
  if not exists (select 1 from public.workshops where id = w) then
    raise exception 'Atelier pas encore enregistré, réessaie dans un instant';
  end if;
  mail := lower(trim(mail));
  select id into uid from public.profiles where lower(email) = mail;
  if uid is null then
    insert into public.workshop_invites (workshop_id, email) values (w, mail) on conflict do nothing;
    return 'invité';
  end if;
  insert into public.workshop_managers (workshop_id, user_id) values (w, uid) on conflict do nothing;
  return 'ajouté';
end $$;

create or replace function public.revoke_workshop(w text, mail text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Réservé aux organisateurs'; end if;
  mail := lower(trim(mail));
  delete from public.workshop_invites where workshop_id = w and lower(email) = mail;
  delete from public.workshop_managers m using public.profiles p
    where m.workshop_id = w and m.user_id = p.id and lower(p.email) = mail;
end $$;

grant select, insert, update, delete on public.workshop_invites to authenticated;
grant execute on function public.workshop_access(), public.grant_workshop(text, text), public.revoke_workshop(text, text) to authenticated;

-- Spécialités (liste fermée) et ateliers partagés dont l'atelier fait partie. Relançable.
alter table public.workshops add column if not exists specialties text[] not null default '{}';
alter table public.workshops add column if not exists memberships text[] not null default '{}';

-- Invitations d'admin par courriel : si la personne a déjà un compte, elle devient admin tout de suite ;
-- sinon, elle le devient en créant son compte avec ce courriel. Relançable.

create table if not exists public.admin_invites (
  email text primary key,
  invited_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.admin_invites enable row level security;
drop policy if exists "admin" on public.admin_invites;
create policy "admin" on public.admin_invites for all using (public.is_admin()) with check (public.is_admin());

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, role)
  values (new.id, new.email,
    case when not exists (select 1 from public.profiles where role = 'admin')
           or exists (select 1 from public.admin_invites where lower(email) = lower(new.email))
         then 'admin' else 'manager' end);
  delete from public.admin_invites where lower(email) = lower(new.email);
  insert into public.workshop_managers (workshop_id, user_id)
    select workshop_id, new.id from public.workshop_invites where lower(email) = lower(new.email)
    on conflict do nothing;
  delete from public.workshop_invites where lower(email) = lower(new.email);
  return new;
end $$;

create or replace function public.invite_admin(mail text) returns text
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Réservé aux organisateurs'; end if;
  mail := lower(trim(mail));
  if exists (select 1 from public.profiles where lower(email) = mail) then
    update public.profiles set role = 'admin' where lower(email) = mail;
    return 'promu';
  end if;
  insert into public.admin_invites (email, invited_by) values (mail, auth.uid()) on conflict do nothing;
  return 'invité';
end $$;

grant select, insert, update, delete on public.admin_invites to authenticated;
grant execute on function public.invite_admin(text) to authenticated;

-- Catégorie « Ateliers privés » : les ateliers loués et les zones qui les regroupent. Relançable.
alter table public.zones drop constraint if exists zones_category_check;
alter table public.zones add constraint zones_category_check
  check (category in ('atelier', 'prive', 'commun', 'bureau', 'corridor', 'escalier', 'sortie', 'secours', 'toilettes', 'conciergerie', 'vide', 'service'));


-- Corridors et escaliers : deux nouvelles catégories de locaux, dessinables dans l'éditeur. Relançable.
alter table public.zones drop constraint if exists zones_category_check;
alter table public.zones add constraint zones_category_check
  check (category in ('atelier', 'prive', 'commun', 'bureau', 'corridor', 'escalier', 'sortie', 'secours', 'toilettes', 'conciergerie', 'vide', 'service'));


-- Réglages d'un escalier (monte ou descend, sens, orientation des marches). Relançable.
alter table public.zones add column if not exists stairs jsonb;

-- Retours des visiteurs (bouton « Un commentaire ? » de la carte). Tout le monde peut écrire ; seuls les admins lisent. Relançable.
create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  message text not null check (char_length(message) between 3 and 2000),
  email text check (email is null or char_length(email) <= 200),
  context text check (context is null or char_length(context) <= 300),
  done boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.feedback enable row level security;
drop policy if exists "envoi public" on public.feedback;
drop policy if exists "admin" on public.feedback;
create policy "envoi public" on public.feedback for insert with check (done = false);
create policy "admin" on public.feedback for all using (public.is_admin()) with check (public.is_admin());

grant insert on public.feedback to anon, authenticated;
grant select, update, delete on public.feedback to authenticated;

-- Sorties de secours : nouvelle catégorie de local (petit carré placé sur la porte). Relançable.
alter table public.zones drop constraint if exists zones_category_check;
alter table public.zones add constraint zones_category_check
  check (category in ('atelier', 'prive', 'commun', 'bureau', 'corridor', 'escalier', 'sortie', 'secours', 'toilettes', 'conciergerie', 'vide', 'service'));

-- Connexion Authentik (OIDC). Relançable.
-- 1) Seules les personnes invitées (admin ou gérant d'atelier) peuvent créer un compte, par Authentik comme par mot de passe.
--    Exception : tant qu'il n'y a aucun admin, le premier compte peut se créer (il devient admin, comme avant).
--    Un compte déjà inscrit avec le même courriel (vérifié côté Authentik) est rattaché par Supabase : pas de nouveau compte, donc pas concerné.
-- 2) Récapitulatif : quels comptes se sont déjà connectés avec Authentik.

create or replace function public.guard_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.profiles where role = 'admin')
     and not exists (select 1 from public.admin_invites where lower(email) = lower(new.email))
     and not exists (select 1 from public.workshop_invites where lower(email) = lower(new.email))
  then
    raise exception 'Aucune invitation pour %', new.email;
  end if;
  return new;
end $$;

drop trigger if exists before_auth_user_created on auth.users;
create trigger before_auth_user_created
  before insert on auth.users
  for each row execute function public.guard_new_user();

-- Modes de connexion de chaque compte (admin seulement)
create or replace function public.account_logins()
returns table (id uuid, providers text[], last_sign_in_at timestamptz)
language sql stable security definer set search_path = public, auth as $$
  select u.id,
         coalesce(array_agg(distinct i.provider) filter (where i.provider is not null), '{}'),
         u.last_sign_in_at
  from auth.users u
  left join auth.identities i on i.user_id = u.id
  where public.is_admin()
  group by u.id
$$;

grant execute on function public.account_logins() to authenticated;

-- Premiers soins : nouvelle catégorie de repère (petit carré, croix verte sur la carte). Relançable.
alter table public.zones drop constraint if exists zones_category_check;
alter table public.zones add constraint zones_category_check
  check (category in ('atelier', 'prive', 'commun', 'bureau', 'corridor', 'escalier', 'sortie', 'secours', 'toilettes', 'conciergerie', 'vide', 'service'));

-- Murs extérieurs du bâtiment modifiables dans l'éditeur : un mur « contour » est un contour fermé de dalle.
-- Tant qu'un contour n'a pas été modifié, la carte utilise le relevé intégré au code. Relançable.
alter table public.walls add column if not exists contour boolean not null default false;

-- Nouveaux types : « vide » (ouverture dans le plancher, ex. mezzanine), repères Toilettes et Conciergerie. Relançable.
alter table public.zones drop constraint if exists zones_category_check;
alter table public.zones add constraint zones_category_check
  check (category in ('atelier', 'prive', 'commun', 'bureau', 'corridor', 'escalier', 'sortie', 'secours', 'toilettes', 'conciergerie', 'vide', 'service'));


-- ---------------------------------------------------------------- Données de départ
insert into public.floors (id, name, level) values ('rdc', 'Rez', 0);
insert into public.plan_versions (floor_id, path, aspect, note, is_active) values ('rdc', 'bundled:rdc.webp', 1.4386, 'Plans d''architecte, directive 11 (mai 2026)', true);
insert into public.floors (id, name, level) values ('etage2b', '2e · Mezzanine', 1);
insert into public.plan_versions (floor_id, path, aspect, note, is_active) values ('etage2b', 'bundled:etage2b.webp', 1.4386, 'Plans d''architecte, directive 11 (mai 2026)', true);
insert into public.floors (id, name, level) values ('etage2c', 'Phase C', 2);
insert into public.plan_versions (floor_id, path, aspect, note, is_active) values ('etage2c', 'bundled:etage2c.webp', 1.4386, 'Plans d''architecte, directive 11 (mai 2026)', true);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('rdc-101d', 'rdc', '101d', 'Corridor', 'corridor', 0.84550, 0.45689, '[[0.79,0.39],[0.93,0.39],[0.93,0.46],[0.855,0.46],[0.855,0.555],[0.79,0.555]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('rdc-103b', 'rdc', '103b', 'Atelier bois / sablage', 'atelier', 0.69250, 0.84250, '[[0.595,0.78],[0.79,0.78],[0.79,0.905],[0.595,0.905]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('rdc-100', 'rdc', '100', 'Vestibule', 'service', 0.90250, 0.85750, '[[0.885,0.84],[0.92,0.84],[0.92,0.875],[0.885,0.875]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('rdc-101e', 'rdc', '101e', 'Serveurs', 'service', 0.81250, 0.89000, '[[0.79,0.875],[0.835,0.875],[0.835,0.905],[0.79,0.905]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('rdc-105a', 'rdc', '105a', 'Métal usinage', 'atelier', 0.52250, 0.83750, '[[0.45,0.77],[0.595,0.77],[0.595,0.905],[0.45,0.905]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('rdc-101b', 'rdc', '101b', 'Atelier vélo', 'atelier', 0.83750, 0.81250, '[[0.79,0.75],[0.885,0.75],[0.885,0.875],[0.79,0.875]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('rdc-114', 'rdc', '114', 'Rangement', 'service', 0.20500, 0.81500, '[[0.185,0.77],[0.225,0.77],[0.225,0.86],[0.185,0.86]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('rdc-112', 'rdc', '112', 'Booth', 'atelier', 0.16250, 0.83750, '[[0.14,0.77],[0.185,0.77],[0.185,0.905],[0.14,0.905]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('rdc-113', 'rdc', '113', 'Toilettes', 'service', 0.28500, 0.79750, '[[0.255,0.735],[0.315,0.735],[0.315,0.86],[0.255,0.86]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('rdc-111', 'rdc', '111', 'Studio / montage vidéo', 'atelier', 0.09500, 0.83750, '[[0.05,0.77],[0.14,0.77],[0.14,0.905],[0.05,0.905]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('rdc-101a', 'rdc', '101a', 'Lobby', 'commun', 0.86246, 0.70228, '[[0.79,0.62],[0.92,0.62],[0.92,0.84],[0.885,0.84],[0.885,0.75],[0.79,0.75]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('rdc-105b', 'rdc', '105b', 'Forge', 'atelier', 0.55000, 0.72500, '[[0.505,0.68],[0.595,0.68],[0.595,0.77],[0.505,0.77]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('rdc-116', 'rdc', '116', 'Conc.', 'service', 0.32750, 0.75500, '[[0.315,0.735],[0.34,0.735],[0.34,0.775],[0.315,0.775]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('rdc-105', 'rdc', '105', 'Atelier métal', 'atelier', 0.44705, 0.68110, '[[0.375,0.525],[0.595,0.525],[0.595,0.68],[0.505,0.68],[0.505,0.77],[0.45,0.77],[0.45,0.905],[0.345,0.905],[0.345,0.575],[0.375,0.575]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('rdc-115', 'rdc', '115', 'Salon / café des membres', 'commun', 0.29750, 0.69500, '[[0.255,0.655],[0.34,0.655],[0.34,0.735],[0.255,0.735]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('rdc-103', 'rdc', '103', 'Atelier bois', 'atelier', 0.69250, 0.58500, '[[0.595,0.39],[0.79,0.39],[0.79,0.78],[0.595,0.78]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('rdc-110', 'rdc', '110', 'Espace grands projets - salle-multi', 'commun', 0.17577, 0.54214, '[[0.05,0.355],[0.3,0.302],[0.3,0.53],[0.32,0.53],[0.32,0.655],[0.255,0.655],[0.255,0.77],[0.05,0.77]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('rdc-101c', 'rdc', '101c', 'Cuisine', 'commun', 0.85500, 0.58750, '[[0.79,0.555],[0.92,0.555],[0.92,0.62],[0.79,0.62]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('rdc-102', 'rdc', '102', 'Toilettes', 'service', 0.88750, 0.50750, '[[0.855,0.46],[0.92,0.46],[0.92,0.555],[0.855,0.555]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('rdc-108a', 'rdc', '108a', 'Sandblast', 'atelier', 0.36000, 0.55000, '[[0.345,0.525],[0.375,0.525],[0.375,0.575],[0.345,0.575]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('rdc-108', 'rdc', '108', 'Finition extract.', 'atelier', 0.38500, 0.45750, '[[0.345,0.39],[0.425,0.39],[0.425,0.525],[0.345,0.525]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('rdc-107', 'rdc', '107', 'Finition', 'atelier', 0.51000, 0.45750, '[[0.425,0.39],[0.595,0.39],[0.595,0.525],[0.425,0.525]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('rdc-104', 'rdc', '104', 'Entreposage membres', 'commun', 0.78750, 0.35250, '[[0.645,0.315],[0.93,0.315],[0.93,0.39],[0.645,0.39]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('rdc-104a', 'rdc', '104a', 'Dépoussièreur', 'service', 0.62000, 0.35250, '[[0.595,0.315],[0.645,0.315],[0.645,0.39],[0.595,0.39]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-206', 'etage2b', '206', 'Bureau', 'bureau', 0.90250, 0.88000, '[[0.875,0.855],[0.93,0.855],[0.93,0.905],[0.875,0.905]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-200c', 'etage2b', '200c', 'Ateliers', 'prive', 0.76250, 0.84000, '[[0.68,0.775],[0.845,0.775],[0.845,0.905],[0.68,0.905]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-210b', 'etage2b', '210b', 'Couture', 'atelier', 0.64500, 0.78000, '[[0.61,0.655],[0.68,0.655],[0.68,0.905],[0.61,0.905]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-204', 'etage2b', '204', 'Bureau', 'bureau', 0.88750, 0.81250, '[[0.845,0.77],[0.93,0.77],[0.93,0.855],[0.845,0.855]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-202a', 'etage2b', '202a', 'Dry room', 'atelier', 0.76250, 0.75750, '[[0.73,0.74],[0.795,0.74],[0.795,0.775],[0.73,0.775]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-200b', 'etage2b', '200b', 'Sérigraphie', 'atelier', 0.87000, 0.58250, '[[0.81,0.52],[0.93,0.52],[0.93,0.645],[0.81,0.645]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-210a', 'etage2b', '210a', 'Cuir', 'atelier', 0.57250, 0.78000, '[[0.535,0.655],[0.61,0.655],[0.61,0.905],[0.535,0.905]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-203', 'etage2b', '203', 'Wc', 'service', 0.81500, 0.71250, '[[0.795,0.65],[0.835,0.65],[0.835,0.775],[0.795,0.775]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-212', 'etage2b', '212', 'Céramique', 'atelier', 0.46750, 0.78000, '[[0.4,0.655],[0.535,0.655],[0.535,0.905],[0.4,0.905]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-201a', 'etage2b', '201a', 'Chambre noire', 'atelier', 0.70500, 0.73750, '[[0.68,0.7],[0.73,0.7],[0.73,0.775],[0.68,0.775]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-211', 'etage2b', '211', 'Salle réunion', 'commun', 0.37250, 0.85750, '[[0.345,0.81],[0.4,0.81],[0.4,0.905],[0.345,0.905]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-202', 'etage2b', '202', 'Sérigra. salle d''eau', 'atelier', 0.76250, 0.69500, '[[0.73,0.65],[0.795,0.65],[0.795,0.74],[0.73,0.74]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-201', 'etage2b', '201', 'Photo argentique', 'atelier', 0.70500, 0.67500, '[[0.68,0.65],[0.73,0.65],[0.73,0.7],[0.68,0.7]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-212B', 'etage2b', '212B', 'Glaçure', 'atelier', 0.37250, 0.78750, '[[0.345,0.765],[0.4,0.765],[0.4,0.81],[0.345,0.81]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-212A', 'etage2b', '212A', 'Fours', 'atelier', 0.37250, 0.71000, '[[0.345,0.655],[0.4,0.655],[0.4,0.765],[0.345,0.765]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-132', 'etage2b', '132', 'Salle électr', 'service', 0.29500, 0.69750, '[[0.27,0.665],[0.32,0.665],[0.32,0.73],[0.27,0.73]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-210', 'etage2b', '210', 'Ateliers', 'prive', 0.54723, 0.54873, '[[0.43,0.47],[0.535,0.47],[0.535,0.39],[0.6,0.39],[0.6,0.53],[0.68,0.53],[0.68,0.645],[0.43,0.645]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-130', 'etage2b', '130', 'Mezzanine', 'commun', 0.16670, 0.66306, '[[0.06,0.445],[0.27,0.398],[0.27,0.905],[0.06,0.905]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-200a', 'etage2b', '200a', 'Impression, reliure, papier', 'atelier', 0.87000, 0.45500, '[[0.81,0.39],[0.93,0.39],[0.93,0.52],[0.81,0.52]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-213', 'etage2b', '213', 'Moulage', 'atelier', 0.64000, 0.46000, '[[0.6,0.39],[0.68,0.39],[0.68,0.53],[0.6,0.53]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-131', 'etage2b', '131', 'Salle asc.', 'service', 0.29500, 0.64250, '[[0.27,0.62],[0.32,0.62],[0.32,0.665],[0.27,0.665]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-216', 'etage2b', '216', 'Wc', 'service', 0.39250, 0.49500, '[[0.38,0.47],[0.405,0.47],[0.405,0.52],[0.38,0.52]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-217', 'etage2b', '217', 'Corridor', 'corridor', 0.39453, 0.55264, '[[0.405,0.39],[0.43,0.39],[0.43,0.645],[0.345,0.645],[0.345,0.52],[0.405,0.52]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-210C', 'etage2b', '210C', 'Joaillerie', 'atelier', 0.45500, 0.43000, '[[0.43,0.39],[0.48,0.39],[0.48,0.47],[0.43,0.47]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-210D', 'etage2b', '210D', 'Plastique / hotte commmune', 'atelier', 0.50750, 0.43000, '[[0.48,0.39],[0.535,0.39],[0.535,0.47],[0.48,0.47]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-215', 'etage2b', '215', 'Wc', 'service', 0.39250, 0.43000, '[[0.38,0.39],[0.405,0.39],[0.405,0.47],[0.38,0.47]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-209', 'etage2b', '209', 'Réunion / formation', 'commun', 0.87500, 0.35250, '[[0.82,0.315],[0.93,0.315],[0.93,0.39],[0.82,0.39]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-214', 'etage2b', '214', 'Concierge', 'service', 0.36250, 0.40750, '[[0.345,0.39],[0.38,0.39],[0.38,0.425],[0.345,0.425]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-208', 'etage2b', '208', 'Entreposage membres', 'commun', 0.70750, 0.35250, '[[0.595,0.315],[0.82,0.315],[0.82,0.39],[0.595,0.39]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2c-256', 'etage2c', '256', 'Salle', 'service', 0.32250, 0.88250, '[[0.3,0.86],[0.345,0.86],[0.345,0.905],[0.3,0.905]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2c-251', 'etage2c', '251', 'Verre à chaud', 'atelier', 0.23500, 0.80250, '[[0.165,0.745],[0.305,0.745],[0.305,0.86],[0.165,0.86]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2c-250A', 'etage2c', '250A', 'Salon créatifs', 'commun', 0.32500, 0.70250, '[[0.305,0.645],[0.345,0.645],[0.345,0.76],[0.305,0.76]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2c-252', 'etage2c', '252', '3d / électronique', 'atelier', 0.11000, 0.80000, '[[0.055,0.695],[0.165,0.695],[0.165,0.905],[0.055,0.905]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2c-253', 'etage2c', '253', 'Wc', 'service', 0.27750, 0.69500, '[[0.25,0.645],[0.305,0.645],[0.305,0.745],[0.25,0.745]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2c-250', 'etage2c', '250', 'Ateliers', 'prive', 0.22364, 0.56951, '[[0.165,0.381],[0.2,0.365],[0.2,0.445],[0.3,0.445],[0.3,0.645],[0.25,0.645],[0.25,0.745],[0.165,0.745]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2c-254', 'etage2c', '254', 'Verre à froid', 'atelier', 0.09411, 0.47864, '[[0.055,0.43],[0.13,0.396],[0.13,0.545],[0.055,0.545]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2c-255', 'etage2c', '255', 'Sandblast', 'atelier', 0.14778, 0.46669, '[[0.13,0.396],[0.165,0.381],[0.165,0.545],[0.13,0.545]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2c-250B', 'etage2c', '250B', 'Verre / néon / chalumeau', 'atelier', 0.25366, 0.39293, '[[0.2,0.365],[0.3,0.32],[0.3,0.445],[0.2,0.445]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-reserves-a', 'etage2b', null, 'Espaces réservés', 'prive', 0.74500, 0.51750, '[[0.68,0.39],[0.81,0.39],[0.81,0.645],[0.68,0.645]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-reserves-a2', 'etage2b', null, 'Espaces réservés', 'prive', 0.88750, 0.71000, '[[0.845,0.65],[0.93,0.65],[0.93,0.77],[0.845,0.77]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-a001', 'etage2b', 'A001', 'Atelier A001', 'prive', 0.72345, 0.42165, '[[0.7028,0.3929],[0.7441,0.3929],[0.7441,0.4504],[0.7028,0.4504]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-a002', 'etage2b', 'A002', 'Atelier A002', 'prive', 0.77080, 0.42165, '[[0.7499,0.3929],[0.7917,0.3929],[0.7917,0.4504],[0.7499,0.4504]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-a003', 'etage2b', 'A003', 'Atelier A003', 'prive', 0.81675, 0.42165, '[[0.7961,0.3929],[0.8374,0.3929],[0.8374,0.4504],[0.7961,0.4504]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-a004', 'etage2b', 'A004', 'Atelier A004', 'prive', 0.72345, 0.51365, '[[0.7028,0.4849],[0.7441,0.4849],[0.7441,0.5424],[0.7028,0.5424]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-a005', 'etage2b', 'A005', 'Atelier A005', 'prive', 0.77015, 0.49770, '[[0.7486,0.4849],[0.7917,0.4849],[0.7917,0.5105],[0.7486,0.5105]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-a006', 'etage2b', 'A006', 'Atelier A006', 'prive', 0.81585, 0.49770, '[[0.7943,0.4849],[0.8374,0.4849],[0.8374,0.5105],[0.7943,0.5105]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-a007', 'etage2b', 'A007', 'Atelier A007', 'prive', 0.81585, 0.56250, '[[0.7943,0.5168],[0.8374,0.5168],[0.8374,0.6082],[0.7943,0.6082]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-a008', 'etage2b', 'A008', 'Atelier A008', 'prive', 0.76970, 0.56250, '[[0.7486,0.5168],[0.7908,0.5168],[0.7908,0.6082],[0.7486,0.6082]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-a009', 'etage2b', 'A009', 'Atelier A009', 'prive', 0.72345, 0.58040, '[[0.7028,0.5526],[0.7441,0.5526],[0.7441,0.6082],[0.7028,0.6082]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-a010', 'etage2b', 'A010', 'Atelier A010', 'prive', 0.72010, 0.81905, '[[0.7028,0.7839],[0.7374,0.7839],[0.7374,0.8542],[0.7028,0.8542]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-a011', 'etage2b', 'A011', 'Atelier A011', 'prive', 0.75345, 0.81905, '[[0.7383,0.7839],[0.7686,0.7839],[0.7686,0.8542],[0.7383,0.8542]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-a012', 'etage2b', 'A012', 'Atelier A012', 'prive', 0.79010, 0.81425, '[[0.7739,0.7839],[0.8063,0.7839],[0.8063,0.8446],[0.7739,0.8446]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-a013', 'etage2b', 'A013', 'Atelier A013', 'prive', 0.84500, 0.67845, '[[0.8317,0.6497],[0.8583,0.6497],[0.8583,0.7072],[0.8317,0.7072]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-a014', 'etage2b', 'A014', 'Atelier A014', 'prive', 0.87345, 0.67845, '[[0.8601,0.6497],[0.8868,0.6497],[0.8868,0.7072],[0.8601,0.7072]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-a015', 'etage2b', 'A015', 'Atelier A015', 'prive', 0.90190, 0.67845, '[[0.8886,0.6497],[0.9152,0.6497],[0.9152,0.7072],[0.8886,0.7072]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-a016', 'etage2b', 'A016', 'Atelier A016', 'prive', 0.84500, 0.73790, '[[0.8317,0.7149],[0.8583,0.7149],[0.8583,0.7609],[0.8317,0.7609]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-a017', 'etage2b', 'A017', 'Atelier A017', 'prive', 0.87345, 0.73790, '[[0.8601,0.7149],[0.8868,0.7149],[0.8868,0.7609],[0.8601,0.7609]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-a018', 'etage2b', 'A018', 'Atelier A018', 'prive', 0.90190, 0.73790, '[[0.8886,0.7149],[0.9152,0.7149],[0.9152,0.7609],[0.8886,0.7609]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-b001', 'etage2b', 'B001', 'Atelier B001', 'prive', 0.44320, 0.51010, '[[0.421,0.4804],[0.4654,0.4804],[0.4654,0.5398],[0.421,0.5398]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-b002', 'etage2b', 'B002', 'Atelier B002', 'prive', 0.47990, 0.51010, '[[0.4677,0.4804],[0.4921,0.4804],[0.4921,0.5398],[0.4677,0.5398]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-b003', 'etage2b', 'B003', 'Atelier B003', 'prive', 0.50700, 0.51010, '[[0.4952,0.4804],[0.5188,0.4804],[0.5188,0.5398],[0.4952,0.5398]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-b004', 'etage2b', 'B004', 'Atelier B004', 'prive', 0.49370, 0.57625, '[[0.4686,0.5462],[0.5188,0.5462],[0.5188,0.6063],[0.4686,0.6063]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-b005', 'etage2b', 'B005', 'Atelier B005', 'prive', 0.44320, 0.57625, '[[0.421,0.5462],[0.4654,0.5462],[0.4654,0.6063],[0.421,0.6063]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-b006', 'etage2b', 'B006', 'Atelier B006', 'prive', 0.63235, 0.47595, '[[0.6197,0.4312],[0.645,0.4312],[0.645,0.5207],[0.6197,0.5207]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-b007', 'etage2b', 'B007', 'Atelier B007', 'prive', 0.60520, 0.47595, '[[0.593,0.4312],[0.6174,0.4312],[0.6174,0.5207],[0.593,0.5207]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-b008', 'etage2b', 'B008', 'Atelier B008', 'prive', 0.56635, 0.46060, '[[0.5428,0.4312],[0.5899,0.4312],[0.5899,0.49],[0.5428,0.49]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-b009', 'etage2b', 'B009', 'Atelier B009', 'prive', 0.56700, 0.52290, '[[0.5441,0.4951],[0.5899,0.4951],[0.5899,0.5507],[0.5441,0.5507]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-b010', 'etage2b', 'B010', 'Atelier B010', 'prive', 0.56700, 0.58265, '[[0.5441,0.5571],[0.5899,0.5571],[0.5899,0.6082],[0.5441,0.6082]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-b011', 'etage2b', 'B011', 'Atelier B011', 'prive', 0.61875, 0.56765, '[[0.5943,0.5271],[0.6432,0.5271],[0.6432,0.6082],[0.5943,0.6082]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-b012', 'etage2b', 'B012', 'Atelier B012', 'prive', 0.66855, 0.56765, '[[0.645,0.5271],[0.6921,0.5271],[0.6921,0.6082],[0.645,0.6082]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-b013', 'etage2b', 'B013', 'Atelier B013', 'prive', 0.42275, 0.68805, '[[0.4094,0.6638],[0.4361,0.6638],[0.4361,0.7123],[0.4094,0.7123]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-b014', 'etage2b', 'B014', 'Atelier B014', 'prive', 0.45010, 0.68805, '[[0.4374,0.6638],[0.4628,0.6638],[0.4628,0.7123],[0.4374,0.7123]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-b015', 'etage2b', 'B015', 'Atelier B015', 'prive', 0.49075, 0.68805, '[[0.4641,0.6638],[0.5174,0.6638],[0.5174,0.7123],[0.4641,0.7123]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-b016', 'etage2b', 'B016', 'Atelier B016', 'prive', 0.67345, 0.67590, '[[0.6539,0.6446],[0.693,0.6446],[0.693,0.7072],[0.6539,0.7072]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-b017', 'etage2b', 'B017', 'Atelier B017', 'prive', 0.62100, 0.67625, '[[0.5899,0.6485],[0.6521,0.6485],[0.6521,0.704],[0.5899,0.704]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-b018', 'etage2b', 'B018', 'Atelier B018', 'prive', 0.56570, 0.67590, '[[0.5428,0.6446],[0.5886,0.6446],[0.5886,0.7072],[0.5428,0.7072]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-b019', 'etage2b', 'B019', 'Atelier B019', 'prive', 0.56475, 0.74105, '[[0.5441,0.7123],[0.5854,0.7123],[0.5854,0.7698],[0.5441,0.7698]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-b020', 'etage2b', 'B020', 'Atelier B020', 'prive', 0.60970, 0.74105, '[[0.5908,0.7123],[0.6286,0.7123],[0.6286,0.7698],[0.5908,0.7698]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-b021', 'etage2b', 'B021', 'Atelier B021', 'prive', 0.66235, 0.74105, '[[0.6317,0.7123],[0.693,0.7123],[0.693,0.7698],[0.6317,0.7698]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2c-c001', 'etage2c', 'C001', 'Atelier C001', 'prive', 0.16783, 0.42280, '[[0.1432,0.4082],[0.1797,0.3923],[0.193,0.4389],[0.1543,0.4517]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2c-c002', 'etage2c', 'C002', 'Atelier C002', 'prive', 0.19949, 0.50148, '[[0.1632,0.4945],[0.2286,0.4645],[0.2286,0.5251],[0.1632,0.5251]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2c-c003', 'etage2c', 'C003', 'Atelier C003', 'prive', 0.24293, 0.49133, '[[0.2299,0.4638],[0.2552,0.4517],[0.2552,0.5251],[0.2299,0.5251]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2c-c004', 'etage2c', 'C004', 'Atelier C004', 'prive', 0.27175, 0.50305, '[[0.2566,0.4517],[0.2863,0.4376],[0.2863,0.5616],[0.2566,0.5616]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2c-c005', 'etage2c', 'C005', 'Atelier C005', 'prive', 0.27185, 0.60565, '[[0.2574,0.5648],[0.2863,0.5648],[0.2863,0.6465],[0.2574,0.6465]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2c-c006', 'etage2c', 'C006', 'Atelier C006', 'prive', 0.24370, 0.60565, '[[0.2317,0.5648],[0.2557,0.5648],[0.2557,0.6465],[0.2317,0.6465]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2c-c007', 'etage2c', 'C007', 'Atelier C007', 'prive', 0.21345, 0.62640, '[[0.1961,0.6082],[0.2308,0.6082],[0.2308,0.6446],[0.1961,0.6446]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2c-c008', 'etage2c', 'C008', 'Atelier C008', 'prive', 0.17920, 0.62640, '[[0.1641,0.6082],[0.1943,0.6082],[0.1943,0.6446],[0.1641,0.6446]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2c-c009', 'etage2c', 'C009', 'Atelier C009', 'prive', 0.19745, 0.58490, '[[0.1641,0.568],[0.2308,0.568],[0.2308,0.6018],[0.1641,0.6018]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2c-c010', 'etage2c', 'C010', 'Atelier C010', 'prive', 0.19745, 0.54435, '[[0.1641,0.5271],[0.2308,0.5271],[0.2308,0.5616],[0.1641,0.5616]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2c-c011', 'etage2c', 'C011', 'Atelier C011', 'prive', 0.24075, 0.70405, '[[0.2263,0.6817],[0.2552,0.6817],[0.2552,0.7264],[0.2263,0.7264]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2c-c012', 'etage2c', 'C012', 'Atelier C012', 'prive', 0.20990, 0.70405, '[[0.1952,0.6817],[0.2246,0.6817],[0.2246,0.7264],[0.1952,0.7264]]'::jsonb);
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2c-c013', 'etage2c', 'C013', 'Atelier C013', 'prive', 0.17875, 0.70405, '[[0.1641,0.6817],[0.1934,0.6817],[0.1934,0.7264],[0.1641,0.7264]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-0', 'rdc', '[[0.79,0.39],[0.93,0.39]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-1', 'rdc', '[[0.93,0.39],[0.93,0.46]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-2', 'rdc', '[[0.93,0.46],[0.855,0.46]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-3', 'rdc', '[[0.855,0.46],[0.855,0.555]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-4', 'rdc', '[[0.855,0.555],[0.79,0.555]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-5', 'rdc', '[[0.79,0.555],[0.79,0.39]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-6', 'rdc', '[[0.595,0.78],[0.79,0.78]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-7', 'rdc', '[[0.79,0.78],[0.79,0.905]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-8', 'rdc', '[[0.79,0.905],[0.595,0.905]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-9', 'rdc', '[[0.595,0.905],[0.595,0.78]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-10', 'rdc', '[[0.885,0.84],[0.92,0.84]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-11', 'rdc', '[[0.92,0.84],[0.92,0.875]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-12', 'rdc', '[[0.92,0.875],[0.885,0.875]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-13', 'rdc', '[[0.885,0.875],[0.885,0.84]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-14', 'rdc', '[[0.79,0.875],[0.835,0.875]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-15', 'rdc', '[[0.835,0.875],[0.835,0.905]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-16', 'rdc', '[[0.835,0.905],[0.79,0.905]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-17', 'rdc', '[[0.79,0.905],[0.79,0.875]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-18', 'rdc', '[[0.45,0.77],[0.595,0.77]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-19', 'rdc', '[[0.595,0.77],[0.595,0.905]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-20', 'rdc', '[[0.595,0.905],[0.45,0.905]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-21', 'rdc', '[[0.45,0.905],[0.45,0.77]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-22', 'rdc', '[[0.79,0.75],[0.885,0.75]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-23', 'rdc', '[[0.885,0.75],[0.885,0.875]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-24', 'rdc', '[[0.885,0.875],[0.79,0.875]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-25', 'rdc', '[[0.79,0.875],[0.79,0.75]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-26', 'rdc', '[[0.185,0.77],[0.225,0.77]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-27', 'rdc', '[[0.225,0.77],[0.225,0.86]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-28', 'rdc', '[[0.225,0.86],[0.185,0.86]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-29', 'rdc', '[[0.185,0.86],[0.185,0.77]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-30', 'rdc', '[[0.14,0.77],[0.185,0.77]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-31', 'rdc', '[[0.185,0.77],[0.185,0.905]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-32', 'rdc', '[[0.185,0.905],[0.14,0.905]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-33', 'rdc', '[[0.14,0.905],[0.14,0.77]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-34', 'rdc', '[[0.255,0.735],[0.315,0.735]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-35', 'rdc', '[[0.315,0.735],[0.315,0.86]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-36', 'rdc', '[[0.315,0.86],[0.255,0.86]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-37', 'rdc', '[[0.255,0.86],[0.255,0.735]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-38', 'rdc', '[[0.05,0.77],[0.14,0.77]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-39', 'rdc', '[[0.14,0.905],[0.05,0.905]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-40', 'rdc', '[[0.05,0.905],[0.05,0.77]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-41', 'rdc', '[[0.79,0.62],[0.92,0.62]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-42', 'rdc', '[[0.92,0.62],[0.92,0.84]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-43', 'rdc', '[[0.885,0.84],[0.885,0.75]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-44', 'rdc', '[[0.79,0.75],[0.79,0.62]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-45', 'rdc', '[[0.505,0.68],[0.595,0.68]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-46', 'rdc', '[[0.595,0.68],[0.595,0.77]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-47', 'rdc', '[[0.595,0.77],[0.505,0.77]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-48', 'rdc', '[[0.505,0.77],[0.505,0.68]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-49', 'rdc', '[[0.315,0.735],[0.34,0.735]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-50', 'rdc', '[[0.34,0.735],[0.34,0.775]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-51', 'rdc', '[[0.34,0.775],[0.315,0.775]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-52', 'rdc', '[[0.315,0.775],[0.315,0.735]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-53', 'rdc', '[[0.375,0.525],[0.595,0.525]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-54', 'rdc', '[[0.595,0.525],[0.595,0.68]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-55', 'rdc', '[[0.505,0.77],[0.45,0.77]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-56', 'rdc', '[[0.45,0.905],[0.345,0.905]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-57', 'rdc', '[[0.345,0.905],[0.345,0.575]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-58', 'rdc', '[[0.345,0.575],[0.375,0.575]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-59', 'rdc', '[[0.375,0.575],[0.375,0.525]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-60', 'rdc', '[[0.255,0.655],[0.34,0.655]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-61', 'rdc', '[[0.34,0.655],[0.34,0.735]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-62', 'rdc', '[[0.34,0.735],[0.255,0.735]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-63', 'rdc', '[[0.255,0.735],[0.255,0.655]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-64', 'rdc', '[[0.595,0.39],[0.79,0.39]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-65', 'rdc', '[[0.79,0.39],[0.79,0.78]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-66', 'rdc', '[[0.595,0.78],[0.595,0.39]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-67', 'rdc', '[[0.05,0.355],[0.3,0.302]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-68', 'rdc', '[[0.3,0.302],[0.3,0.53]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-69', 'rdc', '[[0.3,0.53],[0.32,0.53]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-70', 'rdc', '[[0.32,0.53],[0.32,0.655]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-71', 'rdc', '[[0.32,0.655],[0.255,0.655]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-72', 'rdc', '[[0.255,0.655],[0.255,0.77]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-73', 'rdc', '[[0.255,0.77],[0.05,0.77]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-74', 'rdc', '[[0.05,0.77],[0.05,0.355]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-75', 'rdc', '[[0.79,0.555],[0.92,0.555]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-76', 'rdc', '[[0.92,0.555],[0.92,0.62]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-77', 'rdc', '[[0.79,0.62],[0.79,0.555]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-78', 'rdc', '[[0.855,0.46],[0.92,0.46]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-79', 'rdc', '[[0.92,0.46],[0.92,0.555]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-80', 'rdc', '[[0.92,0.555],[0.855,0.555]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-81', 'rdc', '[[0.345,0.525],[0.375,0.525]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-82', 'rdc', '[[0.345,0.575],[0.345,0.525]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-83', 'rdc', '[[0.345,0.39],[0.425,0.39]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-84', 'rdc', '[[0.425,0.39],[0.425,0.525]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-85', 'rdc', '[[0.425,0.525],[0.345,0.525]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-86', 'rdc', '[[0.345,0.525],[0.345,0.39]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-87', 'rdc', '[[0.425,0.39],[0.595,0.39]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-88', 'rdc', '[[0.595,0.39],[0.595,0.525]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-89', 'rdc', '[[0.595,0.525],[0.425,0.525]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-90', 'rdc', '[[0.645,0.315],[0.93,0.315]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-91', 'rdc', '[[0.93,0.315],[0.93,0.39]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-92', 'rdc', '[[0.93,0.39],[0.645,0.39]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-93', 'rdc', '[[0.645,0.39],[0.645,0.315]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-94', 'rdc', '[[0.595,0.315],[0.645,0.315]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-95', 'rdc', '[[0.645,0.39],[0.595,0.39]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-rdc-96', 'rdc', '[[0.595,0.39],[0.595,0.315]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-97', 'etage2b', '[[0.875,0.855],[0.93,0.855]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-98', 'etage2b', '[[0.93,0.855],[0.93,0.905]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-99', 'etage2b', '[[0.93,0.905],[0.875,0.905]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-100', 'etage2b', '[[0.875,0.905],[0.875,0.855]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-101', 'etage2b', '[[0.68,0.775],[0.845,0.775]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-102', 'etage2b', '[[0.845,0.775],[0.845,0.905]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-103', 'etage2b', '[[0.845,0.905],[0.68,0.905]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-104', 'etage2b', '[[0.68,0.905],[0.68,0.775]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-105', 'etage2b', '[[0.61,0.655],[0.68,0.655]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-106', 'etage2b', '[[0.68,0.655],[0.68,0.905]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-107', 'etage2b', '[[0.68,0.905],[0.61,0.905]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-108', 'etage2b', '[[0.61,0.905],[0.61,0.655]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-109', 'etage2b', '[[0.845,0.77],[0.93,0.77]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-110', 'etage2b', '[[0.93,0.77],[0.93,0.855]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-111', 'etage2b', '[[0.93,0.855],[0.845,0.855]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-112', 'etage2b', '[[0.845,0.855],[0.845,0.77]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-113', 'etage2b', '[[0.73,0.74],[0.795,0.74]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-114', 'etage2b', '[[0.795,0.74],[0.795,0.775]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-115', 'etage2b', '[[0.795,0.775],[0.73,0.775]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-116', 'etage2b', '[[0.73,0.775],[0.73,0.74]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-117', 'etage2b', '[[0.81,0.52],[0.93,0.52]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-118', 'etage2b', '[[0.93,0.52],[0.93,0.645]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-119', 'etage2b', '[[0.93,0.645],[0.81,0.645]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-120', 'etage2b', '[[0.81,0.645],[0.81,0.52]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-121', 'etage2b', '[[0.535,0.655],[0.61,0.655]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-122', 'etage2b', '[[0.61,0.905],[0.535,0.905]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-123', 'etage2b', '[[0.535,0.905],[0.535,0.655]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-124', 'etage2b', '[[0.795,0.65],[0.835,0.65]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-125', 'etage2b', '[[0.835,0.65],[0.835,0.775]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-126', 'etage2b', '[[0.835,0.775],[0.795,0.775]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-127', 'etage2b', '[[0.795,0.775],[0.795,0.65]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-128', 'etage2b', '[[0.4,0.655],[0.535,0.655]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-129', 'etage2b', '[[0.535,0.905],[0.4,0.905]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-130', 'etage2b', '[[0.4,0.905],[0.4,0.655]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-131', 'etage2b', '[[0.68,0.7],[0.73,0.7]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-132', 'etage2b', '[[0.73,0.7],[0.73,0.775]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-133', 'etage2b', '[[0.73,0.775],[0.68,0.775]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-134', 'etage2b', '[[0.68,0.775],[0.68,0.7]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-135', 'etage2b', '[[0.345,0.81],[0.4,0.81]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-136', 'etage2b', '[[0.4,0.81],[0.4,0.905]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-137', 'etage2b', '[[0.4,0.905],[0.345,0.905]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-138', 'etage2b', '[[0.345,0.905],[0.345,0.81]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-139', 'etage2b', '[[0.73,0.65],[0.795,0.65]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-140', 'etage2b', '[[0.795,0.65],[0.795,0.74]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-141', 'etage2b', '[[0.73,0.74],[0.73,0.65]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-142', 'etage2b', '[[0.68,0.65],[0.73,0.65]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-143', 'etage2b', '[[0.73,0.65],[0.73,0.7]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-144', 'etage2b', '[[0.68,0.7],[0.68,0.65]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-145', 'etage2b', '[[0.345,0.765],[0.4,0.765]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-146', 'etage2b', '[[0.4,0.765],[0.4,0.81]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-147', 'etage2b', '[[0.345,0.81],[0.345,0.765]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-148', 'etage2b', '[[0.345,0.655],[0.4,0.655]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-149', 'etage2b', '[[0.4,0.655],[0.4,0.765]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-150', 'etage2b', '[[0.345,0.765],[0.345,0.655]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-151', 'etage2b', '[[0.27,0.665],[0.32,0.665]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-152', 'etage2b', '[[0.32,0.665],[0.32,0.73]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-153', 'etage2b', '[[0.32,0.73],[0.27,0.73]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-154', 'etage2b', '[[0.27,0.73],[0.27,0.665]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-155', 'etage2b', '[[0.43,0.47],[0.535,0.47]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-156', 'etage2b', '[[0.535,0.47],[0.535,0.39]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-157', 'etage2b', '[[0.535,0.39],[0.6,0.39]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-158', 'etage2b', '[[0.6,0.39],[0.6,0.53]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-159', 'etage2b', '[[0.6,0.53],[0.68,0.53]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-160', 'etage2b', '[[0.68,0.53],[0.68,0.645]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-161', 'etage2b', '[[0.68,0.645],[0.43,0.645]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-162', 'etage2b', '[[0.43,0.645],[0.43,0.47]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-163', 'etage2b', '[[0.06,0.445],[0.27,0.398]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-164', 'etage2b', '[[0.27,0.398],[0.27,0.905]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-165', 'etage2b', '[[0.27,0.905],[0.06,0.905]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-166', 'etage2b', '[[0.06,0.905],[0.06,0.445]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-167', 'etage2b', '[[0.81,0.39],[0.93,0.39]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-168', 'etage2b', '[[0.93,0.39],[0.93,0.52]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-169', 'etage2b', '[[0.81,0.52],[0.81,0.39]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-170', 'etage2b', '[[0.6,0.39],[0.68,0.39]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-171', 'etage2b', '[[0.68,0.39],[0.68,0.53]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-172', 'etage2b', '[[0.27,0.62],[0.32,0.62]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-173', 'etage2b', '[[0.32,0.62],[0.32,0.665]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-174', 'etage2b', '[[0.27,0.665],[0.27,0.62]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-175', 'etage2b', '[[0.38,0.47],[0.405,0.47]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-176', 'etage2b', '[[0.405,0.47],[0.405,0.52]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-177', 'etage2b', '[[0.405,0.52],[0.38,0.52]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-178', 'etage2b', '[[0.38,0.52],[0.38,0.47]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-179', 'etage2b', '[[0.405,0.39],[0.43,0.39]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-180', 'etage2b', '[[0.43,0.39],[0.43,0.645]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-181', 'etage2b', '[[0.43,0.645],[0.345,0.645]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-182', 'etage2b', '[[0.345,0.645],[0.345,0.52]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-183', 'etage2b', '[[0.345,0.52],[0.405,0.52]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-184', 'etage2b', '[[0.405,0.52],[0.405,0.39]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-185', 'etage2b', '[[0.43,0.39],[0.48,0.39]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-186', 'etage2b', '[[0.48,0.39],[0.48,0.47]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-187', 'etage2b', '[[0.48,0.47],[0.43,0.47]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-188', 'etage2b', '[[0.43,0.47],[0.43,0.39]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-189', 'etage2b', '[[0.48,0.39],[0.535,0.39]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-190', 'etage2b', '[[0.535,0.47],[0.48,0.47]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-191', 'etage2b', '[[0.38,0.39],[0.405,0.39]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-192', 'etage2b', '[[0.405,0.39],[0.405,0.47]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-193', 'etage2b', '[[0.38,0.47],[0.38,0.39]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-194', 'etage2b', '[[0.82,0.315],[0.93,0.315]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-195', 'etage2b', '[[0.93,0.315],[0.93,0.39]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-196', 'etage2b', '[[0.93,0.39],[0.82,0.39]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-197', 'etage2b', '[[0.82,0.39],[0.82,0.315]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-198', 'etage2b', '[[0.345,0.39],[0.38,0.39]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-199', 'etage2b', '[[0.38,0.39],[0.38,0.425]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-200', 'etage2b', '[[0.38,0.425],[0.345,0.425]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-201', 'etage2b', '[[0.345,0.425],[0.345,0.39]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-202', 'etage2b', '[[0.595,0.315],[0.82,0.315]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-203', 'etage2b', '[[0.82,0.39],[0.595,0.39]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-204', 'etage2b', '[[0.595,0.39],[0.595,0.315]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2c-205', 'etage2c', '[[0.3,0.86],[0.345,0.86]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2c-206', 'etage2c', '[[0.345,0.86],[0.345,0.905]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2c-207', 'etage2c', '[[0.345,0.905],[0.3,0.905]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2c-208', 'etage2c', '[[0.3,0.905],[0.3,0.86]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2c-209', 'etage2c', '[[0.165,0.745],[0.305,0.745]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2c-210', 'etage2c', '[[0.305,0.745],[0.305,0.86]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2c-211', 'etage2c', '[[0.305,0.86],[0.165,0.86]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2c-212', 'etage2c', '[[0.165,0.86],[0.165,0.745]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2c-213', 'etage2c', '[[0.305,0.645],[0.345,0.645]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2c-214', 'etage2c', '[[0.345,0.645],[0.345,0.76]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2c-215', 'etage2c', '[[0.345,0.76],[0.305,0.76]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2c-216', 'etage2c', '[[0.305,0.76],[0.305,0.645]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2c-217', 'etage2c', '[[0.055,0.695],[0.165,0.695]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2c-218', 'etage2c', '[[0.165,0.695],[0.165,0.905]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2c-219', 'etage2c', '[[0.165,0.905],[0.055,0.905]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2c-220', 'etage2c', '[[0.055,0.905],[0.055,0.695]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2c-221', 'etage2c', '[[0.25,0.645],[0.305,0.645]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2c-222', 'etage2c', '[[0.305,0.645],[0.305,0.745]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2c-223', 'etage2c', '[[0.305,0.745],[0.25,0.745]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2c-224', 'etage2c', '[[0.25,0.745],[0.25,0.645]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2c-225', 'etage2c', '[[0.165,0.381],[0.2,0.365]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2c-226', 'etage2c', '[[0.2,0.365],[0.2,0.445]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2c-227', 'etage2c', '[[0.2,0.445],[0.3,0.445]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2c-228', 'etage2c', '[[0.3,0.445],[0.3,0.645]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2c-229', 'etage2c', '[[0.3,0.645],[0.25,0.645]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2c-230', 'etage2c', '[[0.25,0.745],[0.165,0.745]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2c-231', 'etage2c', '[[0.165,0.745],[0.165,0.381]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2c-232', 'etage2c', '[[0.055,0.43],[0.13,0.396]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2c-233', 'etage2c', '[[0.13,0.396],[0.13,0.545]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2c-234', 'etage2c', '[[0.13,0.545],[0.055,0.545]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2c-235', 'etage2c', '[[0.055,0.545],[0.055,0.43]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2c-236', 'etage2c', '[[0.13,0.396],[0.165,0.381]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2c-237', 'etage2c', '[[0.165,0.381],[0.165,0.545]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2c-238', 'etage2c', '[[0.165,0.545],[0.13,0.545]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2c-239', 'etage2c', '[[0.2,0.365],[0.3,0.32]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2c-240', 'etage2c', '[[0.3,0.32],[0.3,0.445]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-241', 'etage2b', '[[0.68,0.39],[0.81,0.39]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-242', 'etage2b', '[[0.81,0.39],[0.81,0.645]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-243', 'etage2b', '[[0.81,0.645],[0.68,0.645]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-244', 'etage2b', '[[0.68,0.645],[0.68,0.39]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-245', 'etage2b', '[[0.845,0.65],[0.93,0.65]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-246', 'etage2b', '[[0.93,0.65],[0.93,0.77]]'::jsonb);
insert into public.walls (id, floor_id, points) values ('w-etage2b-247', 'etage2b', '[[0.845,0.77],[0.845,0.65]]'::jsonb);

-- ---------------------------------------------------------------- Ateliers partagés
insert into public.workshops (id, zone_id, name, type, description, website) values ('atelier-rdc-103', 'rdc-103', 'Atelier bois', 'Ébénisterie', 'Atelier partagé de menuiserie et d''ébénisterie : machines de coupe, CNC, tour à bois, dégauchisseuse, planeur, toupie, Domino Festool et scie plongeante. Accès autonome pour les membres après la formation 101 Bois (ou sa reconnaissance des acquis). Contact : bois@lespacemaker.com', 'https://www.lespacemaker.com/fr/formations/')
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type,
    description = coalesce(nullif(public.workshops.description, ''), excluded.description), website = coalesce(nullif(public.workshops.website, ''), excluded.website);
insert into public.workshop_photos (workshop_id, path, position)
  select id, 'https://www.lespacemaker.com/wp-content/uploads/2021/12/101-Bois-1024x512.png', 0 from public.workshops where zone_id = 'rdc-103'
  and not exists (select 1 from public.workshop_photos p where p.workshop_id = workshops.id and p.path = 'https://www.lespacemaker.com/wp-content/uploads/2021/12/101-Bois-1024x512.png');
insert into public.workshop_photos (workshop_id, path, position)
  select id, 'https://www.lespacemaker.com/wp-content/uploads/2021/12/102-CNC-1024x512.png', 1 from public.workshops where zone_id = 'rdc-103'
  and not exists (select 1 from public.workshop_photos p where p.workshop_id = workshops.id and p.path = 'https://www.lespacemaker.com/wp-content/uploads/2021/12/102-CNC-1024x512.png');
insert into public.workshop_photos (workshop_id, path, position)
  select id, 'https://www.lespacemaker.com/wp-content/uploads/2021/12/102-Tour-a-bois-1024x512.png', 2 from public.workshops where zone_id = 'rdc-103'
  and not exists (select 1 from public.workshop_photos p where p.workshop_id = workshops.id and p.path = 'https://www.lespacemaker.com/wp-content/uploads/2021/12/102-Tour-a-bois-1024x512.png');
insert into public.workshop_photos (workshop_id, path, position)
  select id, 'https://www.lespacemaker.com/wp-content/uploads/2021/12/102-Bois-1024x512.png', 3 from public.workshops where zone_id = 'rdc-103'
  and not exists (select 1 from public.workshop_photos p where p.workshop_id = workshops.id and p.path = 'https://www.lespacemaker.com/wp-content/uploads/2021/12/102-Bois-1024x512.png');
insert into public.workshops (id, zone_id, name, type, description, website) values ('atelier-rdc-105', 'rdc-105', 'Atelier métal', 'Métallurgie', 'Atelier partagé de travail du métal : machines de coupe, soudure MIG, fraiseuse et tour à métal. Accès après la formation 101 Métal (ou sa reconnaissance des acquis). Contact : metal@lespacemaker.com', 'https://www.lespacemaker.com/fr/formations/')
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type,
    description = coalesce(nullif(public.workshops.description, ''), excluded.description), website = coalesce(nullif(public.workshops.website, ''), excluded.website);
insert into public.workshop_photos (workshop_id, path, position)
  select id, 'https://www.lespacemaker.com/wp-content/uploads/2021/12/101-Metal-1024x512.png', 0 from public.workshops where zone_id = 'rdc-105'
  and not exists (select 1 from public.workshop_photos p where p.workshop_id = workshops.id and p.path = 'https://www.lespacemaker.com/wp-content/uploads/2021/12/101-Metal-1024x512.png');
insert into public.workshop_photos (workshop_id, path, position)
  select id, 'https://www.lespacemaker.com/wp-content/uploads/2021/12/102-MIG-1024x512.png', 1 from public.workshops where zone_id = 'rdc-105'
  and not exists (select 1 from public.workshop_photos p where p.workshop_id = workshops.id and p.path = 'https://www.lespacemaker.com/wp-content/uploads/2021/12/102-MIG-1024x512.png');
insert into public.workshop_photos (workshop_id, path, position)
  select id, 'https://www.lespacemaker.com/wp-content/uploads/2025/02/102-Metal-Milling-1024x512.png', 2 from public.workshops where zone_id = 'rdc-105'
  and not exists (select 1 from public.workshop_photos p where p.workshop_id = workshops.id and p.path = 'https://www.lespacemaker.com/wp-content/uploads/2025/02/102-Metal-Milling-1024x512.png');
insert into public.workshop_photos (workshop_id, path, position)
  select id, 'https://www.lespacemaker.com/wp-content/uploads/2025/02/102-Metal-Lathe-Tour-1024x512.png', 3 from public.workshops where zone_id = 'rdc-105'
  and not exists (select 1 from public.workshop_photos p where p.workshop_id = workshops.id and p.path = 'https://www.lespacemaker.com/wp-content/uploads/2025/02/102-Metal-Lathe-Tour-1024x512.png');
insert into public.workshops (id, zone_id, name, type, description, website) values ('atelier-rdc-105b', 'rdc-105b', 'Forge', 'Forge', 'Forge à induction partagée. Accès après la formation 101 Forge (ou sa reconnaissance des acquis). Contact : forge@lespacemaker.com', 'https://www.lespacemaker.com/fr/formations/')
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type,
    description = coalesce(nullif(public.workshops.description, ''), excluded.description), website = coalesce(nullif(public.workshops.website, ''), excluded.website);
insert into public.workshop_photos (workshop_id, path, position)
  select id, 'https://www.lespacemaker.com/wp-content/uploads/2023/10/101-Forge-1024x512.png', 0 from public.workshops where zone_id = 'rdc-105b'
  and not exists (select 1 from public.workshop_photos p where p.workshop_id = workshops.id and p.path = 'https://www.lespacemaker.com/wp-content/uploads/2023/10/101-Forge-1024x512.png');
insert into public.workshop_photos (workshop_id, path, position)
  select id, 'https://www.lespacemaker.com/wp-content/uploads/2023/10/101-RAC-Forge-1024x512.png', 1 from public.workshops where zone_id = 'rdc-105b'
  and not exists (select 1 from public.workshop_photos p where p.workshop_id = workshops.id and p.path = 'https://www.lespacemaker.com/wp-content/uploads/2023/10/101-RAC-Forge-1024x512.png');
insert into public.workshops (id, zone_id, name, type, description, website) values ('atelier-etage2b-210b', 'etage2b-210b', 'Atelier textile', 'Couture', 'Espace de couture partagé avec machines à coudre domestiques. Accès après la formation 101 Couture. Contact : couture@lespacemaker.com', 'https://www.lespacemaker.com/fr/formations/')
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type,
    description = coalesce(nullif(public.workshops.description, ''), excluded.description), website = coalesce(nullif(public.workshops.website, ''), excluded.website);
insert into public.workshop_photos (workshop_id, path, position)
  select id, 'https://www.lespacemaker.com/wp-content/uploads/2021/12/Couture-1024x512.png', 0 from public.workshops where zone_id = 'etage2b-210b'
  and not exists (select 1 from public.workshop_photos p where p.workshop_id = workshops.id and p.path = 'https://www.lespacemaker.com/wp-content/uploads/2021/12/Couture-1024x512.png');
insert into public.workshops (id, zone_id, name, type, description, website) values ('atelier-etage2b-210a', 'etage2b-210a', 'Atelier cuir', 'Maroquinerie', 'Outils manuels et machines pour le travail du cuir. Formation 101 pour les outils manuels, puis 102 pour les machines. Contact : cuir@lespacemaker.com', 'https://www.lespacemaker.com/fr/formations/')
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type,
    description = coalesce(nullif(public.workshops.description, ''), excluded.description), website = coalesce(nullif(public.workshops.website, ''), excluded.website);
insert into public.workshop_photos (workshop_id, path, position)
  select id, 'https://www.lespacemaker.com/wp-content/uploads/2025/02/Cuir-1024x512.png', 0 from public.workshops where zone_id = 'etage2b-210a'
  and not exists (select 1 from public.workshop_photos p where p.workshop_id = workshops.id and p.path = 'https://www.lespacemaker.com/wp-content/uploads/2025/02/Cuir-1024x512.png');
insert into public.workshop_photos (workshop_id, path, position)
  select id, 'https://www.lespacemaker.com/wp-content/uploads/2026/02/102-Cuir-1024x512.png', 1 from public.workshops where zone_id = 'etage2b-210a'
  and not exists (select 1 from public.workshop_photos p where p.workshop_id = workshops.id and p.path = 'https://www.lespacemaker.com/wp-content/uploads/2026/02/102-Cuir-1024x512.png');
insert into public.workshops (id, zone_id, name, type, description, website) values ('atelier-etage2b-200b', 'etage2b-200b', 'Atelier sérigraphie', 'Sérigraphie', 'Sérigraphie sur papier et sur textile, jusqu''à l''impression en plusieurs couleurs, avec sa salle d''eau. Accès après une formation 101 (papier ou textile) ou la reconnaissance des acquis. Contact : serigraphie@lespacemaker.com', 'https://www.lespacemaker.com/fr/formations/')
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type,
    description = coalesce(nullif(public.workshops.description, ''), excluded.description), website = coalesce(nullif(public.workshops.website, ''), excluded.website);
insert into public.workshop_photos (workshop_id, path, position)
  select id, 'https://www.lespacemaker.com/wp-content/uploads/2021/12/Serigraphie-Papier-1024x512.png', 0 from public.workshops where zone_id = 'etage2b-200b'
  and not exists (select 1 from public.workshop_photos p where p.workshop_id = workshops.id and p.path = 'https://www.lespacemaker.com/wp-content/uploads/2021/12/Serigraphie-Papier-1024x512.png');
insert into public.workshop_photos (workshop_id, path, position)
  select id, 'https://www.lespacemaker.com/wp-content/uploads/2021/12/Serigraphie-textile-1024x512.png', 1 from public.workshops where zone_id = 'etage2b-200b'
  and not exists (select 1 from public.workshop_photos p where p.workshop_id = workshops.id and p.path = 'https://www.lespacemaker.com/wp-content/uploads/2021/12/Serigraphie-textile-1024x512.png');
insert into public.workshop_photos (workshop_id, path, position)
  select id, 'https://www.lespacemaker.com/wp-content/uploads/2025/04/Serigraphie-couleur-1024x512.png', 2 from public.workshops where zone_id = 'etage2b-200b'
  and not exists (select 1 from public.workshop_photos p where p.workshop_id = workshops.id and p.path = 'https://www.lespacemaker.com/wp-content/uploads/2025/04/Serigraphie-couleur-1024x512.png');
insert into public.workshops (id, zone_id, name, type, description, website) values ('atelier-etage2b-212', 'etage2b-212', 'Atelier céramique', 'Céramique', 'Façonnage, salle de glaçure et salle des fours. Accès après la formation 101 Céramique (ou sa reconnaissance des acquis). Contact : ceramique@lespacemaker.com', 'https://www.lespacemaker.com/fr/formations/')
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type,
    description = coalesce(nullif(public.workshops.description, ''), excluded.description), website = coalesce(nullif(public.workshops.website, ''), excluded.website);
insert into public.workshop_photos (workshop_id, path, position)
  select id, 'https://www.lespacemaker.com/wp-content/uploads/2021/12/101-ceramique-1024x512.png', 0 from public.workshops where zone_id = 'etage2b-212'
  and not exists (select 1 from public.workshop_photos p where p.workshop_id = workshops.id and p.path = 'https://www.lespacemaker.com/wp-content/uploads/2021/12/101-ceramique-1024x512.png');
insert into public.workshop_photos (workshop_id, path, position)
  select id, 'https://www.lespacemaker.com/wp-content/uploads/2021/12/101-RAC-ceramique-1024x512.png', 1 from public.workshops where zone_id = 'etage2b-212'
  and not exists (select 1 from public.workshop_photos p where p.workshop_id = workshops.id and p.path = 'https://www.lespacemaker.com/wp-content/uploads/2021/12/101-RAC-ceramique-1024x512.png');
insert into public.workshops (id, zone_id, name, type, description, website) values ('atelier-etage2c-252', 'etage2c-252', 'Atelier 3D et électronique', 'Fabrication numérique', 'Impression 3D (dont multi-matériel), découpe et gravure laser, dessin vectoriel et modélisation 3D, et un espace d''électronique et de soudure. Formations 101 Impression 3D, Laser et Électronique. Contact : 3d@lespacemaker.com, electronique@lespacemaker.com', 'https://www.lespacemaker.com/fr/formations/')
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type,
    description = coalesce(nullif(public.workshops.description, ''), excluded.description), website = coalesce(nullif(public.workshops.website, ''), excluded.website);
insert into public.workshop_photos (workshop_id, path, position)
  select id, 'https://www.lespacemaker.com/wp-content/uploads/2021/12/101-3D-1024x512.png', 0 from public.workshops where zone_id = 'etage2c-252'
  and not exists (select 1 from public.workshop_photos p where p.workshop_id = workshops.id and p.path = 'https://www.lespacemaker.com/wp-content/uploads/2021/12/101-3D-1024x512.png');
insert into public.workshop_photos (workshop_id, path, position)
  select id, 'https://www.lespacemaker.com/wp-content/uploads/2021/12/Decoupe-Laser-1024x512.png', 1 from public.workshops where zone_id = 'etage2c-252'
  and not exists (select 1 from public.workshop_photos p where p.workshop_id = workshops.id and p.path = 'https://www.lespacemaker.com/wp-content/uploads/2021/12/Decoupe-Laser-1024x512.png');
insert into public.workshop_photos (workshop_id, path, position)
  select id, 'https://www.lespacemaker.com/wp-content/uploads/2025/02/102-3D-Prusa-XL-mulimateriel-1024x512.png', 2 from public.workshops where zone_id = 'etage2c-252'
  and not exists (select 1 from public.workshop_photos p where p.workshop_id = workshops.id and p.path = 'https://www.lespacemaker.com/wp-content/uploads/2025/02/102-3D-Prusa-XL-mulimateriel-1024x512.png');
insert into public.workshop_photos (workshop_id, path, position)
  select id, 'https://www.lespacemaker.com/wp-content/uploads/2021/12/101-electronique-1024x512.png', 3 from public.workshops where zone_id = 'etage2c-252'
  and not exists (select 1 from public.workshop_photos p where p.workshop_id = workshops.id and p.path = 'https://www.lespacemaker.com/wp-content/uploads/2021/12/101-electronique-1024x512.png');

-- ---------------------------------------------------------------- Ateliers privés
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-a001', 'etage2b-a001', 'Antoine Gauthier', 'Art visuel', array['Art visuel']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-a002', 'etage2b-a002', 'Isabelle Cardin + Anne-Sophie', 'Céramique', array['Céramique']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-a003', 'etage2b-a003', 'Samantha Vila', 'Art visuel, Sérigraphie', array['Art visuel', 'Sérigraphie']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-a004', 'etage2b-a004', 'Alaric, Geoffroy & Camille', 'Prototypage', array['Prototypage']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-a005', 'etage2b-a005', 'Silvano Mercado', 'Art visuel', array['Art visuel']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-a006', 'etage2b-a006', 'Silvano Mercado', 'Art visuel', array['Art visuel']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-a007', 'etage2b-a007', 'Magali Huchet', 'Ébénisterie', array['Ébénisterie']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-a008', 'etage2b-a008', 'Anne Devautour', 'Sculpture', array['Sculpture']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-a009', 'etage2b-a009', 'Fabien Collet', 'Stop motion', array['Stop motion']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-a010', 'etage2b-a010', 'Ben Merle', 'Ébénisterie', array['Ébénisterie']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-a011', 'etage2b-a011', 'Pierre Lusignan + Loic', 'Lutherie', array['Lutherie']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-a012', 'etage2b-a012', 'Rich Schaaf', 'Ébénisterie', array['Ébénisterie']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-a013', 'etage2b-a013', 'Louis Dorval', 'Ébénisterie', array['Ébénisterie']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-a014', 'etage2b-a014', 'Daniel Leather', 'Ébénisterie', array['Ébénisterie']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-a015', 'etage2b-a015', 'Kirsten Weisenburger', 'Rédaction', array['Rédaction']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-a016', 'etage2b-a016', 'Jody McIntyre', 'Conception', array['Conception']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-a017', 'etage2b-a017', 'Disponible à la location', 'Atelier à louer', array[]::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-a018', 'etage2b-a018', 'Sara Beujékian', 'Bijouterie, Céramique', array['Bijouterie', 'Céramique']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-b001', 'etage2b-b001', 'Sébastien Gaudette', 'Art visuel', array['Art visuel']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-b002', 'etage2b-b002', 'Carlos', 'Ébénisterie', array['Ébénisterie']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-b003', 'etage2b-b003', 'Gabriel Daveluy Fletcher', 'Ébénisterie', array['Ébénisterie']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-b004', 'etage2b-b004', 'Jerome MTL Abramo', 'Ébénisterie, CNC', array['Ébénisterie', 'CNC']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-b005', 'etage2b-b005', 'Cameron Samios', 'Moulage', array['Moulage']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-b006', 'etage2b-b006', 'Guillaume Duval', 'Prototypage', array['Prototypage']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-b007', 'etage2b-b007', 'Vincent Roy', 'Dessin, Conception', array['Dessin', 'Conception']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-b008', 'etage2b-b008', 'Allan Brown', 'Ébénisterie', array['Ébénisterie']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-b009', 'etage2b-b009', 'Cédric Néret', 'Ébénisterie, Tournage', array['Ébénisterie', 'Tournage']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-b010', 'etage2b-b010', 'Patrick Yeon', 'Ébénisterie', array['Ébénisterie']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-b011', 'etage2b-b011', 'Lucas Abouchaar', 'Ébénisterie', array['Ébénisterie']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-b012', 'etage2b-b012', 'Lala Mestre', 'Ébénisterie, Vitrail, Dessin', array['Ébénisterie', 'Vitrail', 'Dessin']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-b013', 'etage2b-b013', 'Sophie Morin', 'Céramique', array['Céramique']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-b014', 'etage2b-b014', 'Malou Laplace, Margaux Le Fevre', 'Céramique', array['Céramique']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-b015', 'etage2b-b015', 'Catherine Thibaut, Marianne Lef', 'Céramique', array['Céramique']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-b016', 'etage2b-b016', 'Frederic Dupuis', 'Art visuel', array['Art visuel']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-b017', 'etage2b-b017', 'Baptiste Le Gars', 'Cuir', array['Cuir']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-b018', 'etage2b-b018', 'Charles Valcourt', 'Ébénisterie', array['Ébénisterie']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-b019', 'etage2b-b019', 'Marc-André Marsolais', 'Ébénisterie', array['Ébénisterie']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-b020', 'etage2b-b020', 'Julie McKenzie', 'Cuir', array['Cuir']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-b021', 'etage2b-b021', 'Espace projet', 'Location temporaire', array[]::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2c-c001', 'etage2c-c001', 'Dorothée Bouliane', 'Verre', array['Verre']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2c-c002', 'etage2c-c002', 'Richard Lussier', 'Usinage', array['Usinage']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2c-c003', 'etage2c-c003', 'Luc Turcotte', 'Prototypage', array['Prototypage']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2c-c004', 'etage2c-c004', 'François Xavier Mignault', 'Verre néon', array['Verre néon']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2c-c005', 'etage2c-c005', 'Espace projet', 'Location temporaire', array[]::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2c-c006', 'etage2c-c006', 'Espace projet', 'Location temporaire', array[]::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2c-c007', 'etage2c-c007', 'François Bujold', 'Prototypage, Impression 3D', array['Prototypage', 'Impression 3D']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2c-c008', 'etage2c-c008', 'Arnaud Carignan', 'Couture, Cuir', array['Couture', 'Cuir']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2c-c009', 'etage2c-c009', 'Craig Therrien', 'Art visuel', array['Art visuel']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2c-c010', 'etage2c-c010', 'Olivier Heaps', 'Ébénisterie, Métallurgie, CNC', array['Ébénisterie', 'Métallurgie', 'CNC']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2c-c011', 'etage2c-c011', 'Espace projet', 'Location temporaire', array[]::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2c-c012', 'etage2c-c012', 'Espace projet', 'Location temporaire', array[]::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2c-c013', 'etage2c-c013', 'Espace projet', 'Location temporaire', array[]::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
-- Listes de choix modifiables par les admins : spécialités et ateliers partagés (avec le local où ils se trouvent). Relançable.
create table if not exists public.list_options (
  kind text not null check (kind in ('specialty', 'shared')),
  name text not null check (char_length(name) between 1 and 60),
  zone_id text references public.zones (id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (kind, name)
);
alter table public.list_options enable row level security;
drop policy if exists "lecture publique" on public.list_options;
drop policy if exists "admin" on public.list_options;
create policy "lecture publique" on public.list_options for select using (true);
create policy "admin" on public.list_options for all using (public.is_admin()) with check (public.is_admin());
grant select on public.list_options to anon, authenticated;
grant insert, update, delete on public.list_options to authenticated;

-- valeurs de départ (celles déjà utilisées)
insert into public.list_options (kind, name) values
  ('specialty', 'Art visuel'), ('specialty', 'Bijouterie'), ('specialty', 'CNC'), ('specialty', 'Céramique'),
  ('specialty', 'Conception'), ('specialty', 'Couture'), ('specialty', 'Cuir'), ('specialty', 'Dessin'),
  ('specialty', 'Ébénisterie'), ('specialty', 'Impression 3D'), ('specialty', 'Lutherie'), ('specialty', 'Métallurgie'),
  ('specialty', 'Moulage'), ('specialty', 'Prototypage'), ('specialty', 'Rédaction'), ('specialty', 'Sculpture'),
  ('specialty', 'Sérigraphie'), ('specialty', 'Stop motion'), ('specialty', 'Tournage'), ('specialty', 'Usinage'),
  ('specialty', 'Verre'), ('specialty', 'Verre néon'), ('specialty', 'Vitrail')
on conflict do nothing;
insert into public.list_options (kind, name, zone_id)
  select 'shared', v.name, (select id from public.zones where id = v.zone)
  from (values ('Bois', 'rdc-103'), ('Métal', 'rdc-105'), ('3D', 'etage2c-252'), ('Textile', 'etage2b-210b'), ('Cuir', 'etage2b-210a'),
               ('Sérigraphie', 'etage2b-200b'), ('Électronique', 'etage2c-252'), ('Céramique', 'etage2b-212'), ('Forge', 'rdc-105b')) as v(name, zone)
on conflict do nothing;

