import { useMediaQuery } from '@mantine/hooks';

/** Écran d'ordinateur (même seuil que layout.css et le breakpoint « md » de Mantine). */
export function useIsDesktop(): boolean {
  return useMediaQuery('(min-width: 62em)', undefined, { getInitialValueInEffect: false }) ?? false;
}

