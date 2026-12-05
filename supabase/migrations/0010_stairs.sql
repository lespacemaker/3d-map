-- Réglages d'un escalier (monte ou descend, sens, orientation des marches). Relançable.
alter table public.zones add column if not exists stairs jsonb;
