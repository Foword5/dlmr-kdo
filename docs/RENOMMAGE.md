# Renommage : « Mère Noël », `mere-noel.delamare.eu`, dépôt `mere-noel`

Ce qui a déjà été fait dans le code (branche `renommage`), puis tout ce qui reste à faire à la main, **dans l'ordre**. Cocher au fur et à mesure.

Ancien → nouveau :

| | Avant | Après |
|---|---|---|
| Nom affiché | Liste de cadeaux (« Cadeaux » sous l'icône) | **Mère Noël** |
| Adresse | `https://kdo.delamare.eu` | **`https://mere-noel.delamare.eu`** |
| Dépôt GitHub | `Foword5/dlmr-kdo` | **`Foword5/mere-noel`** |
| Projet Supabase local (`project_id`) | `dlmr-kdo` | `mere-noel` |

**Ne change pas** (volontairement) :
- le Worker Cloudflare reste nommé **`kdo`** (`wrangler.jsonc`) : Cloudflare refuse de builder si le nom du fichier ne correspond pas au Worker connecté. Voir l'annexe B pour le renommer quand même ;
- les noms techniques internes `kdo-*` (caches du service worker, archives de sauvegarde) et `kdo.*` (préférences enregistrées dans le navigateur) : invisibles, et les changer ferait perdre les préférences de tri et le cache hors connexion ;
- la base de données en ligne : comptes, listes, réservations, commentaires ne dépendent ni du nom ni du domaine. **Aucune migration.**

---

## 0. Déjà fait dans la branche `renommage`

- [x] Titre de l'onglet, nom de l'appli installée et nom sous l'icône : `index.html` (`<title>`, `apple-mobile-web-app-title`), `public/manifest.webmanifest` (`name`, `short_name`).
- [x] Nom en haut à gauche sur ordinateur (`Layout.tsx`), titre de l'écran de connexion (`LoginPage.tsx`), page « Pas de connexion » (`public/offline.html`).
- [x] Tutoriel d'installation (`InstallSheet.tsx`) : « Ouvre **mere-noel.delamare.eu** » et « l'icône « Mère Noël » ».
- [x] `VERSION` du service worker passée à `v4` (sinon `offline.html` resterait l'ancien dans le cache des téléphones).
- [x] E-mails `supabase/templates/invite.html` et `recovery.html` : nom sous l'icône, texte, adresse de l'icône (`https://mere-noel.delamare.eu/icons/icon-192.png`) et lien de bas de page.
  > Cette branche contient aussi la PR #17 (e-mails mis en forme), pas encore fusionnée : fusionner **cette** PR suffit, la #17 se fermera toute seule (ou la fusionner d'abord, peu importe).
- [x] Sujet de l'e-mail d'invitation (`supabase/config.jsonc`, local) : « Ta liste de cadeaux t'attend sur Mère Noël 🎁 ».
- [x] `project_id` Supabase local, `name` dans `package.json` / `package-lock.json`.
- [x] Documentation : `README.md`, `CLAUDE.md`, `docs/BESOINS.md`, `docs/DESIGN.md`.

---

## 1. Avant de commencer

- [ ] Choisir un moment calme (pas la veille de Noël 🙂) : tout le monde devra **se reconnecter** et **réinstaller l'icône** (voir étape 8).
- [ ] Vérifier qu'aucune autre PR ne touche les mêmes fichiers (la #16 `notifications` est ouverte : la fusionner avant ou après, et résoudre un éventuel conflit dans `CLAUDE.md`).
- [ ] Facultatif mais rassurant : lancer une sauvegarde à la main (GitHub › Actions › « Sauvegarde base » › Run workflow).

## 2. Renommer le dépôt GitHub

- [ ] GitHub › dépôt `dlmr-kdo` › **Settings** › General › Repository name : `mere-noel` › **Rename**.
- [ ] Vérifier que l'ancienne adresse redirige : ouvrir `https://github.com/Foword5/dlmr-kdo` → doit arriver sur `.../mere-noel`.
  - GitHub garde cette redirection tant qu'aucun dépôt ne reprend le nom `dlmr-kdo` : **ne jamais recréer de dépôt `dlmr-kdo`**.
- [ ] Les PR, issues, secrets (`SUPABASE_DB_URL`, `BACKUP_PASSPHRASE`) et le workflow de sauvegarde suivent tout seuls : rien à refaire.
- [ ] Sur chaque copie locale du dépôt (ordinateur) :
  ```bash
  git remote set-url origin https://github.com/Foword5/mere-noel.git
  git remote -v   # vérifier
  ```
  (facultatif : la redirection de GitHub suffit, mais c'est plus propre). Renommer le dossier local si on veut.

## 3. Vérifier que Cloudflare suit le dépôt renommé

- [ ] Cloudflare › **Workers & Pages** › Worker **`kdo`** › **Settings** › **Build** › *Git repository* : doit afficher `Foword5/mere-noel`.
- [ ] Si c'est encore l'ancien nom ou « disconnected » : **Disconnect** puis **Connect** → choisir `Foword5/mere-noel`, branche de production `main`, et revérifier :
  - Build command : `npm run build`
  - Deploy command : `npx wrangler deploy`
  - Variables de build (Settings › Build › *Variables and secrets*) : `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` toujours présentes.
  - Si l'appli GitHub de Cloudflare n'a accès qu'à certains dépôts : GitHub › Settings (du compte) › Applications › *Cloudflare Workers and Pages* › Configure › vérifier que `mere-noel` est coché.
- [ ] Le test final se fera à l'étape 5 (le merge doit déclencher un build).

## 4. Brancher le nouveau domaine (en gardant l'ancien)

La zone `delamare.eu` est déjà sur Cloudflare : pas de DNS à toucher chez OVH.

- [ ] Cloudflare › Worker **`kdo`** › **Settings** › **Domains & Routes** › **+ Add** › **Custom domain** › `mere-noel.delamare.eu` › Add domain.
  - Cloudflare crée tout seul l'enregistrement DNS et le certificat HTTPS (quelques minutes).
- [ ] **Garder `kdo.delamare.eu`** pour l'instant (il sera redirigé à l'étape 9).
- [ ] Vérifier : `https://mere-noel.delamare.eu` affiche l'appli (encore l'ancien nom tant que la PR n'est pas fusionnée, c'est normal) avec le cadenas HTTPS.
- [ ] Vérifier Cloudflare › `delamare.eu` › **DNS** : une entrée `mere-noel` (type *Worker*) est apparue, et **les enregistrements MX / SPF / DKIM d'OVH sont intacts** (ils servent au SMTP).

## 5. Supabase : adresses autorisées

Les liens des e-mails (invitation, mot de passe oublié) renvoient vers l'adresse **depuis laquelle on a fait la demande** (`window.location.origin`). Supabase refuse toute adresse absente de la liste : il faut donc **les deux adresses** pendant la transition.

- [ ] Supabase › projet › **Authentication** › **URL Configuration** :
  - **Site URL** : `https://mere-noel.delamare.eu`
  - **Redirect URLs** : ajouter `https://mere-noel.delamare.eu/**`
  - **garder** `https://kdo.delamare.eu/**` (supprimé à l'étape 10), `http://localhost:5173/**` et les previews Cloudflare (`https://*-kdo.<compte>.workers.dev/**`, inchangées car le Worker s'appelle toujours `kdo`).
- [ ] Save.

## 6. Fusionner la PR et vérifier la mise en ligne

- [ ] Fusionner la PR `renommage` dans `main`.
- [ ] Cloudflare › Worker `kdo` › **Deployments** : un nouveau build démarre dans la minute et finit en *Success*.
  - S'il ne démarre pas : revenir à l'étape 3 (connexion au dépôt).
- [ ] Ouvrir `https://mere-noel.delamare.eu` en navigation privée :
  - [ ] l'onglet s'appelle « Mère Noël » ;
  - [ ] l'écran de connexion affiche « Mère Noël » ;
  - [ ] connexion OK, listes visibles ;
  - [ ] sur ordinateur, « Mère Noël » en haut à gauche ;
  - [ ] Paramètres › Installer l'appli : le tutoriel parle de `mere-noel.delamare.eu`.
- [ ] Ouvrir `https://kdo.delamare.eu` : sert la même nouvelle version (normal, jusqu'à l'étape 9).

## 7. Supabase : e-mails

Les fichiers du dépôt ne servent qu'en local : il faut **recopier** dans le dashboard.

- [ ] Supabase › **Authentication** › **Emails** › *Templates* › **Invite user** :
  - Subject : `Ta liste de cadeaux t'attend sur Mère Noël 🎁`
  - Body (onglet *Source*) : copier **tout** le contenu de `supabase/templates/invite.html` (depuis GitHub, bouton *Raw*, puis tout sélectionner).
  - Save.
- [ ] **Reset password** :
  - Subject : `Ton nouveau mot de passe 🔑`
  - Body : tout `supabase/templates/recovery.html`.
  - Save.
- [ ] Supabase › **Authentication** › **Emails** › *SMTP Settings* : **Sender name** → `Mère Noël` (c'est le nom affiché dans la boîte de réception). L'adresse d'envoi en `@delamare.eu`, l'hôte `ssl0.ovh.net:465` et le mot de passe **ne changent pas**.
- [ ] Tester :
  - [ ] depuis `https://mere-noel.delamare.eu`, page de connexion › **Mot de passe oublié ?** avec ton adresse → l'e-mail arrive, expéditeur « Mère Noël », icône visible, le bouton ouvre bien `mere-noel.delamare.eu/mot-de-passe` ;
  - [ ] Paramètres › **Inviter quelqu'un** vers une adresse de test à toi → l'e-mail arrive avec le bon sujet, le lien ouvre `mere-noel.delamare.eu` et permet de choisir un mot de passe.
  - Si le lien renvoie vers une page d'erreur Supabase ou vers l'ancienne adresse : revoir l'étape 5.
  - Si l'icône n'apparaît pas dans l'e-mail : vérifier que `https://mere-noel.delamare.eu/icons/icon-192.png` s'ouvre dans le navigateur.

## 8. Faire passer la famille sur la nouvelle adresse

Pour le navigateur, une nouvelle adresse = **un nouveau site** : il ne connaît pas la session ni l'icône de l'ancien.

- [ ] Envoyer un message à la famille, par exemple :

  > 🎅 La liste de cadeaux change de nom : elle s'appelle maintenant **Mère Noël** et se trouve à l'adresse **mere-noel.delamare.eu**.
  > 1. Ouvre **mere-noel.delamare.eu** (Safari sur iPhone, Chrome sur Android).
  > 2. Connecte-toi avec ton e-mail et ton mot de passe habituels (rien n'est perdu : ta liste et tes réservations sont toujours là).
  > 3. Ajoute-la à ton écran d'accueil : Paramètres › **Installer l'appli** explique comment.
  > 4. Supprime l'ancienne icône « Cadeaux » (appui long sur l'icône › Supprimer).
  >
  > Mot de passe oublié ? Bouton « Mot de passe oublié ? » sur l'écran de connexion.

- [ ] Aider en direct ceux qui sont moins à l'aise (Mamie…).
- [ ] Les invitations envoyées **avant** le changement pointent vers `kdo.delamare.eu` : elles marchent encore (étape 5), puis seront redirigées (étape 9). En cas de doute, renvoyer l'invitation depuis la nouvelle adresse.

## 9. Rediriger l'ancienne adresse (après quelques semaines)

À faire **quand tout le monde a la nouvelle icône** : à partir de là, l'ancienne icône sur l'écran d'accueil ne s'ouvrira plus normalement (elle sautera vers la nouvelle adresse, déconnectée).

- [ ] Cloudflare › zone **`delamare.eu`** › **Rules** › **Redirect Rules** › *Create rule* (ou modèle *Redirect from one domain to another*) :
  - Nom : `kdo vers mere-noel`
  - Si : *Hostname* **equals** `kdo.delamare.eu`
  - Alors : *Dynamic*, expression `concat("https://mere-noel.delamare.eu", http.request.uri.path)`
  - Status code : **301**
  - **Preserve query string** : coché
  - Deploy.
- [ ] Il faut que `kdo.delamare.eu` reste « proxifié » par Cloudflare pour que la règle s'applique. Deux possibilités :
  - le laisser en *Custom domain* du Worker (rien à faire dans les DNS) ;
  - **ou**, si on l'a retiré du Worker, créer une entrée DNS « factice » dans la zone `delamare.eu` › DNS › Records : type `AAAA`, nom `kdo`, adresse `100::`, **Proxied** (nuage orange, obligatoire : en « DNS only » la règle ne s'applique pas). Supprimer avant toute autre entrée `kdo` restante.
- [ ] Vérifier :
  ```bash
  curl -sI https://kdo.delamare.eu/listes | grep -i -E "^(HTTP|location)"
  # attendu : HTTP/2 301  +  location: https://mere-noel.delamare.eu/listes
  ```
  et ouvrir `https://kdo.delamare.eu` dans un navigateur → arrive sur `mere-noel.delamare.eu`.

## 10. Nettoyage (encore plus tard, quand plus personne n'utilise l'ancienne adresse)

- [ ] Supabase › Authentication › URL Configuration › Redirect URLs : retirer `https://kdo.delamare.eu/**`.
- [ ] Garder la redirection de l'étape 9 aussi longtemps que possible (elle est gratuite). Pour la supprimer un jour : supprimer la règle, puis retirer `kdo.delamare.eu` des *Custom domains* du Worker (ou supprimer l'entrée DNS `kdo` factice).

## 11. Développement local (sur chaque ordinateur qui fait tourner l'appli en local)

Le `project_id` local est passé de `dlmr-kdo` à `mere-noel` : la CLI Supabase crée de **nouveaux conteneurs Docker** et une **nouvelle base locale vide**.

- [ ] **Avant** de récupérer la branche (ou avec l'ancien nom) : `npx supabase stop --project-id dlmr-kdo` (ajouter `--no-backup` pour supprimer aussi les données locales de l'ancien projet).
- [ ] Après `git pull` : `npx supabase start` puis `npx supabase db reset` (migrations + comptes de test).
- [ ] `.env.local` : rien à changer (même URL `http://127.0.0.1:54321`, même clé anon locale ; vérifier avec `npx supabase status` au besoin).
- [ ] Rien à faire côté Supabase en ligne : `npx supabase link --project-ref <ref>` et le déploiement de la fonction `invite` ne dépendent pas du `project_id` local. La fonction n'a **pas besoin d'être redéployée** (elle ne contient ni le nom ni l'adresse).

## 12. Claude Code et autres outils

- [ ] Les sessions Claude Code (web/app) sont rattachées au dépôt par son nom : pour les prochaines, **choisir `Foword5/mere-noel`**. Si un environnement cloud liste les dépôts (Settings › Environments › Repositories), y remplacer `dlmr-kdo` par `mere-noel`.
- [ ] Favoris / marque-pages : `https://mere-noel.delamare.eu`, `https://github.com/Foword5/mere-noel`.
- [ ] Gestionnaire de mots de passe : ajouter `mere-noel.delamare.eu` à l'entrée existante (sinon il ne proposera pas le mot de passe sur la nouvelle adresse).

## 13. Vérification finale

- [ ] `https://mere-noel.delamare.eu` : nom, connexion, listes, réservation, commentaire OK.
- [ ] Installée sur un iPhone : l'icône s'appelle « Mère Noël ».
- [ ] Installée sur un Android : idem ; le bouton « Installer maintenant » apparaît dans Paramètres › Installer l'appli (Chrome).
- [ ] Hors connexion (mode avion, appli installée) : listes consultables, page « Pas de connexion · Mère Noël » si rien en cache.
- [ ] E-mails d'invitation et de mot de passe : bons textes, bon expéditeur, bons liens.
- [ ] `https://kdo.delamare.eu` redirige (après l'étape 9).
- [ ] GitHub › Actions › « Sauvegarde base » : la prochaine exécution (tous les 3 jours) est verte.

---

## Annexe A — Changer aussi l'icône (facultatif)

L'icône reste le cadeau sur fond prune. Pour une icône plus « Noël » (bonnet, sapin, Mère Noël…) : remplacer les fichiers de `public/icons/` en gardant **les mêmes noms et tailles** (voir `public/manifest.webmanifest`), changer `VERSION` dans `public/sw.js`, mettre à jour `CREDITS.md` si l'image vient d'un kit. Les téléphones mettent l'icône à jour d'eux-mêmes sur Android (avec un délai) ; sur iPhone, il faut réinstaller.

## Annexe B — Renommer aussi le Worker Cloudflare `kdo` (déconseillé)

Le nom du Worker ne se voit que dans le dashboard et dans les adresses de preview (`…-kdo.<compte>.workers.dev`). Pour le renommer quand même :
1. Cloudflare › Worker `kdo` › Settings › General › renommer en `mere-noel`.
2. **Dans le même temps**, changer `"name": "kdo"` en `"name": "mere-noel"` dans `wrangler.jsonc` et pousser (sinon le build échoue : « name mismatch »).
3. Vérifier que les domaines personnalisés sont toujours attachés (Settings › Domains & Routes).
4. Supabase › Redirect URLs : remplacer `https://*-kdo.<compte>.workers.dev/**` par `https://*-mere-noel.<compte>.workers.dev/**`.
5. Mettre à jour `CLAUDE.md` (« projet `kdo` »).
