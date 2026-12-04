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
