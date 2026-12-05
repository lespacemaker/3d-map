# Architecture

Vue d'ensemble de la carte 3D des ateliers de LESPACEMAKER : à quoi sert chaque module et comment ils
travaillent ensemble. Pour l'installation pas à pas, voir le [README](README.md).

## En une phrase

Une application **React + Three.js** (Vite, TypeScript) servie en statique par **Netlify**, qui lit et écrit
directement dans **Supabase** (base Postgres, authentification, stockage de fichiers). Il n'y a **pas de
serveur à nous** : toute la sécurité repose sur les règles RLS et les fonctions SQL de Supabase.
Sans Supabase configuré, la carte tourne sur des **données de démo** intégrées au code.

## Vue d'ensemble

```mermaid
flowchart LR
  subgraph Navigateur["Navigateur (application React)"]
    direction TB
    App["App.tsx<br/>aiguillage par #hash"]
    Carte["Carte publique<br/>scene/ + components/"]
    Editeur["Éditeur organisateur<br/>#organisateur · editor/"]
    Recap["Récapitulatif admin<br/>#recap · admin/"]
    Gerant["Mon atelier<br/>#atelier · manager/"]
    Lib["lib/<br/>store · sync · api · workshops · plans · options"]
    Demo["data/<br/>données de démo"]
    App --> Carte & Editeur & Recap & Gerant
    Carte & Editeur & Recap & Gerant --> Lib
    Lib -. repli si Supabase absent .-> Demo
  end

  subgraph Supabase
    direction TB
    Auth["Auth<br/>comptes, courriels"]
    DB[("Postgres<br/>tables + RLS + fonctions")]
    Storage[("Storage<br/>buckets plans et photos")]
  end

  Netlify["Netlify<br/>build Vite → dist/"] -- sert les fichiers --> Navigateur
  Lib -- "supabase-js (clé publique)" --> Auth & DB & Storage
  Auth -- "trigger à l'inscription" --> DB
```

## Les quatre écrans

`App.tsx` choisit l'écran selon l'ancre de l'adresse (`location.hash`), sans routeur :

| Adresse | Écran | Qui | Dossier |
| --- | --- | --- | --- |
| `/` | Carte 3D publique : extérieur, étages, fiches, recherche, légende, bouton « Un commentaire ? » | tout le monde | `src/scene`, `src/components` |
| `#organisateur` | Éditeur 2D : murs, locaux, corridors, escaliers, sorties, plans, gérants | admins | `src/editor` |
| `#recap` | Récapitulatif : ateliers et gérants, comptes et admins, listes de choix, retours | admins | `src/admin` |
| `#atelier` | Mon atelier : fiche, liens, spécialités et photos des ateliers confiés | gérants (et admins) | `src/manager` |

`#organisateur` et `#recap` passent par `editor/AdminGate.tsx` (connexion puis vérification du rôle `admin`).
`#atelier` gère sa propre connexion avec les mêmes composants de `src/auth`.

## Le cœur : les données de la carte

Tout tourne autour d'un objet `MapData` (`src/types.ts`) : des **étages** (`Floor`, avec l'image du plan
actif), des **locaux** (`Zone`, avec catégorie, contour et éventuellement un `Workshop`) et des **murs** (`Wall`).
Les coordonnées sont **normalisées de 0 à 1** sur l'image du plan : `data/building.ts` (`toWorld`) les convertit
en mètres pour la scène 3D. C'est ce qui permet de remplacer un plan sans redessiner les locaux.

```mermaid
sequenceDiagram
  participant App as App.tsx
  participant Api as lib/api.ts
  participant Store as lib/store.ts
  participant Sync as lib/sync.ts
  participant SB as Supabase
  participant UI as Carte / Éditeur

  App->>Api: loadMapData()
  Api->>SB: floors_public, zones (+ workshops, photos), walls
  SB-->>Api: lignes (ou erreur → données de démo)
  Api-->>App: MapData
  App->>Store: initStore(data)
  App->>Sync: startSync(data)
  UI->>Store: useMapData() (lecture, rafraîchie à chaque changement)
  UI->>Store: updateZone / addWall / undo… (éditeur)
  Store-->>Sync: notification de changement
  Sync->>SB: après 700 ms : upsert / delete des seules lignes modifiées
```

- **`lib/api.ts`** charge tout en un seul passage et transforme les lignes Supabase en `MapData`. En cas d'erreur
  ou sans configuration, il renvoie `data/seed.ts` (plans et locaux relevés sur les plans d'architecte).
- **`lib/store.ts`** est le magasin partagé entre la carte et l'éditeur (`useSyncExternalStore`, sans Redux) :
  modifications, annuler / rétablir (100 étapes). En mode démo, il garde un brouillon dans le `localStorage`.
- **`lib/sync.ts`** écoute le magasin et envoie à Supabase la différence avec le dernier état enregistré
  (locaux, ateliers, murs). L'éditeur affiche son statut (« enregistrement… », « enregistré », erreur).
  Ces écritures ne passent que pour un admin (RLS).

La carte et l'éditeur lisent donc **la même source** : ce qu'on dessine dans l'éditeur apparaît aussitôt sur la carte.

## Modules du front

### Carte 3D (`src/scene`, `src/components`)

- `MapScene.tsx` monte le `Canvas` (react-three-fiber), la caméra et les vues : extérieur (`out`),
  tous les étages écartés (`all`) ou un étage.
- `Floor3D.tsx` dessine un étage : dalle avec le plan (`planMaterial.ts`), volumes des locaux, murs, étiquettes,
  escaliers (`Stairs.tsx`). Le clic sur des locaux superposés suit la priorité de `lib/priority.ts` ; les
  ateliers privés dessinés dans une zone « Ateliers » sont rattachés par `lib/nesting.ts`.
- `Shell.tsx` (bâtiment fermé), `Site.tsx` (rues, stationnement, voies ferrées) et le thème de Noël :
  `Snow.tsx`, `Garland.tsx`, `Decorations.tsx` (sapin, cadeaux). Couleurs des catégories : `src/theme.ts`.
- `components/` : en-tête et recherche (`Header`), sélecteur d'étage, légende (cases pour masquer privés,
  sorties, services, murs), fiche d'un local (`ZonePanel`), formulaire de retour (`Feedback`).

### Éditeur organisateur (`src/editor`)

- `Editor.tsx` : plan 2D en SVG, outils (sélection, mur, local, corridor, escalier, sortie), aimantation
  (`snap.ts`), fiche de l'atelier du local sélectionné. Il modifie uniquement le magasin ; `sync.ts` enregistre.
- `PlanPanel.tsx` + `lib/plans.ts` : envoi d'un nouveau plan dans le bucket `plans`, calage, historique des
  versions et activation (fonction SQL `activate_plan`). Le plan actif est remplacé dans le magasin (`setFloor`).
- `Managers.tsx` : gérants d'un atelier par courriel (fonctions `grant_workshop` / `revoke_workshop`).

### Récapitulatif admin (`src/admin/Recap.tsx`)

Quatre onglets, qui lisent et écrivent directement dans Supabase (hors magasin de la carte) :
ateliers et gérants (avec export CSV), comptes et admins (`profiles`, `invite_admin`, `admin_invites`),
listes de choix (`list_options` via `lib/options.ts`), retours des visiteurs (`feedback`).

### Mon atelier (`src/manager/ManagerPage.tsx`)

Le gérant voit les ateliers qu'on lui a confiés (`workshop_managers`) ; un admin les voit tous.
`lib/workshops.ts` enregistre la fiche et gère les photos : réduites à 1600 px dans le navigateur, envoyées dans
le bucket `photos` sous `<id de l'atelier>/…`, puis référencées dans `workshop_photos`.
La carte publique affiche ces changements au prochain chargement.

### Modules partagés

| Fichier | Rôle |
| --- | --- |
| `lib/supabase.ts` | Client unique, `null` si les variables `VITE_SUPABASE_*` manquent |
| `auth/auth.tsx` | Session, rôle (`profiles.role`), connexion, inscription, mot de passe oublié |
| `lib/options.ts` | Listes de choix (spécialités, ateliers partagés) : Supabase, sinon `data/options.ts` |
| `components/MultiSelect.tsx` | Sélecteur de spécialités, utilisé par l'éditeur et Mon atelier |

## Supabase

### Tables

```mermaid
erDiagram
  floors ||--o{ plan_versions : "a des versions (une active)"
  floors ||--o{ zones : contient
  floors ||--o{ walls : contient
  zones ||--o| workshops : "accueille"
  workshops ||--o{ workshop_photos : a
  workshops ||--o{ workshop_managers : "géré par"
  workshops ||--o{ workshop_invites : "invitations en attente"
  profiles ||--o{ workshop_managers : gère
  zones |o--o{ list_options : "atelier partagé situé dans"
```

Plus : `admin_invites` (admins invités par courriel), `feedback` (retours des visiteurs) et la vue
`floors_public` (chaque étage avec son plan actif), lue par la carte.

### Qui peut faire quoi (RLS et fonctions)

| Rôle | Lecture | Écriture |
| --- | --- | --- |
| Visiteur anonyme | étages, plans, locaux, ateliers, photos, murs, listes | envoyer un retour (`feedback`) |
| Gérant | + ses propres liens `workshop_managers` | ses ateliers (`manages(id)`) et leurs photos (table et bucket) |
| Admin | tout | tout (`is_admin()`) |

- `is_admin()` et `manages(w)` sont des fonctions `security definer` utilisées par toutes les règles.
- Le trigger `handle_new_user` crée le profil à l'inscription : **le premier compte devient admin**, puis il
  applique les invitations en attente (`workshop_invites`, `admin_invites`).
- `grant_workshop`, `revoke_workshop`, `workshop_access`, `invite_admin` et `activate_plan` sont les seules
  opérations « métier » côté base ; elles vérifient elles-mêmes `is_admin()`.

### Scripts SQL

| Fichier | Quand l'utiliser |
| --- | --- |
| `supabase/setup.sql` | Installation complète **qui remet tout à zéro** (comptes compris). Généré par `scripts/seed-sql.ts` à partir des migrations et de `src/data` |
| `supabase/migrations/00xx_*.sql` | Évolutions successives, à exécuter une par une sur une base existante |
| `supabase/ateliers-partages.sql`, `ateliers-prives.sql` | Données : fiches des ateliers partagés et des 52 ateliers privés (relançables) |

Les fichiers du dossier partagé du projet (`supabase/*.sql` : `gerants.sql`, `admins.sql`, `listes.sql`,
`retours.sql`, etc.) sont des copies relançables de ces migrations, prêtes à coller dans le *SQL Editor*.

## Déploiement et dépôts

```mermaid
flowchart LR
  Dev["Poste de travail<br/>npm run dev"] -->|git push main| Principal["QuentinDel/lespacemaker-carte-noel"]
  Principal -->|build automatique| Netlify["Netlify<br/>npm run build → dist/"]
  Principal -->|scripts/sync-3d-map.sh<br/>patchs commit par commit| Miroir["lespacemaker/3d-map"]
  Netlify --> Site["Site en ligne"]
  Site -->|supabase-js| SB["Supabase"]
```

- `netlify.toml` : build `npm run build` (vérification TypeScript puis Vite), publication de `dist/`, Node 22,
  et une politique CSP qui n'autorise que nos propres scripts.
- Les variables `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` sont dans `.env.production` : la clé est
  publique par conception, la protection vient des règles RLS.
- Chaque changement poussé sur `main` doit aussi partir sur `lespacemaker/3d-map` avec
  `scripts/sync-3d-map.sh` (les deux dépôts n'ont pas le même format de hachage, d'où la recopie par patchs).
- Un changement de schéma demande en plus d'exécuter la migration correspondante dans Supabase :
  le déploiement Netlify ne touche pas à la base.

## Ajouter une fonctionnalité : où toucher

| Besoin | Fichiers |
| --- | --- |
| Nouvelle catégorie de local | `types.ts`, `theme.ts`, `lib/priority.ts`, outil dans `Editor.tsx`, contrainte `zones_category_check` (migration) |
| Nouveau champ d'atelier | migration SQL, `types.ts`, `lib/api.ts` (lecture), `lib/sync.ts` (écriture éditeur), `lib/workshops.ts` + `ManagerPage.tsx` (gérant), `ZonePanel.tsx` (affichage) |
| Nouvel écran | une ancre dans `App.tsx`, protégée par `AdminGate` si réservé aux admins |
| Nouvelle donnée de démo | `src/data/*`, puis régénérer `setup.sql` avec `scripts/seed-sql.ts` |
