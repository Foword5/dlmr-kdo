# Design — App Cadeaux Delamare

Référence visuelle et ergonomique de l'interface. Complète [BESOINS.md](BESOINS.md) (fonctionnel) et [CLAUDE.md](../CLAUDE.md) (technique).

**Maquette cliquable** : [Maquette app Cadeaux Delamare](https://claude.ai/artifact/LEGLSGVxyHENWWC4GXRnku). Ambiance retenue : **n° 9 « Prune »** (police Inter, coins carrés).

## 1. Technos

### La maquette

La maquette **n'utilise pas Mantine** : elle est en HTML/CSS simple (styles en ligne + un peu de JS pour la navigation), dans un canevas de design Claude (artefact claude.ai). Elle sert à valider le rendu et les parcours. Ce n'est pas du code à reprendre.

### L'application

| Rôle | Choix |
|---|---|
| Composants UI | **[Mantine](https://mantine.dev) v7** : `@mantine/core`, `@mantine/hooks`, `@mantine/form`, `@mantine/notifications` |
| Police | **Inter**, auto-hébergée via `@fontsource-variable/inter` (pas d'appel à Google Fonts : évite d'envoyer l'IP des visiteurs à Google, RGPD) |
| Icônes | **Tabler Icons** (`@tabler/icons-react`), recommandées par Mantine, trait fin cohérent avec la maquette |
| Le reste | Vite + React + TypeScript, Supabase (voir [CLAUDE.md](../CLAUDE.md)) |

On garde les styles dans le thème Mantine (`createTheme`) plutôt qu'en CSS éparpillé.

## 2. Couleurs — palette « Prune »

| Jeton | Valeur | Usage |
|---|---|---|
| `bg` | `#F7F5F9` | Fond de page |
| `surface` | `#FFFFFF` | Cartes, barre du bas, panneaux |
| `text` | `#231B2A` | Texte principal |
| `muted` | `#625A6B` | Texte secondaire, sous-titres, onglet inactif |
| `border` | `#E2DCE8` | Bordures de cartes et de champs |
| `primary` | `#6A3F86` | Bouton principal, onglet actif, focus |
| `onPrimary` | `#FFFFFF` | Texte sur `primary` |
| `soft` | `#EEE6F4` | Fond « réservé par toi », encarts d'info, avatars |
| `softText` | `#57326F` | Texte sur `soft`, liens d'action secondaires |
| `badge` | `#C2410C` | Pastilles d'alerte, champ obligatoire, erreurs |
| `warnBg` / `warnText` / `warnBorder` | `#FDF0DC` / `#7A4208` / `#EBC386` | Alertes « modifié depuis ta réservation », « Paul n'en veut plus » |
| `overlay` | `rgba(35,27,42,.5)` | Voile derrière les panneaux du bas |

Niveau d'envie en **cœurs seulement**, sans texte (`heart` `#D6336C`, vides `heartEmpty` `#D9CFE0`) : ♥♥♥ / ♥♥♡ / ♥♡♡.

**Mode sombre** : Paramètres › Apparence (Clair / Sombre / Auto, Auto = réglage du téléphone ; mémorisé sur l'appareil). Valeurs sombres dans `src/theme.ts` (`dark`). Les composants n'utilisent jamais de couleur en dur : uniquement l'objet `colors`, qui renvoie des variables CSS.

**Couleur de liste** : `LIST_COLORS` dans `src/theme.ts` (prune, mauve, rose, rouge, orange, vert, émeraude, turquoise, bleu, indigo). `useAccent()(couleur)` renvoie un style à poser sur un conteneur : il redéfinit les variables (`--kdo-accent`, `--kdo-soft`…, et celles de Mantine) pour tout ce qu'il contient. Pour les icônes, passer la couleur par `style={{ color }}` (pas l'attribut `color`).

Tous les couples texte/fond visent un contraste ≥ 4,5:1 (WCAG AA).

### Thème Mantine

```ts
import { createTheme } from '@mantine/core';

export const theme = createTheme({
  primaryColor: 'prune',
  primaryShade: 6, // #6A3F86
  colors: {
    prune: ['#F6F1FA', '#EEE6F4', '#DCCBE8', '#C6AAD9', '#AE88C7',
            '#8F62AC', '#6A3F86', '#57326F', '#46285A', '#341D43'],
  },
  black: '#231B2A',
  fontFamily: "'Inter Variable', system-ui, sans-serif",
  headings: { fontFamily: "'Inter Variable', system-ui, sans-serif", fontWeight: '700' },
  fontSizes: { xs: '13px', sm: '15px', md: '17px', lg: '19px', xl: '26px' },
  defaultRadius: 6,
  radius: { xs: '4px', sm: '6px', md: '6px', lg: '10px', xl: '10px' },
});
```

`bg`, `muted`, `border`, `badge` et les couleurs d'alerte passent par des variables CSS (`cssVariablesResolver`) ou des `colors` supplémentaires.

## 3. Typographie

- **Inter**, graisses 400 / 500 / 600 / 700.
- Corps **17 px** (jamais moins de 16 px dans un champ, sinon iOS zoome).
- Échelle : petit 15 px · corps 17 px · titre de carte 19 px · titre de page 26 px. Seule la barre du bas descend à 12,5 px.
- Interligne 1,4 ; titres 1,15.

## 4. Formes et espacements

- Coins **carrés adoucis** : cartes et boutons 6 px, puces 4 px, panneau du bas 10 px en haut.
- Marges de page 20 px, espacement entre blocs 16 px, intérieur des cartes 16 px.
- Pas d'ombres sauf sur le message de confirmation (toast). Les cartes sont délimitées par une bordure `border`.

## 5. Structure

- **Mobile first**, largeur de référence 390 px. Sur grand écran, contenu centré (max ~480 px).
- **Barre du bas, 3 onglets** (hauteur 60 px) : « Ma liste » / « Les autres » / « Paramètres ». Icône discrète 18 px (trait fin) + libellé. Onglet actif : couleur `primary`, libellé en gras, pastille `soft` arrondie derrière l'icône. Pastille d'alerte agrégée sur « Les autres ».
- **Écrans** : Ma liste · Les autres · Liste d'une personne (tri « Par catégorie » / « Par envie » en `SegmentedControl`, mémorisé sur l'appareil ; par envie, la carte montre la catégorie à la place des cœurs ; les cadeaux **déjà réservés** (par n'importe qui) sont regroupés en bas et masqués derrière un bouton « Voir les N cadeaux déjà réservés », avec pastille si l'un d'eux a une alerte) · Fiche cadeau (détail + réservation + commentaires) · Paramètres (profil, Apparence, Inviter quelqu'un, puis en bas « Changer mon mot de passe » → page à part `/parametres/mot-de-passe`, et déconnexion ; chaque carte a un titre avec une icône en pastille). Nom, image et couleur (soi-même ou une personne sans compte) se modifient dans un panneau du bas : grille d'images repliée sur 2 lignes avec une case « + Voir plus » (l'image choisie reste toujours visible) ; une personne sans compte et sans cadeau peut y être retirée. Le retour se fait par un lien « ‹ Les autres » en haut.
- **Ajouter / retirer** dans un panneau qui monte du bas (Mantine `Drawer position="bottom"`).
- À dessiner : connexion, mot de passe, « Qui êtes-vous ? ».

## 6. Composants Mantine visés

| Besoin | Composant |
|---|---|
| Barre du bas | `AppShell.Footer` + `UnstyledButton` |
| Ajout / retrait d'un cadeau | `Drawer` (bas) + `@mantine/form` |
| Catégorie avec suggestions | `Autocomplete` (ou `TextInput` + puces cliquables comme la maquette) |
| Priorité | Notation à 3 cœurs (`HeartRating`, zones de 48 px), libellé affiché dessous ; retoucher le cœur choisi efface |
| Pastilles | `Badge` / `Indicator` |
| Alertes de réservation | `Alert` couleur orange personnalisée |
| Confirmation d'action | `notifications.show()` |
| Avatars de la famille | `Avatar` (initiale) |

### Version ordinateur (écran ≥ 62em ≈ 992 px)

- **Navigation en haut** (logo « Liste de cadeaux » à gauche, onglets à droite) au lieu de la barre du bas.
- **Deux colonnes** (`PageColumns`, `src/layout.css`) : à gauche, fixe au défilement, le titre et les actions (ajout rapide, « Proposer une idée », tri, « Créer une liste ») ; à droite, les cartes **en grille de 2 colonnes**. Fiche cadeau : détails et réservation à gauche, commentaires à droite. Paramètres : cartes sur 2 colonnes.
- **Fenêtres** (`Sheet`) : panneau qui monte du bas sur téléphone, **fenêtre centrée** (500 px) sur ordinateur.
- Sur téléphone, rien ne change : une seule colonne, dans le même ordre.

## 7. Règles d'ergonomie

Le public n'est pas forcément à l'aise avec l'informatique :

- **Zones de tap ≥ 48 px** (44 px minimum pour les petits boutons secondaires).
- **Une action principale par écran**, en bouton plein `primary` pleine largeur.
- **Toujours un texte**, jamais une icône seule.
- **Pas de gestes cachés** (swipe, appui long, menu « ⋮ ») : toutes les actions sont visibles.
- **Phrases simples, tutoiement** : « Tu l'as réservé », « Réservé par Léa », « C'est bon ».
- **Rassurer sur la surprise** : rappeler que la personne ne voit pas réservations, idées et commentaires.
- **Confirmer par un message** après chaque action (« Réservé ! Paul n'en saura rien. »).
- **Erreurs en clair** sous le champ concerné (« Donne au moins un nom au cadeau. »).
