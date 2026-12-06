-- Murs extérieurs du bâtiment modifiables dans l'éditeur : un mur « contour » est un contour fermé de dalle.
-- Tant qu'un contour n'a pas été modifié, la carte utilise le relevé intégré au code. Relançable.
alter table public.walls add column if not exists contour boolean not null default false;
