import { colors } from '../theme';
import { Group, Stack, Text, Title } from '@mantine/core';
import { IconLink } from '@tabler/icons-react';
import PriorityBadge from './PriorityBadge';
import { updatedLabel } from '../lib/gift';
import type { Item } from '../lib/types';

/** « laredoute.fr » à partir de l'adresse complète du lien. */
function siteName(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

/**
 * Nom, envie et description d'un cadeau (utilisé dans les cartes).
 * showCategory : liste triée par envie → on montre la catégorie à la place des cœurs.
 */
export default function ItemSummary({ item, showCategory = false, showLink = true }: {
  item: Item;
  showCategory?: boolean;
  /** false quand la carte affiche déjà un vrai lien cliquable (Ma liste). */
  showLink?: boolean;
}) {
  return (
    <Stack gap={6}>
      {showCategory && item.category && (
        <Text size="xs" fw={800} tt="uppercase" style={{ color: colors.primary, letterSpacing: 0.4 }}>{item.category}</Text>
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
      {showLink && item.url && (
        <Group gap={4} c="dimmed" wrap="nowrap">
          <IconLink size={16} style={{ flexShrink: 0 }} />
          <Text size="sm" truncate>Lien : {siteName(item.url)}</Text>
        </Group>
      )}
      <Text c="dimmed" size="xs">Mis à jour {updatedLabel(item)}</Text>
    </Stack>
  );
}
