import { Group, Stack, Text, Title } from '@mantine/core';
import PriorityBadge from './PriorityBadge';
import type { Item } from '../lib/types';

/** Nom, envie et description d'un cadeau (utilisé dans les cartes). */
export default function ItemSummary({ item }: { item: Item }) {
  return (
    <Stack gap={6}>
      <Title order={2} style={{ overflowWrap: 'anywhere' }}>{item.title}</Title>
      {item.priority && (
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
