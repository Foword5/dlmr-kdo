# Besoins — App Cadeaux Delamare

Document de référence fonctionnel. Fait foi sur la partie « Fonctionnalités » et « Schéma » du [CLAUDE.md](../CLAUDE.md).

## 1. Principe

Chaque membre de la famille a **une liste de Noël permanente** (pas de date de fin). Tout le monde voit les listes des autres, peut **réserver** un cadeau, **proposer des idées** et **commenter**, sans que la personne concernée ne le voie jamais.

> **Règle d'or : sur sa propre liste, on ne voit que ce qu'on a soi-même ajouté.**
> Pas de réservation, pas d'idée des autres, pas de commentaire, pas de catégorie créée par un autre.
> Garantie par la RLS Postgres, pas seulement par l'interface.

## 2. Vocabulaire

| Terme | Définition |
|---|---|
| **Personne** | Membre de la famille qui a une liste. Peut avoir un compte (login) **ou non** (enfant, grand-parent…). |
| **Utilisateur** | Personne qui a un compte et se connecte. |
| **Propriétaire** | La personne à qui appartient la liste. |
| **Souhait** | Cadeau ajouté par le propriétaire sur sa propre liste. |
| **Idée** | Cadeau ajouté par quelqu'un d'autre sur la liste d'une personne. Invisible pour celle-ci. |
| **Proposition** | Idée **sans auteur** (`created_by` NULL), affichée « Proposition » au lieu de « Idée de … ». Sert aux idées importées (tableur de Noël) ; l'appli ne crée jamais d'idée anonyme. |
| **Cadeau** | Terme générique : souhait ou idée (même objet technique). |

## 3. Personnes

- N'importe quel utilisateur peut **créer une personne sans compte** (juste un nom) et lui ajouter des idées.
- Une personne sans compte a une liste alimentée uniquement par des idées ; tout le monde la voit en entier.
- Les comptes sont toujours créés par **invitation** (pas d'inscription publique) :
  - depuis l'appli, par n'importe quel membre : **Paramètres › Inviter quelqu'un**, on saisit juste l'adresse e-mail ;
  - ou depuis le dashboard Supabase ;
  - dans les deux cas, l'invité reçoit un e-mail, choisit son mot de passe puis passe par « Qui êtes-vous ? » : il choisit sa fiche s'il en a déjà une (ex. Mamie : les idées déjà proposées lui restent cachées) ou crée la sienne.
- Créer une liste (« Créer une liste ») ne crée qu'une **personne sans compte**, jamais d'invitation.

### Couleur de la liste

- Chacun choisit une **couleur** pour sa liste (`person.color`, 15 couleurs ; vide = prune), au même endroit que son nom et son image, et modifiable par les mêmes personnes.
- Elle colore sa liste et ses fiches cadeau quand les autres les consultent, sa carte dans « Les autres », ses initiales, et l'info **« Réservé par X »** (dans la couleur de X).

### Image de la personne

- Chaque personne peut avoir une **image** (avatar), **optionnelle** : sans image, l'appli affiche ses initiales.
- **Pas d'upload** : on choisit parmi une liste d'images proposées, livrées avec l'appli (`public/avatars/`).
- La base ne stocke que le **nom du fichier** (ex. `renne.png`).
- Modifiable par les mêmes personnes que le nom : soi-même, ou n'importe qui pour une personne sans compte.

### Première connexion : « Qui êtes-vous ? »

Tant qu'un compte n'est rattaché à aucune personne, l'appli affiche cet écran **à la place de toute autre page** (hors connexion / mot de passe) :

- **Choisir sa fiche** parmi les personnes **sans compte** (ex. Mamie, qui a déjà des idées sur sa liste) ;
- ou **« Je ne suis pas dans la liste »** → saisir son nom, une nouvelle personne est créée.

Une fois rattachée, la personne ne voit plus que ce qu'elle a ajouté elle-même : les idées déjà saisies sur sa fiche deviennent cachées pour elle. ✅

- Se tromper de fiche ne révèle rien (on perd au contraire la visibilité des idées de cette liste). Correction manuelle de `user_id` dans le dashboard.
- Tant qu'il n'est rattaché à rien, un compte ne voit aucun cadeau, aucune réservation, aucun commentaire (seulement les noms pour choisir sa fiche).
- Étape distincte de la page « Définir mon mot de passe » (qui sert aussi à la réinitialisation).

## 4. Cadeaux

| Champ | Obligatoire | Notes |
|---|---|---|
| Nom | **oui** | |
| Catégorie | non | Texte libre. Suggestions = catégories **visibles** déjà utilisées sur cette liste. |
| Description | non | |
| Lien | non | URL |
| Priorité (« envie », saisie en 1 à 3 cœurs ; **souhaits seulement**, jamais sur une idée) | non | 1 = 3 cœurs, 2 = 2 cœurs, 3 = 1 cœur. Affichée **en cœurs seulement** (le libellé « J'en rêve »… reste pour les lecteurs d'écran). |

- **Ajout rapide** sur sa liste : un champ texte, Entrée → le souhait est créé avec son seul titre ; le reste se complète avec « Modifier ».
- **Cacher un souhait** (icône d'œil en haut à droite de la carte, sur sa liste) : il reste sur sa liste, en pointillés et grisé, œil barré, mais disparaît pour les autres et ne peut plus être réservé — **garanti par la RLS** (`item.hidden`). Celui qui l'avait déjà réservé le voit encore (avec la mention « Caché par X. »). Cacher/afficher ne déclenche pas l'alerte « modifié ».

- Un cadeau n'est modifiable que par **celui qui l'a créé**. Une **proposition** (sans auteur) est modifiable et retirable par **tout le monde sauf le propriétaire de la liste** ; elle ne peut pas être cachée.
- Une catégorie n'est pas une entité séparée : elle vit sur le cadeau, donc **elle hérite de sa visibilité**. Une catégorie inventée par Marie sur une idée pour Paul n'apparaît jamais chez Paul.

### Retrait d'un cadeau (2 cas)

Le propriétaire ne sait jamais si le cadeau est réservé : le comportement est donc identique côté propriétaire (le cadeau disparaît de sa liste).

| Cas | Pour les autres (non réservant) | Pour celui qui a réservé |
|---|---|---|
| **« On me l'a offert »** | Disparaît | Disparaît aussi, sans pastille (on considère que c'est lui qui l'a offert) |
| **« Je n'en veux plus »** | Disparaît | Pastille : « Paul ne le veut plus » → il libère ou garde sa réservation (déjà acheté…) |

Une idée (créée par un autre, ou proposition anonyme) se **supprime** directement, sans demander pourquoi : par son auteur, ou par tout le monde sauf le propriétaire pour une proposition. Sa réservation et ses commentaires partent avec elle (le réservant est prévenu sur l'écran de confirmation).

## 5. Réservations

- Un cadeau = **au plus une réservation**, par un utilisateur qui n'est pas le propriétaire.
- Les autres voient **qui** a réservé.
- On peut annuler sa propre réservation.
- Les cadeaux à plusieurs (cagnotte) se gèrent hors appli (éventuellement via les commentaires).

### Alerte de modification

- Le cadeau a une **date de dernière modification** (nom, catégorie, description, lien, priorité).
- La réservation a une **date de validation** (= date de réservation au départ).
- Si `modification > validation` → **alerte** chez le réservant (« modifié depuis ta réservation »).
- Le réservant clique « C'est bon » → la date de validation passe à maintenant, l'alerte disparaît.

## 6. Commentaires

- Fil de commentaires **par cadeau**.
- Visible et utilisable par tout le monde **sauf le propriétaire de la liste** (même si c'est lui qui a créé le cadeau).
- Pas de modification ; suppression par l'auteur.

## 7. Pastilles et notifications

Dans l'appli, de simples pastilles. En plus, **notifications push** sur les appareils où la personne les a activées (Paramètres › Notifications ; sur iPhone, seulement une fois l'appli ajoutée à l'écran d'accueil) :

| Notification | Qui la reçoit | Quand |
|---|---|---|
| Cadeau réservé **modifié** | Le réservant | Dès l'enregistrement de la modification |
| Cadeau réservé **retiré** « je n'en veux plus » (« on me l'a offert » : rien) | Le réservant | Dès le retrait |
| « Noël dans un mois » | Tous les comptes | Le 25 novembre |
| « Ton anniversaire approche » | La personne | Un mois avant son anniversaire (jour et mois saisis dans sa fiche) |

Le propriétaire d'une liste n'apprend jamais, par une notification ou une réponse du serveur, qu'un de ses souhaits est réservé. Une idée supprimée (vraie suppression) ne déclenche pas de notification.

Pastilles :

| Événement | Qui voit la pastille |
|---|---|
| Cadeau réservé **modifié** après validation | Le réservant |
| Cadeau réservé **retiré** (« je n'en veux plus ») | Le réservant |

Calculées à la volée à partir des données (pas de table de notifications). Pastille agrégée sur le menu / la liste concernée.

*Extension possible : pastille « nouveaux commentaires » (nécessite de stocker la dernière lecture par personne et par cadeau).*

## 8. Hors périmètre (pour l'instant)

Prix, images, listes par événement, cagnottes / participations multiples, e-mails de notification, notification des nouveaux commentaires.

## 9. Matrice de visibilité

Exemple : liste de **Paul**, consultée par Paul ou par Marie.

| Élément | Paul voit ? | Marie voit ? |
|---|---|---|
| Souhait de Paul (actif) | ✅ | ✅ |
| Idée de Marie pour Paul | ❌ | ✅ |
| Idée de Léa pour Paul | ❌ | ✅ |
| Réservation (et son auteur) | ❌ | ✅ |
| Commentaires | ❌ | ✅ |
| Souhait retiré « on me l'a offert » | ❌ | ❌ |
| Souhait retiré « je n'en veux plus » | ❌ | ✅ seulement si c'est elle qui l'a réservé |

---

## 10. Schéma de base de données

Tables au singulier : `person`, `item`, `reservation`, `comment`.

```mermaid
erDiagram
    AUTH_USERS ||--o| PERSON : "compte rattaché (optionnel)"
    PERSON ||--o{ ITEM : "possède la liste (person_id)"
    PERSON ||--o{ ITEM : "a créé (created_by)"
    ITEM ||--o| RESERVATION : "réservé par 0..1"
    PERSON ||--o{ RESERVATION : "réserve (reserved_by)"
    ITEM ||--o{ COMMENT : "fil"
    PERSON ||--o{ COMMENT : "écrit"

    AUTH_USERS {
        uuid id PK
        text email
    }
    PERSON {
        uuid id PK
        text display_name "obligatoire"
        text avatar "nom du fichier, optionnel"
        uuid user_id FK "NULL si pas de compte, unique"
        timestamptz created_at
        timestamptz updated_at
    }
    ITEM {
        uuid id PK
        uuid person_id FK "liste concernée"
        uuid created_by FK "auteur (person.id), NULL = proposition"
        text title "obligatoire"
        text category "optionnel"
        text description "optionnel"
        text url "optionnel"
        smallint priority "1..3, optionnel"
        item_status status "active, received, unwanted"
        timestamptz created_at
        timestamptz updated_at "toute modif"
        timestamptz content_updated_at "contenu modifié (alerte)"
        timestamptz removed_at "si status != active"
    }
    RESERVATION {
        uuid item_id PK "FK item, 1 resa max"
        uuid reserved_by FK "person.id"
        timestamptz created_at "date de réservation"
        timestamptz updated_at
        timestamptz acknowledged_at "dernière version validée"
    }
    COMMENT {
        uuid id PK
        uuid item_id FK
        uuid author_id FK "person.id"
        text body
        timestamptz created_at
        timestamptz updated_at
    }
```

### Détails

**Toutes les tables** ont `created_at` et `updated_at` (`timestamptz`, défaut `now()`). Un trigger générique `set_updated_at()` met `updated_at = now()` à chaque `UPDATE`.

**`person`**
- `avatar` : nom de fichier d'une image de `public/avatars/` (`NULL` = initiales). Contrainte de format `^[a-z0-9_-]+\.(png|jpg|webp|svg)$` ; la liste exacte des images vit dans le front, pour pouvoir en ajouter sans migration.
- `user_id` : `NULL` pour une personne sans compte ; `UNIQUE` (un compte = une personne).
- `user_id` n'est **jamais modifiable** par un `UPDATE` classique (droits de colonne : seul `display_name` est modifiable). Il n'est renseigné que par les deux fonctions de rattachement ci-dessous.
- Pas de trigger sur `auth.users` : la fiche est choisie ou créée à l'étape « Qui êtes-vous ? ».

**`item`**
- `status` : enum `item_status` = `active`, `received` (« on me l'a offert »), `unwanted` (« je n'en veux plus »).
- Retrait = passage du statut + `removed_at`, jamais de `DELETE` par le propriétaire (sinon la réservation disparaîtrait sans prévenir le réservant).
- `updated_at` : technique, comme partout. `content_updated_at` : sert à l'alerte, mis à `now()` **uniquement** si `title`, `category`, `description`, `url` ou `priority` changent (un changement de statut ne déclenche pas d'alerte).
- `CHECK (priority BETWEEN 1 AND 3)`.
- Un cadeau retiré dont la réservation est libérée (ou jamais réservé) n'est plus visible par personne → purge possible plus tard.

**`reservation`**
- `item_id` est la clé primaire → une seule réservation par cadeau.
- À la création : `acknowledged_at = created_at`.
- Alerte modif : `item.content_updated_at > reservation.acknowledged_at`.
- Alerte retrait : `item.status = 'unwanted'` (`received` ne déclenche rien).

**`comment`** : rien de particulier, la visibilité suit les règles ci-dessous.

### Fonctions

Fonctions utilitaires dans un schéma `private` (non exposé par l'API) : `my_person_id()`, `item_owner()`, `is_reserved_by_me()`, `can_reserve()`, `person_has_items()`. Elles sont `security definer` pour éviter la récursion entre policies.

```sql
-- id de la fiche person de l'utilisateur connecté, NULL si pas encore rattaché
private.my_person_id() returns uuid
  → select id from person where user_id = auth.uid();

-- Étape « Qui êtes-vous ? » (security definer, appelées via supabase.rpc)
claim_person(p_person_id uuid)
  → refuse si my_person_id() n'est pas NULL ou si la fiche a déjà un user_id ;
    sinon person.user_id = auth.uid().
create_my_person(p_display_name text) returns uuid
  → refuse si my_person_id() n'est pas NULL ;
    sinon insert into person (display_name, user_id = auth.uid()).

-- Retrait d'un cadeau qu'on a créé (security definer, ne renvoie rien)
remove_item(p_item_id uuid, p_status item_status)
  → p_status ∈ (received, unwanted) ; cadeau actif et created_by = me.
```

### Droits par colonne

Le client n'écrit jamais les colonnes techniques : elles viennent des valeurs par défaut (`created_by`, `reserved_by`, `author_id` = `my_person_id()`), des triggers ou des fonctions.

| Table | INSERT | UPDATE |
|---|---|---|
| `person` | `display_name`, `avatar` | `display_name`, `avatar` |
| `item` | `person_id`, `title`, `category`, `description`, `url`, `priority` | `title`, `category`, `description`, `url`, `priority` |
| `reservation` | `item_id` | `acknowledged_at` (forcé à `now()` par trigger) |
| `comment` | `item_id`, `body` | — |

Le rôle `anon` n'a aucun droit sur les tables.

### Règles RLS

Notation : `me = my_person_id()`, `owner = item.person_id`.

| Table | SELECT | INSERT | UPDATE | DELETE |
|---|---|---|---|---|
| `person` | tout authentifié | tout authentifié, avec `user_id` NULL (personne sans compte) | `display_name` et `avatar`, si `user_id = auth.uid()` ou `user_id IS NULL` | si `user_id IS NULL` (cadeaux, réservations et commentaires supprimés avec) |
| `item` | voir ci-dessous | `created_by = me` | (`created_by = me` ou `created_by IS NULL AND owner ≠ me`), cadeau `active` (statut via `remove_item()`) | idées seulement (`created_by ≠ person_id`), mêmes droits ; souhaits : retrait via `remove_item()` |
| `reservation` | `owner ≠ me` | `reserved_by = me`, `owner ≠ me`, cadeau `active` | `reserved_by = me` (champ `acknowledged_at`) | `reserved_by = me` |
| `comment` | `owner ≠ me` | `author_id = me`, `owner ≠ me` | — | `author_id = me` |

**SELECT `item`** :

```
  ( status = 'active' AND (owner ≠ me OR created_by = me) )
  OR
  ( status = 'unwanted' AND owner ≠ me AND existe une réservation de ce cadeau par me )
```

Notes :
- Compte non rattaché : `me` est NULL, donc toutes les comparaisons échouent → aucun cadeau, réservation ni commentaire visible (seule `person` est lisible). C'est voulu.
- Les sous-requêtes croisées (`reservation` → `item` → `reservation`) passent par des fonctions `security definer` pour éviter la récursion de policies.
- Le propriétaire ne peut ni lire, ni insérer, ni deviner l'existence d'une réservation ou d'une idée : une tentative de réservation de son propre cadeau échoue de la même façon qu'un cadeau inexistant.
- Pas de Realtime sur `reservation` / `comment` côté propriétaire (le filtrage Realtime doit respecter la RLS ; à vérifier si on l'active un jour).
