import { Group, ThemeIcon, Title } from '@mantine/core';
import type { Icon as TablerIcon } from '@tabler/icons-react';

/** Titre de carte précédé d'une icône dans une pastille. */
export default function SectionTitle({ icon: Icon, children }: { icon: TablerIcon; children: string }) {
  return (
    <Group gap="sm" wrap="nowrap">
      <ThemeIcon variant="light" size={36} radius="md">
        <Icon size={20} />
      </ThemeIcon>
      <Title order={2}>{children}</Title>
    </Group>
  );
}
