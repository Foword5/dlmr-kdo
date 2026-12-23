// Images proposées pour les personnes (fichiers dans public/avatars/, Fluent Emoji Flat).
// Pour en ajouter une : déposer le fichier puis l'ajouter ici (pas de migration).
// Les animaux les plus courants d'abord : ce sont eux qu'on voit avant « Voir plus ».
const ANIMALS = [
  'chat', 'chien', 'renard', 'lapin', 'ours', 'panda', 'koala', 'ours-polaire',
  'lion', 'tigre', 'singe', 'cochon', 'grenouille', 'hibou', 'pingouin', 'licorne',
  'hamster', 'souris', 'herisson', 'loup', 'raton-laveur', 'loutre', 'castor', 'paresseux',
  'vache', 'cheval', 'mouton', 'cerf', 'lama', 'elephant', 'girafe', 'zebre', 'kangourou',
  'poussin', 'canard', 'perroquet', 'flamant', 'paon', 'chauve-souris', 'dragon',
  'tortue', 'dauphin', 'baleine', 'poisson', 'pieuvre', 'crabe', 'escargot',
  'papillon', 'abeille', 'coccinelle',
];

export const AVATARS: string[] = ANIMALS.map((a) => `animal-${a}.svg`);

export const avatarUrl = (file: string) => `/avatars/${file}`;
