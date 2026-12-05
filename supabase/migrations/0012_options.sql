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
