# LESPACEMAKER · Carte des ateliers (édition de Noël)

Carte 3D interactive des ateliers de LESPACEMAKER, inspirée de
[lespacemaker-carte](https://hepworks.github.io/lespacemaker-carte/).

- **Vue publique** : le 2875 rue Hochelaga en 3D (Three.js) avec ses abords (rue Hochelaga, stationnement, voies ferrées, rue Wurtele), puis chaque étage avec ses locaux en volume, recherche, fiche de chaque local, thème de Noël (neige, guirlandes, sapin, couronnes).
- Les contours des locaux sont relevés à la main sur les plans d'architecte : `src/data/building.ts`.
- **Vue organisateur** (`#organisateur`) : éditeur 2D par étage pour dessiner, déplacer et supprimer les murs et les locaux (aimantation, angles droits, annuler/rétablir), et renseigner l'atelier de chaque local. En mode démo, les changements restent dans le navigateur. *À venir : connexion admin, upload des plans, gérants.*
- **Vue gérant** *(étape 3)* : chaque gérant modifie la fiche et les photos de son atelier.

## Démarrer

```bash
npm install
npm run dev
```

Sans configuration, la carte tourne sur les **données de démo** : les 3 plans et les 62 locaux
extraits du jeu de plans d'architecte (directive 11, mai 2026). Aucune donnée d'occupation n'est incluse.

## Brancher Supabase

1. Créer un projet sur [supabase.com](https://supabase.com) (free tier).
2. Dans *SQL Editor*, exécuter `supabase/migrations/0001_init.sql`, `0002_walls.sql`, puis `supabase/seed.sql`.
3. Dans *Storage > plans*, uploader `public/plans/rdc.webp`, `etage2b.webp`, `etage2c.webp`.
4. Copier `.env.example` en `.env.local` et y mettre l'URL et la clé `anon` du projet.
5. Pour devenir admin : `update profiles set role = 'admin' where email = '…';`

## Structure

| Dossier | Contenu |
| --- | --- |
| `src/scene` | Scène 3D : dalles d'étage, shader du plan, repères, guirlandes, neige, décor |
| `src/components` | Interface : en-tête et recherche, sélecteur d'étage, légende, fiche |
| `src/lib` | Client Supabase et chargement des données (repli sur la démo) |
| `src/data` | Données de démo extraites du PDF |
| `supabase` | Schéma, règles d'accès (RLS) et données initiales |
| `scripts` | `seed-sql.mjs` régénère `supabase/seed.sql` |

Les positions des zones sont stockées en coordonnées normalisées (0 à 1) sur l'image du plan :
un nouveau plan au même cadrage garde toutes les zones en place.
