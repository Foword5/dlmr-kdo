// Images proposées pour les personnes (fichiers dans public/avatars/).
// Pour en ajouter une : déposer le fichier puis l'ajouter ici (pas de migration).
const range = (prefix: string, n: number) => Array.from({ length: n }, (_, i) => `${prefix}-${i + 1}.svg`);

export const AVATARS: string[] = [
  ...range('sourire', 8),
  ...range('emoji', 6),
  ...range('robot', 4),
];

export const avatarUrl = (file: string) => `/avatars/${file}`;
