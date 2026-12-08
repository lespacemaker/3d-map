-- Corridors et escaliers : deux nouvelles catégories de locaux, dessinables dans l'éditeur. Relançable.
alter table public.zones drop constraint if exists zones_category_check;
alter table public.zones add constraint zones_category_check
  check (category in ('atelier', 'prive', 'commun', 'bureau', 'corridor', 'escalier', 'sortie', 'secours', 'toilettes', 'conciergerie', 'vide', 'service'));

-- les corridors déjà relevés sur les plans passent dans la nouvelle catégorie
update public.zones set category = 'corridor' where upper(label) like 'CORRIDOR%' and category = 'service';
update public.zones set category = 'escalier' where upper(label) like 'ESCALIER%' and category = 'service';
