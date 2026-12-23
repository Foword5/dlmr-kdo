import { Group, Text } from '@mantine/core';
import { IconBulb } from '@tabler/icons-react';
import { useSession } from '../auth/SessionProvider';
import { ideaLabel } from '../lib/gift';
import type { Item } from '../lib/types';
import { useAccent } from '../lib/useAccent';

/** « Idée de X », dans la couleur de la liste de son auteur ; « Proposition » (sans auteur) reste grisée. */
export default function IdeaTag({ item, meId }: { item: Item; meId: string }) {
  const { peopleById } = useSession();
  const accent = useAccent();
  const author = item.created_by ? peopleById.get(item.created_by) : undefined;
  const label = ideaLabel(item, meId, (id) => peopleById.get(id)?.display_name);
  if (!item.created_by) {
    return (
      <Group gap={4} c="dimmed" wrap="nowrap">
        <IconBulb size={16} />
        <Text size="sm" c="dimmed">{label}</Text>
      </Group>
    );
  }
  return (
    <Group gap={4} wrap="nowrap" style={{ ...accent(author?.color), color: 'var(--kdo-accent-text)' }}>
      <IconBulb size={16} />
      <Text size="sm" fw={600} c="inherit">{label}</Text>
    </Group>
  );
}
