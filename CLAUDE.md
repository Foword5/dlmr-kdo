# App Cadeaux — famille Delamare
 
Petite app web familiale pour gérer des listes de cadeaux. Usage privé : quelques comptes seulement, pas d'inscription publique, peu de fonctionnalités. Viser la simplicité plutôt que l'exhaustivité.
 
## Stack
 
- **Front** : Vite + React + TypeScript (SPA, `react-router-dom`)
- **Backend** : Supabase Cloud (région UE) — Postgres + Auth + éventuellement Storage
- **Client** : `@supabase/supabase-js`, appelé directement depuis le navigateur avec la clé `anon`
- **Hébergement** : **Cloudflare Pages** (offre gratuite), relié au dépôt GitHub
  - Cloudflare build le projet à chaque push (`npm run build`) et sert `dist/` ; HTTPS automatique
  - Domaine `delamare.eu` enregistré chez OVH (l'hébergement OVH n'est plus utilisé pour l'appli)
 
## Contraintes impératives
 
- **Le build doit être 100 % statique.** Pas de SSR, pas de Next.js, rien qui nécessite un serveur Node.
- **RLS activée sur chaque table**, avec des policies explicites. Une table sans RLS est lisible/modifiable par n'importe qui possédant la clé `anon`.
- **Jamais la clé `service_role` dans le front** ni dans le dépôt.
- Les secrets publics du front passent par `.env` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) ; `.env` est dans `.gitignore`, fournir un `.env.example`.
- Logique serveur éventuelle : fonctions Postgres (`supabase.rpc`) en priorité, Edge Functions sinon.
- Fichiers uploadés éventuels → Supabase Storage, jamais dans le dépôt. Les avatars proposés sont des fichiers statiques dans `public/avatars/`.
- Interface en **français**.
 
## Authentification
 
- Inscriptions publiques **désactivées** dans Supabase ; les comptes sont créés/invités depuis le dashboard.
- Email + mot de passe (magic link possible).
- SMTP perso à configurer (adresse e-mail OVH incluse, `ssl0.ovh.net:465`) — le SMTP par défaut de Supabase est réservé aux tests.
- Supabase › Authentication › URL Configuration : Site URL = adresse publique de l'appli (domaine à décider, voir Déploiement), Redirect URLs incluant `http://localhost:5173` et les URLs de preview Cloudflare (`https://*.<projet>.pages.dev`).
- Toutes les routes sauf `/login` (et reset mot de passe) sont protégées par une garde de session.
 
## Fonctionnalités et schéma

**Voir [docs/BESOINS.md](docs/BESOINS.md)** (référence validée : personnes avec ou sans compte, cadeaux, idées cachées, réservations, commentaires, pastilles, schéma BDD et règles RLS).

Règle clé : sur sa propre liste, on ne voit que ce qu'on a soi-même ajouté — garanti par la RLS, pas seulement par l'UI.
 
Le schéma vit dans des **migrations SQL versionnées** (`supabase/migrations/`, via la CLI Supabase).
 
## Déploiement
 
Cloudflare Pages, connecté au dépôt GitHub (Workers & Pages › Create › Pages › Connect to Git) :

| Réglage | Valeur |
|---|---|
| Branche de production | `main` |
| Framework preset | Vite (ou React (Vite)) |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Variables d'environnement | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (injectées au build par Vite) |

- Chaque push sur `main` → mise en production ; chaque autre branche → URL de preview `*.pages.dev`.
- `dist/` n'est **jamais commité** (dans `.gitignore`) : Cloudflare build lui-même.
- Routing SPA : Cloudflare Pages renvoie `index.html` pour les routes inconnues tant qu'il n'y a pas de `404.html` à la racine de `dist/`. Pas de `.htaccess`.
- **Domaine (à décider)** :
  - sous-domaine (ex. `kdo.delamare.eu`) : simple CNAME à ajouter dans la zone DNS OVH ;
  - `delamare.eu` lui-même : il faut confier les serveurs DNS du domaine à Cloudflare et y recopier tous les enregistrements existants, **dont les MX des e-mails OVH** (utilisés pour le SMTP).
 
## Exploitation
 
- Plan gratuit Supabase : pas de restauration point-in-time → prévoir un `pg_dump` régulier.
- Un projet gratuit inactif est mis en pause au bout d'environ une semaine → prévoir un ping planifié si l'usage est rare.
 
## Plan d'action
 
1. [x] Valider les fonctionnalités et le schéma (docs/BESOINS.md)
2. [ ] Créer le projet Supabase (UE), désactiver les inscriptions, configurer URLs + SMTP
3. [x] Écrire la migration initiale (tables, fonctions de rattachement `person`, RLS + policies)
4. [ ] Tester les policies avec 2 comptes (le propriétaire ne doit pas voir les réservations)
5. [x] Scaffolder le front : `npm create vite@latest -- --template react-ts`, client Supabase, routing, garde d'auth
6. [x] Écrans : connexion, ma liste, listes des autres + réservation (MVP)
7. [ ] Pousser le dépôt sur GitHub, connecter Cloudflare Pages, choisir le domaine, premier déploiement
8. [ ] Sauvegarde et anti-pause
 
## Développement local

- `npx supabase start` (Docker) : Postgres + Auth en local, migrations appliquées ; `npx supabase db reset` rejoue migrations + `supabase/seed.sql` (comptes de test, **local uniquement**).
- `.env.local` pointe vers `http://127.0.0.1:54321` avec la clé anon locale (affichée par `npx supabase status`).
- `npm run dev` → http://localhost:5173. E-mails locaux (invitation, mot de passe) : Mailpit sur http://127.0.0.1:54324.

## Design

**Voir [docs/DESIGN.md](docs/DESIGN.md)** : UI avec Mantine v7, palette « Prune », police Inter, règles d'ergonomie pour un public peu à l'aise avec l'informatique.

## Conventions
 
- Code et noms techniques en anglais, textes d'interface et commentaires métier en français.
- Composants fonctionnels + hooks ; pas de librairie d'état globale tant que ce n'est pas nécessaire.
- Garder les dépendances au minimum (build final léger).
 