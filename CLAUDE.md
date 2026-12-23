# App Cadeaux — famille Delamare
 
Petite app web familiale pour gérer des listes de cadeaux. Usage privé : quelques comptes seulement, pas d'inscription publique, peu de fonctionnalités. Viser la simplicité plutôt que l'exhaustivité.
 
## Stack
 
- **Front** : Vite + React + TypeScript (SPA, `react-router-dom`)
- **Backend** : Supabase Cloud (région UE) — Postgres + Auth + éventuellement Storage
- **Client** : `@supabase/supabase-js`, appelé directement depuis le navigateur avec la clé `anon`
- **Hébergement** : **Cloudflare Workers** (assets statiques, offre gratuite), relié au dépôt GitHub `Foword5/dlmr-kdo`
  - Cloudflare build le projet à chaque push (`npm run build`) puis `npx wrangler deploy` sert `dist/` ; HTTPS automatique
  - Adresse publique : **`https://kdo.delamare.eu`** (domaine enregistré chez OVH, DNS gérés par Cloudflare)
 
## Contraintes impératives
 
- **Le build doit être 100 % statique.** Pas de SSR, pas de Next.js, rien qui nécessite un serveur Node.
- **RLS activée sur chaque table**, avec des policies explicites. Une table sans RLS est lisible/modifiable par n'importe qui possédant la clé `anon`.
- **Jamais la clé `service_role` dans le front** ni dans le dépôt.
- Les secrets publics du front passent par `.env` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) ; `.env` est dans `.gitignore`, fournir un `.env.example`.
- Logique serveur éventuelle : fonctions Postgres (`supabase.rpc`) en priorité, Edge Functions sinon.
- Fichiers uploadés éventuels → Supabase Storage, jamais dans le dépôt. Les avatars proposés sont des fichiers statiques dans `public/avatars/`.
- Interface en **français**.
 
## Authentification
 
- Inscriptions publiques **désactivées** dans Supabase. Les comptes sont créés par **invitation** : depuis l'appli (**Paramètres › Inviter quelqu'un**, juste une adresse e-mail) ou depuis le dashboard. « Créer une liste » (écran Les autres) crée seulement une fiche sans compte, jamais d'invitation.
- Invitation depuis l'appli = **Edge Function `supabase/functions/invite`** : vérifie que l'appelant est connecté et rattaché à une fiche, puis appelle `auth.admin.inviteUserByEmail`. Elle ne crée ni ne rattache aucune fiche : à sa première connexion, l'invité passe par « Qui es-tu ? » (choisir une liste sans compte ou créer la sienne). Clé admin : `SUPABASE_SECRET_KEYS` en priorité (l'ancienne `service_role` peut être désactivée sur le Cloud). La clé admin est fournie à la fonction par Supabase (jamais dans le front ni le dépôt). `verify_jwt = false` (le jeton est vérifié dans la fonction).
  - Déploiement (une fois, puis à chaque modification de la fonction) : `npx supabase login`, `npx supabase link --project-ref <ref>`, `npx supabase functions deploy invite --no-verify-jwt`.
  - E-mail d'invitation en français : `supabase/templates/invite.html` (sujet « Ta liste de cadeaux t'attend 🎁 »), appliqué en local par `config.jsonc` ; à recopier dans le dashboard Cloud (Authentication › Emails › Invite user).
- Email + mot de passe (magic link possible).
- SMTP perso à configurer (adresse e-mail OVH incluse, `ssl0.ovh.net:465`) — le SMTP par défaut de Supabase est réservé aux tests.
- Supabase › Authentication › URL Configuration : Site URL `https://kdo.delamare.eu`, Redirect URLs incluant `http://localhost:5173` et les URLs de preview Cloudflare (`https://*-kdo.<compte>.workers.dev`).
- Toutes les routes sauf `/login` (et reset mot de passe) sont protégées par une garde de session.
 
## Fonctionnalités et schéma

**Voir [docs/BESOINS.md](docs/BESOINS.md)** (référence validée : personnes avec ou sans compte, cadeaux, idées cachées, réservations, commentaires, pastilles, schéma BDD et règles RLS).

Règle clé : sur sa propre liste, on ne voit que ce qu'on a soi-même ajouté — garanti par la RLS, pas seulement par l'UI.
 
Le schéma vit dans des **migrations SQL versionnées** (`supabase/migrations/`, via la CLI Supabase).
 
## Déploiement
 
Cloudflare Workers (projet `kdo`), connecté au dépôt GitHub (Workers & Pages › Create › Import a repository) :

| Réglage | Valeur |
|---|---|
| Branche de production | `main` |
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |
| Variables **de build** | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (injectées au build par Vite ; Settings › Build) |

- Chaque push sur `main` → mise en production ; preview builds activés pour les autres branches.
- `dist/` n'est **jamais commité** (dans `.gitignore`) : Cloudflare build lui-même.
- Routing SPA : la config Wrangler doit avoir `assets.directory = "./dist"` et `assets.not_found_handling = "single-page-application"` (sinon un rechargement sur une route profonde renvoie 404). Pas de `.htaccess`.
- **Domaine `kdo.delamare.eu`** : un Worker ne peut utiliser un domaine perso que si la zone DNS est sur Cloudflare. Les serveurs DNS de `delamare.eu` sont donc confiés à Cloudflare (le domaine reste enregistré chez OVH), avec **tous les enregistrements existants recopiés, dont les MX/SPF/DKIM des e-mails OVH** (utilisés pour le SMTP). Puis Worker › Settings › Domains & Routes › Custom domain `kdo.delamare.eu`.
 
## PWA

- Installable (« Ajouter à l'écran d'accueil ») : `public/manifest.webmanifest`, icônes dans `public/icons/` (cadeau Fluent Emoji, MIT, sur fond prune).
- Service worker écrit à la main, sans dépendance : `public/sw.js`, enregistré **en production seulement** (`src/main.tsx`). Pages : réseau d'abord puis cache ; `assets/` (+ polices du CSS), avatars, icônes : cache d'abord (`ignoreVary`).
- **Consultation hors connexion (lecture seule)** : les lectures Supabase (`GET /rest/v1/…`) passent en « réseau d'abord » et une copie est gardée (cache `kdo-data`). Une fois connecté et en ligne, l'appli précharge toutes les listes, fiches cadeau, commentaires et avatars (`src/lib/offlineData.ts`, au plus toutes les 5 min). **Toutes les lectures passent par `src/lib/queries.ts`** pour que le préchargement produise exactement les mêmes requêtes que les écrans. Les écritures ne sont jamais mises en cache.
- Hors connexion : bandeau « Hors connexion » (`OfflineBanner`) et **tous les boutons d'action masqués** (`useOnline()`). Sans aucune copie : écran `OfflineScreen` ; si la page elle-même n'est pas en cache, `public/offline.html`. Ouverte hors ligne, l'appli se recharge au retour du réseau.
- **Déconnexion = copie `kdo-data` effacée** (elle contient les réservations et commentaires du compte : le compte suivant sur le même téléphone ne doit pas les voir).
- `public/_headers` : `sw.js` et le manifeste en `no-cache` (sinon les mises à jour tardent).
- iPhone : `viewport-fit=cover` + marges `env(safe-area-inset-*)` sur la barre du bas (`Layout.tsx`, `BOTTOM_GAP` = un tiers de la zone du geste d'accueil).
- **Notifications push** (Web Push, sans dépendance côté front) : `src/lib/push.ts`, bouton dans Paramètres (`NotificationsCard`), abonnements dans la table `push_subscription` (un par appareil, enregistré par la RPC `save_push_subscription`). Envoi par les Edge Functions `notify-reservation` (appelée par l'appli après la modification ou le retrait « je n'en veux plus » d'un cadeau ; revérifie tout et ne renvoie rien sur la réservation) et `reminders` (rappels un mois avant Noël et les anniversaires, appelée chaque jour par `.github/workflows/reminders.yml`). Code commun : `supabase/functions/_shared/push.ts`. **Déconnexion = abonnement de l'appareil supprimé** (`signOut()` de `push.ts`). Clés et mise en place : [docs/EXPLOITATION.md](docs/EXPLOITATION.md).
- Tester : `npm run build && npx vite preview` (le service worker n'est pas actif avec `npm run dev`). Changer `VERSION` dans `sw.js` si `offline.html` ou la liste `SHELL_FILES` change.

## Exploitation
 
- Plan gratuit Supabase : pas de restauration point-in-time, et pause d'un projet inactif au bout d'environ une semaine.
- Les deux sont couverts par le workflow GitHub `.github/workflows/backup.yml` (tous les 3 jours : `pg_dump` chiffré en artefact 90 jours, la connexion compte comme activité). Secrets, restauration : **[docs/EXPLOITATION.md](docs/EXPLOITATION.md)**.
- Rappels push : workflow `.github/workflows/reminders.yml`, tous les jours (même doc).
 
## Plan d'action
 
1. [x] Valider les fonctionnalités et le schéma (docs/BESOINS.md)
2. [ ] Créer le projet Supabase (UE), désactiver les inscriptions, configurer URLs + SMTP
3. [x] Écrire la migration initiale (tables, fonctions de rattachement `person`, RLS + policies)
4. [ ] Tester les policies avec 2 comptes (le propriétaire ne doit pas voir les réservations)
5. [x] Scaffolder le front : `npm create vite@latest -- --template react-ts`, client Supabase, routing, garde d'auth
6. [x] Écrans : connexion, ma liste, listes des autres + réservation (MVP)
7. [ ] Pousser le dépôt sur GitHub, connecter Cloudflare Workers, brancher `kdo.delamare.eu`, premier déploiement
8. [ ] Sauvegarde et anti-pause (workflow prêt ; reste à créer les secrets GitHub après l'étape 2)
 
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
 