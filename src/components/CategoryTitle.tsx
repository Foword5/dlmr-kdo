import type { ReactNode } from 'react';
import { Box, Group, Text } from '@mantine/core';
import { colors } from '../theme';

/** Titre d'un groupe de cadeaux (catégorie…), dans la couleur de la liste, suivi d'un filet. */
export default function CategoryTitle({ children }: { children: ReactNode }) {
  return (
    <Group gap="sm" wrap="nowrap">
      <Text fw={800} size="sm" tt="uppercase" style={{ color: colors.primary, letterSpacing: 0.4 }}>
        {children}
      </Text>
      <Box style={{ flex: 1, height: 2, borderRadius: 1, backgroundColor: colors.soft }} />
    </Group>
  );
}
