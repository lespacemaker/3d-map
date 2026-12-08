-- Spécialités (liste fermée) et ateliers partagés dont l'atelier fait partie. Relançable.
alter table public.workshops add column if not exists specialties text[] not null default '{}';
alter table public.workshops add column if not exists memberships text[] not null default '{}';
-- Catégorie « Ateliers privés » : les ateliers loués et les zones qui les regroupent. Relançable.
alter table public.zones drop constraint if exists zones_category_check;
alter table public.zones add constraint zones_category_check
  check (category in ('atelier', 'prive', 'commun', 'bureau', 'corridor', 'escalier', 'sortie', 'secours', 'toilettes', 'conciergerie', 'vide', 'service'));


-- Ateliers privés du 2e étage et de la phase C : contours relevés sur le plan « Espaces réservés : 2nd », noms selon la liste des locations.
-- Relançable : remet les contours et noms d'origine, sans toucher aux gérants, photos ni descriptions.
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-a001', 'etage2b', 'A001', 'Atelier A001', 'prive', 0.72345, 0.42165, '[[0.7028,0.3929],[0.7441,0.3929],[0.7441,0.4504],[0.7028,0.4504]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-a001', 'etage2b-a001', 'Antoine Gauthier', 'Art visuel', array['Art visuel']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-a002', 'etage2b', 'A002', 'Atelier A002', 'prive', 0.77080, 0.42165, '[[0.7499,0.3929],[0.7917,0.3929],[0.7917,0.4504],[0.7499,0.4504]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-a002', 'etage2b-a002', 'Isabelle Cardin + Anne-Sophie', 'Céramique', array['Céramique']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-a003', 'etage2b', 'A003', 'Atelier A003', 'prive', 0.81675, 0.42165, '[[0.7961,0.3929],[0.8374,0.3929],[0.8374,0.4504],[0.7961,0.4504]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-a003', 'etage2b-a003', 'Samantha Vila', 'Art visuel, Sérigraphie', array['Art visuel', 'Sérigraphie']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-a004', 'etage2b', 'A004', 'Atelier A004', 'prive', 0.72345, 0.51365, '[[0.7028,0.4849],[0.7441,0.4849],[0.7441,0.5424],[0.7028,0.5424]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-a004', 'etage2b-a004', 'Alaric, Geoffroy & Camille', 'Prototypage', array['Prototypage']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-a005', 'etage2b', 'A005', 'Atelier A005', 'prive', 0.77015, 0.49770, '[[0.7486,0.4849],[0.7917,0.4849],[0.7917,0.5105],[0.7486,0.5105]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-a005', 'etage2b-a005', 'Silvano Mercado', 'Art visuel', array['Art visuel']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-a006', 'etage2b', 'A006', 'Atelier A006', 'prive', 0.81585, 0.49770, '[[0.7943,0.4849],[0.8374,0.4849],[0.8374,0.5105],[0.7943,0.5105]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-a006', 'etage2b-a006', 'Silvano Mercado', 'Art visuel', array['Art visuel']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-a007', 'etage2b', 'A007', 'Atelier A007', 'prive', 0.81585, 0.56250, '[[0.7943,0.5168],[0.8374,0.5168],[0.8374,0.6082],[0.7943,0.6082]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-a007', 'etage2b-a007', 'Magali Huchet', 'Ébénisterie', array['Ébénisterie']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-a008', 'etage2b', 'A008', 'Atelier A008', 'prive', 0.76970, 0.56250, '[[0.7486,0.5168],[0.7908,0.5168],[0.7908,0.6082],[0.7486,0.6082]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-a008', 'etage2b-a008', 'Anne Devautour', 'Sculpture', array['Sculpture']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-a009', 'etage2b', 'A009', 'Atelier A009', 'prive', 0.72345, 0.58040, '[[0.7028,0.5526],[0.7441,0.5526],[0.7441,0.6082],[0.7028,0.6082]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-a009', 'etage2b-a009', 'Fabien Collet', 'Stop motion', array['Stop motion']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-a010', 'etage2b', 'A010', 'Atelier A010', 'prive', 0.72010, 0.81905, '[[0.7028,0.7839],[0.7374,0.7839],[0.7374,0.8542],[0.7028,0.8542]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-a010', 'etage2b-a010', 'Ben Merle', 'Ébénisterie', array['Ébénisterie']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-a011', 'etage2b', 'A011', 'Atelier A011', 'prive', 0.75345, 0.81905, '[[0.7383,0.7839],[0.7686,0.7839],[0.7686,0.8542],[0.7383,0.8542]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-a011', 'etage2b-a011', 'Pierre Lusignan + Loic', 'Lutherie', array['Lutherie']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-a012', 'etage2b', 'A012', 'Atelier A012', 'prive', 0.79010, 0.81425, '[[0.7739,0.7839],[0.8063,0.7839],[0.8063,0.8446],[0.7739,0.8446]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-a012', 'etage2b-a012', 'Rich Schaaf', 'Ébénisterie', array['Ébénisterie']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-a013', 'etage2b', 'A013', 'Atelier A013', 'prive', 0.84500, 0.67845, '[[0.8317,0.6497],[0.8583,0.6497],[0.8583,0.7072],[0.8317,0.7072]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-a013', 'etage2b-a013', 'Louis Dorval', 'Ébénisterie', array['Ébénisterie']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-a014', 'etage2b', 'A014', 'Atelier A014', 'prive', 0.87345, 0.67845, '[[0.8601,0.6497],[0.8868,0.6497],[0.8868,0.7072],[0.8601,0.7072]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-a014', 'etage2b-a014', 'Daniel Leather', 'Ébénisterie', array['Ébénisterie']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-a015', 'etage2b', 'A015', 'Atelier A015', 'prive', 0.90190, 0.67845, '[[0.8886,0.6497],[0.9152,0.6497],[0.9152,0.7072],[0.8886,0.7072]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-a015', 'etage2b-a015', 'Kirsten Weisenburger', 'Rédaction', array['Rédaction']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-a016', 'etage2b', 'A016', 'Atelier A016', 'prive', 0.84500, 0.73790, '[[0.8317,0.7149],[0.8583,0.7149],[0.8583,0.7609],[0.8317,0.7609]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-a016', 'etage2b-a016', 'Jody McIntyre', 'Conception', array['Conception']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-a017', 'etage2b', 'A017', 'Atelier A017', 'prive', 0.87345, 0.73790, '[[0.8601,0.7149],[0.8868,0.7149],[0.8868,0.7609],[0.8601,0.7609]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-a017', 'etage2b-a017', 'Disponible à la location', 'Atelier à louer', array[]::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-a018', 'etage2b', 'A018', 'Atelier A018', 'prive', 0.90190, 0.73790, '[[0.8886,0.7149],[0.9152,0.7149],[0.9152,0.7609],[0.8886,0.7609]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-a018', 'etage2b-a018', 'Sara Beujékian', 'Bijouterie, Céramique', array['Bijouterie', 'Céramique']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-b001', 'etage2b', 'B001', 'Atelier B001', 'prive', 0.44320, 0.51010, '[[0.421,0.4804],[0.4654,0.4804],[0.4654,0.5398],[0.421,0.5398]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-b001', 'etage2b-b001', 'Sébastien Gaudette', 'Art visuel', array['Art visuel']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-b002', 'etage2b', 'B002', 'Atelier B002', 'prive', 0.47990, 0.51010, '[[0.4677,0.4804],[0.4921,0.4804],[0.4921,0.5398],[0.4677,0.5398]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-b002', 'etage2b-b002', 'Carlos', 'Ébénisterie', array['Ébénisterie']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-b003', 'etage2b', 'B003', 'Atelier B003', 'prive', 0.50700, 0.51010, '[[0.4952,0.4804],[0.5188,0.4804],[0.5188,0.5398],[0.4952,0.5398]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-b003', 'etage2b-b003', 'Gabriel Daveluy Fletcher', 'Ébénisterie', array['Ébénisterie']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-b004', 'etage2b', 'B004', 'Atelier B004', 'prive', 0.49370, 0.57625, '[[0.4686,0.5462],[0.5188,0.5462],[0.5188,0.6063],[0.4686,0.6063]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-b004', 'etage2b-b004', 'Jerome MTL Abramo', 'Ébénisterie, CNC', array['Ébénisterie', 'CNC']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-b005', 'etage2b', 'B005', 'Atelier B005', 'prive', 0.44320, 0.57625, '[[0.421,0.5462],[0.4654,0.5462],[0.4654,0.6063],[0.421,0.6063]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-b005', 'etage2b-b005', 'Cameron Samios', 'Moulage', array['Moulage']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-b006', 'etage2b', 'B006', 'Atelier B006', 'prive', 0.63235, 0.47595, '[[0.6197,0.4312],[0.645,0.4312],[0.645,0.5207],[0.6197,0.5207]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-b006', 'etage2b-b006', 'Guillaume Duval', 'Prototypage', array['Prototypage']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-b007', 'etage2b', 'B007', 'Atelier B007', 'prive', 0.60520, 0.47595, '[[0.593,0.4312],[0.6174,0.4312],[0.6174,0.5207],[0.593,0.5207]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-b007', 'etage2b-b007', 'Vincent Roy', 'Dessin, Conception', array['Dessin', 'Conception']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-b008', 'etage2b', 'B008', 'Atelier B008', 'prive', 0.56635, 0.46060, '[[0.5428,0.4312],[0.5899,0.4312],[0.5899,0.49],[0.5428,0.49]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-b008', 'etage2b-b008', 'Allan Brown', 'Ébénisterie', array['Ébénisterie']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-b009', 'etage2b', 'B009', 'Atelier B009', 'prive', 0.56700, 0.52290, '[[0.5441,0.4951],[0.5899,0.4951],[0.5899,0.5507],[0.5441,0.5507]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-b009', 'etage2b-b009', 'Cédric Néret', 'Ébénisterie, Tournage', array['Ébénisterie', 'Tournage']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-b010', 'etage2b', 'B010', 'Atelier B010', 'prive', 0.56700, 0.58265, '[[0.5441,0.5571],[0.5899,0.5571],[0.5899,0.6082],[0.5441,0.6082]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-b010', 'etage2b-b010', 'Patrick Yeon', 'Ébénisterie', array['Ébénisterie']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-b011', 'etage2b', 'B011', 'Atelier B011', 'prive', 0.61875, 0.56765, '[[0.5943,0.5271],[0.6432,0.5271],[0.6432,0.6082],[0.5943,0.6082]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-b011', 'etage2b-b011', 'Lucas Abouchaar', 'Ébénisterie', array['Ébénisterie']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-b012', 'etage2b', 'B012', 'Atelier B012', 'prive', 0.66855, 0.56765, '[[0.645,0.5271],[0.6921,0.5271],[0.6921,0.6082],[0.645,0.6082]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-b012', 'etage2b-b012', 'Lala Mestre', 'Ébénisterie, Vitrail, Dessin', array['Ébénisterie', 'Vitrail', 'Dessin']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-b013', 'etage2b', 'B013', 'Atelier B013', 'prive', 0.42275, 0.68805, '[[0.4094,0.6638],[0.4361,0.6638],[0.4361,0.7123],[0.4094,0.7123]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-b013', 'etage2b-b013', 'Sophie Morin', 'Céramique', array['Céramique']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-b014', 'etage2b', 'B014', 'Atelier B014', 'prive', 0.45010, 0.68805, '[[0.4374,0.6638],[0.4628,0.6638],[0.4628,0.7123],[0.4374,0.7123]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-b014', 'etage2b-b014', 'Malou Laplace, Margaux Le Fevre', 'Céramique', array['Céramique']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-b015', 'etage2b', 'B015', 'Atelier B015', 'prive', 0.49075, 0.68805, '[[0.4641,0.6638],[0.5174,0.6638],[0.5174,0.7123],[0.4641,0.7123]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-b015', 'etage2b-b015', 'Catherine Thibaut, Marianne Lef', 'Céramique', array['Céramique']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-b016', 'etage2b', 'B016', 'Atelier B016', 'prive', 0.67345, 0.67590, '[[0.6539,0.6446],[0.693,0.6446],[0.693,0.7072],[0.6539,0.7072]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-b016', 'etage2b-b016', 'Frederic Dupuis', 'Art visuel', array['Art visuel']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-b017', 'etage2b', 'B017', 'Atelier B017', 'prive', 0.62100, 0.67625, '[[0.5899,0.6485],[0.6521,0.6485],[0.6521,0.704],[0.5899,0.704]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-b017', 'etage2b-b017', 'Baptiste Le Gars', 'Cuir', array['Cuir']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-b018', 'etage2b', 'B018', 'Atelier B018', 'prive', 0.56570, 0.67590, '[[0.5428,0.6446],[0.5886,0.6446],[0.5886,0.7072],[0.5428,0.7072]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-b018', 'etage2b-b018', 'Charles Valcourt', 'Ébénisterie', array['Ébénisterie']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-b019', 'etage2b', 'B019', 'Atelier B019', 'prive', 0.56475, 0.74105, '[[0.5441,0.7123],[0.5854,0.7123],[0.5854,0.7698],[0.5441,0.7698]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-b019', 'etage2b-b019', 'Marc-André Marsolais', 'Ébénisterie', array['Ébénisterie']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-b020', 'etage2b', 'B020', 'Atelier B020', 'prive', 0.60970, 0.74105, '[[0.5908,0.7123],[0.6286,0.7123],[0.6286,0.7698],[0.5908,0.7698]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-b020', 'etage2b-b020', 'Julie McKenzie', 'Cuir', array['Cuir']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2b-b021', 'etage2b', 'B021', 'Atelier B021', 'prive', 0.66235, 0.74105, '[[0.6317,0.7123],[0.693,0.7123],[0.693,0.7698],[0.6317,0.7698]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2b-b021', 'etage2b-b021', 'Espace projet', 'Location temporaire', array[]::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2c-c001', 'etage2c', 'C001', 'Atelier C001', 'prive', 0.16783, 0.42280, '[[0.1432,0.4082],[0.1797,0.3923],[0.193,0.4389],[0.1543,0.4517]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2c-c001', 'etage2c-c001', 'Dorothée Bouliane', 'Verre', array['Verre']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2c-c002', 'etage2c', 'C002', 'Atelier C002', 'prive', 0.19949, 0.50148, '[[0.1632,0.4945],[0.2286,0.4645],[0.2286,0.5251],[0.1632,0.5251]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2c-c002', 'etage2c-c002', 'Richard Lussier', 'Usinage', array['Usinage']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2c-c003', 'etage2c', 'C003', 'Atelier C003', 'prive', 0.24293, 0.49133, '[[0.2299,0.4638],[0.2552,0.4517],[0.2552,0.5251],[0.2299,0.5251]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2c-c003', 'etage2c-c003', 'Luc Turcotte', 'Prototypage', array['Prototypage']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2c-c004', 'etage2c', 'C004', 'Atelier C004', 'prive', 0.27175, 0.50305, '[[0.2566,0.4517],[0.2863,0.4376],[0.2863,0.5616],[0.2566,0.5616]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2c-c004', 'etage2c-c004', 'François Xavier Mignault', 'Verre néon', array['Verre néon']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2c-c005', 'etage2c', 'C005', 'Atelier C005', 'prive', 0.27185, 0.60565, '[[0.2574,0.5648],[0.2863,0.5648],[0.2863,0.6465],[0.2574,0.6465]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2c-c005', 'etage2c-c005', 'Espace projet', 'Location temporaire', array[]::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2c-c006', 'etage2c', 'C006', 'Atelier C006', 'prive', 0.24370, 0.60565, '[[0.2317,0.5648],[0.2557,0.5648],[0.2557,0.6465],[0.2317,0.6465]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2c-c006', 'etage2c-c006', 'Espace projet', 'Location temporaire', array[]::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2c-c007', 'etage2c', 'C007', 'Atelier C007', 'prive', 0.21345, 0.62640, '[[0.1961,0.6082],[0.2308,0.6082],[0.2308,0.6446],[0.1961,0.6446]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2c-c007', 'etage2c-c007', 'François Bujold', 'Prototypage, Impression 3D', array['Prototypage', 'Impression 3D']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2c-c008', 'etage2c', 'C008', 'Atelier C008', 'prive', 0.17920, 0.62640, '[[0.1641,0.6082],[0.1943,0.6082],[0.1943,0.6446],[0.1641,0.6446]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2c-c008', 'etage2c-c008', 'Arnaud Carignan', 'Couture, Cuir', array['Couture', 'Cuir']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2c-c009', 'etage2c', 'C009', 'Atelier C009', 'prive', 0.19745, 0.58490, '[[0.1641,0.568],[0.2308,0.568],[0.2308,0.6018],[0.1641,0.6018]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2c-c009', 'etage2c-c009', 'Craig Therrien', 'Art visuel', array['Art visuel']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2c-c010', 'etage2c', 'C010', 'Atelier C010', 'prive', 0.19745, 0.54435, '[[0.1641,0.5271],[0.2308,0.5271],[0.2308,0.5616],[0.1641,0.5616]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2c-c010', 'etage2c-c010', 'Olivier Heaps', 'Ébénisterie, Métallurgie, CNC', array['Ébénisterie', 'Métallurgie', 'CNC']::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2c-c011', 'etage2c', 'C011', 'Atelier C011', 'prive', 0.24075, 0.70405, '[[0.2263,0.6817],[0.2552,0.6817],[0.2552,0.7264],[0.2263,0.7264]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2c-c011', 'etage2c-c011', 'Espace projet', 'Location temporaire', array[]::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2c-c012', 'etage2c', 'C012', 'Atelier C012', 'prive', 0.20990, 0.70405, '[[0.1952,0.6817],[0.2246,0.6817],[0.2246,0.7264],[0.1952,0.7264]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2c-c012', 'etage2c-c012', 'Espace projet', 'Location temporaire', array[]::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
insert into public.zones (id, floor_id, code, label, category, x, y, polygon) values ('etage2c-c013', 'etage2c', 'C013', 'Atelier C013', 'prive', 0.17875, 0.70405, '[[0.1641,0.6817],[0.1934,0.6817],[0.1934,0.7264],[0.1641,0.7264]]'::jsonb)
  on conflict (id) do update set code = excluded.code, label = excluded.label, category = excluded.category, x = excluded.x, y = excluded.y, polygon = excluded.polygon;
insert into public.workshops (id, zone_id, name, type, specialties) values ('atelier-etage2c-c013', 'etage2c-c013', 'Espace projet', 'Location temporaire', array[]::text[])
  on conflict (zone_id) do update set name = excluded.name, type = excluded.type, specialties = excluded.specialties;
