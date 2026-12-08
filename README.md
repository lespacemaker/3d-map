# LESPACEMAKER · Carte des ateliers (édition de Noël)

Carte 3D interactive des ateliers de LESPACEMAKER, inspirée de
[lespacemaker-carte](https://hepworks.github.io/lespacemaker-carte/).

Vue d'ensemble des modules et de leurs échanges : [ARCHITECTURE.md](ARCHITECTURE.md).

- **Vue publique** : le 2875 rue Hochelaga en 3D (Three.js) avec ses abords (rue Hochelaga, stationnement, voies ferrées, rue Wurtele), puis chaque étage avec ses locaux en volume, recherche, fiche de chaque local, thème de Noël (neige, guirlandes, sapin, couronnes).
- Les contours des locaux sont relevés à la main sur les plans d'architecte : `src/data/building.ts`.
- **Vue organisateur** (`#organisateur`) : éditeur 2D par étage pour dessiner, déplacer et supprimer les murs et les locaux (aimantation, angles droits, annuler/rétablir), et renseigner l'atelier de chaque local. En mode démo, les changements restent dans le navigateur. Connexion admin, upload et calage des plans avec historique, et choix des gérants de chaque atelier (par courriel).
- **Vue gérant** (`#atelier`, bouton « 🎨 Mon atelier ») : chaque gérant modifie la présentation, les liens et les photos des ateliers qu'on lui a confiés. Les photos sont réduites à 1600 px avant l'envoi.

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
4. Base déjà installée avant l'espace gérant : exécuter seulement `supabase/migrations/0005_managers.sql`
   (ne pas relancer `setup.sql`, qui remet tout à zéro, comptes compris).

5. Ateliers partagés (bois, métal, forge, textile, cuir, sérigraphie, céramique, 3D et électronique) : exécuter
   `supabase/ateliers-partages.sql`. Fiches et photos reprises de la page Formations du site ; relançable.

6. Ateliers privés du 2e (plan « Espaces réservés : 2nd ») : exécuter `supabase/ateliers-prives.sql` (52 locaux et spécialités ; ajoute aussi les colonnes `specialties` et `memberships` ; relançable).

**Ateliers privés** : dans l'éditeur, outil Local, dessiner l'atelier à l'intérieur d'une zone « Ateliers ».
Sur la carte, il passe au-dessus de la zone, et la fiche de la zone liste les ateliers qu'elle contient.

16. Vide, toilettes, conciergerie : exécuter `supabase/migrations/0017_vide_toilettes_conciergerie.sql`.
15. Murs extérieurs modifiables : exécuter `supabase/migrations/0016_contours.sql`.
14. Premiers soins : exécuter `supabase/migrations/0015_premiers_soins.sql`.
13. Connexion Authentik : voir la section « Connexion Authentik » plus bas, puis exécuter `supabase/migrations/0014_authentik.sql`.
12. Sorties de secours : exécuter `supabase/migrations/0013_sorties.sql`.
11. Listes de choix modifiables : exécuter `supabase/migrations/0012_options.sql` ; onglet « Listes de choix » du récapitulatif.
10. Retours des visiteurs : exécuter `supabase/migrations/0011_feedback.sql` ; ils se lisent dans le récapitulatif, onglet « Retours ».
9. Corridors et escaliers : exécuter `supabase/migrations/0009_circulations.sql` puis `0010_stairs.sql`.
8. Catégorie « Ateliers privés » : exécuter `supabase/migrations/0008_prive.sql`.
7. Invitations d'admin : exécuter `supabase/migrations/0007_admin_invites.sql`.

**Récapitulatif** (`#recap`, bouton « 📋 Récapitulatif » dans l'éditeur) : tous les ateliers avec leurs gérants
(inscrit ou invité), ajout ou retrait d'un gérant, export CSV, et onglet « Comptes et admins » pour passer un compte en admin.

**Donner un atelier à un gérant** : dans l'éditeur, sélectionner le local, remplir le nom de l'atelier, puis ajouter
le courriel du gérant. S'il n'a pas encore de compte, l'invitation s'applique quand il s'inscrit dans « Mon atelier ».

Si Supabase est injoignable, la carte retombe sur les données de démo.
`node --experimental-strip-types scripts/seed-sql.ts` régénère `supabase/setup.sql`.

## Dépôt et déploiement

Le code vit sur `lespacemaker/3d-map` (public). `.github/workflows/pages.yml` publie le site sur GitHub Pages,
https://lespacemaker.github.io/3d-map/, à chaque push sur `main` (réglage : *Settings > Pages > Source : GitHub Actions*).
Le build lit Supabase dans `.env.production` et utilise des chemins relatifs (`base: './'`), donc il marche sous `/3d-map/`.
`https://lespacemaker.github.io/3d-map/**` doit être dans les *Redirect URLs* de Supabase.

L'ancien dépôt `QuentinDel/lespacemaker-carte-noel` (Netlify) n'est plus mis à jour.

## Structure

| Dossier | Contenu |
| --- | --- |
| `src/scene` | Scène 3D : dalles d'étage, shader du plan, repères, guirlandes, neige, décor |
| `src/components` | Interface : en-tête et recherche, sélecteur d'étage, légende, fiche |
| `src/lib` | Client Supabase et chargement des données (repli sur la démo) |
| `src/data` | Données de démo extraites du PDF |
| `supabase` | Schéma, règles d'accès (RLS) et données initiales |
| `src/editor` | Éditeur organisateur, gérants de chaque atelier |
| `src/manager` | Espace gérant : fiche et photos de l'atelier |
| `src/auth` | Connexion, inscription, mot de passe oublié |
| `scripts` | `seed-sql.ts` régénère `supabase/setup.sql` |

Les positions des zones sont stockées en coordonnées normalisées (0 à 1) sur l'image du plan :
un nouveau plan au même cadrage garde toutes les zones en place.

## Connexion Authentik

La carte se connecte par Authentik grâce au fournisseur OIDC personnalisé de Supabase (`custom:authentik`).

1. **Authentik** : *Applications > Create with provider > OAuth2/OpenID*. Client confidentiel, redirect URI
   `https://penpoibdegdrxlkoxlme.supabase.co/auth/v1/callback`, scopes `openid email profile`.
   Depuis Authentik 2025.10, le scope `email` renvoie `email_verified: false` : sans `true`, Supabase ne rattache pas
   un compte existant au même courriel. Si les courriels Authentik sont fiables, créer un *Scope Mapping* `email`
   qui renvoie `"email_verified": True` et le mettre à la place de celui par défaut.
2. **Supabase** : *Authentication > Providers > New Provider > Auto-discovery (OIDC)*, identifiant `custom:authentik`,
   Client ID, Client Secret et issuer `https://<authentik>/application/o/<slug>/`.
   Dans *URL Configuration*, l'adresse du site doit être dans les *Redirect URLs*.
3. Exécuter `supabase/migrations/0014_authentik.sql` : seules les personnes invitées (admin ou gérant) peuvent créer
   un compte, et le récapitulatif (onglet « Comptes et admins ») montre quels comptes sont liés à Authentik.
4. Quand tous les comptes sont liés : `VITE_PASSWORD_LOGIN=off` dans `.env.production`, puis désactiver
   *Email* dans *Authentication > Providers*.

Le bouton est piloté par `VITE_IDP_PROVIDER` et `VITE_IDP_NAME` (`.env.production`).
