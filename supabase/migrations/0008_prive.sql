-- Catégorie « Ateliers privés » : les ateliers loués et les zones qui les regroupent. Relançable.
alter table public.zones drop constraint if exists zones_category_check;
alter table public.zones add constraint zones_category_check
  check (category in ('atelier', 'prive', 'commun', 'bureau', 'corridor', 'escalier', 'sortie', 'secours', 'toilettes', 'conciergerie', 'vide', 'service'));

-- ateliers loués (A001 à A018, B001 à B021, C001 à C013) et zones « Ateliers » / « Espaces réservés »
update public.zones set category = 'prive'
where id ~ '^etage2[bc]-[abc][0-9]{3}$'
   or upper(label) in ('ATELIERS', 'ESPACES RÉSERVÉS');
