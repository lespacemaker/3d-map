-- Sorties de secours : nouvelle catégorie de local (petit carré placé sur la porte). Relançable.
alter table public.zones drop constraint if exists zones_category_check;
alter table public.zones add constraint zones_category_check
  check (category in ('atelier', 'prive', 'commun', 'bureau', 'corridor', 'escalier', 'sortie', 'secours', 'toilettes', 'conciergerie', 'vide', 'service'));
