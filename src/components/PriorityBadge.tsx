import { Group } from '@mantine/core';
import { IconHeart, IconHeartFilled } from '@tabler/icons-react';
import { PRIORITIES } from '../lib/gift';
import type { Priority } from '../lib/types';
import { colors } from '../theme';

/** Niveau d'envie en lecture : 3 petits cœurs (le libellé reste pour les lecteurs d'écran). */
export default function PriorityBadge({ priority, size = 16 }: { priority: Priority | null; size?: number }) {
  if (!priority) return null;
  const { label, hearts } = PRIORITIES[priority];
  return (
    <Group gap={1} wrap="nowrap" role="img" aria-label={`Envie : ${label}`} title={label}>
      {[1, 2, 3].map((n) =>
        n <= hearts
          ? <IconHeartFilled key={n} size={size} style={{ color: colors.heart }} />
          : <IconHeart key={n} size={size} stroke={2} style={{ color: colors.heartEmpty }} />,
      )}
    </Group>
  );
}
