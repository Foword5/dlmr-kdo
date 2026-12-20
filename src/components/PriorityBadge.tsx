import { Badge } from '@mantine/core';
import { PRIORITIES } from '../lib/gift';
import type { Priority } from '../lib/types';

export default function PriorityBadge({ priority }: { priority: Priority | null }) {
  if (!priority) return null;
  const p = PRIORITIES[priority];
  return (
    <Badge color={p.color} radius="xs" size="md" tt="none" fw={600}>
      {p.label}
    </Badge>
  );
}
