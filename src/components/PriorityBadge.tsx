import { Group, Text } from '@mantine/core';
import { IconHeart, IconHeartFilled } from '@tabler/icons-react';
import { PRIORITIES } from '../lib/gift';
import type { Priority } from '../lib/types';
import { colors } from '../theme';

/** Niveau d'envie en lecture : 3 petits cœurs + libellé. */
export default function PriorityBadge({ priority }: { priority: Priority | null }) {
  if (!priority) return null;
  const { label, hearts } = PRIORITIES[priority];
  return (
    <Group gap={6} wrap="nowrap" aria-label={`Envie : ${label}`}>
      <Group gap={1} wrap="nowrap" aria-hidden>
        {[1, 2, 3].map((n) =>
          n <= hearts
            ? <IconHeartFilled key={n} size={16} color={colors.heart} />
            : <IconHeart key={n} size={16} color={colors.heartEmpty} stroke={2} />,
        )}
      </Group>
      <Text size="sm" fw={600} c={colors.muted}>{label}</Text>
    </Group>
  );
}
