import { useComputedColorScheme } from '@mantine/core';
import { accentStyle, accentVars, type ListColor } from '../theme';

/**
 * Style à poser sur un conteneur pour y appliquer la couleur d'une liste
 * (boutons, fonds pâles, textes mis en avant), en mode clair ou sombre.
 */
export function useAccent() {
  const scheme = useComputedColorScheme('light');
  return (color: ListColor | null | undefined) => accentStyle(color, scheme);
}

/** Valeurs brutes (variable → couleur) d'une couleur de liste, pour un usage ponctuel. */
export function useAccentVars() {
  const scheme = useComputedColorScheme('light');
  return (color: ListColor | null | undefined) => accentVars(color, scheme);
}
