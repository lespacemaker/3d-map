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

## Supabase

Le projet est déjà configuré dans `.env.production` (URL et clé *publishable*, publiques par conception).

1. Dans *SQL Editor*, coller tout `supabase/setup.sql` puis *Run* : tables, règles d'accès, plans d'origine, locaux et murs.
2. Ouvrir la carte, cliquer sur « Organisateur » et **créer le premier compte** : il devient administrateur.
   Les comptes suivants sont « gérants » ; un admin peut changer un rôle dans la table `profiles`.
3. *Authentication > URL Configuration* : mettre l'adresse du site en ligne comme *Site URL*.

Si Supabase est injoignable, la carte retombe sur les données de démo.
`node --experimental-strip-types scripts/seed-sql.ts` régénère `supabase/setup.sql`.

## Structure

| Dossier | Contenu |
| --- | --- |
| `src/scene` | Scène 3D : dalles d'étage, shader du plan, repères, guirlandes, neige, décor |
| `src/components` | Interface : en-tête et recherche, sélecteur d'étage, légende, fiche |
| `src/lib` | Client Supabase et chargement des données (repli sur la démo) |
| `src/data` | Données de démo extraites du PDF |
| `supabase` | Schéma, règles d'accès (RLS) et données initiales |
| `src/editor` | Éditeur organisateur, connexion admin |
| `scripts` | `seed-sql.ts` régénère `supabase/setup.sql` |

Les positions des zones sont stockées en coordonnées normalisées (0 à 1) sur l'image du plan :
un nouveau plan au même cadrage garde toutes les zones en place.
