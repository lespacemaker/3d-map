-- Spécialités (liste fermée) et ateliers partagés dont l'atelier fait partie. Relançable.
alter table public.workshops add column if not exists specialties text[] not null default '{}';
alter table public.workshops add column if not exists memberships text[] not null default '{}';
