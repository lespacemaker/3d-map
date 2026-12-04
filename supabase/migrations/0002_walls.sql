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

