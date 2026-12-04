-- Ateliers partagés de LESPACEMAKER (accessibles après formation), avec les photos du site.
-- Relançable : met à jour les fiches sans toucher aux gérants ni aux photos ajoutées depuis.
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
