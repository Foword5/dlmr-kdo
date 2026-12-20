import { Group, Stack, Text, Title } from '@mantine/core';
import PriorityBadge from './PriorityBadge';
import type { Item } from '../lib/types';

/**
 * Nom, envie et description d'un cadeau (utilisé dans les cartes).
 * showCategory : liste triée par envie → on montre la catégorie à la place des cœurs.
 */
export default function ItemSummary({ item, showCategory = false }: { item: Item; showCategory?: boolean }) {
  return (
    <Stack gap={6}>
      {showCategory && item.category && (
        <Text c="dimmed" size="xs" fw={700} tt="uppercase">{item.category}</Text>
      )}
      <Title order={2} style={{ overflowWrap: 'anywhere' }}>{item.title}</Title>
      {!showCategory && item.priority && (
        <Group gap={6}>
          <PriorityBadge priority={item.priority} />
        </Group>
      )}
      {item.description && (
        <Text c="dimmed" size="sm" lineClamp={2} style={{ whiteSpace: 'pre-line' }}>
          {item.description}
        </Text>
      )}
    </Stack>
  );
}
