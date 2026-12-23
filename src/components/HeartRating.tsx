import { useState } from 'react';
import { Group, Stack, Text, UnstyledButton } from '@mantine/core';
import { IconHeart, IconHeartFilled } from '@tabler/icons-react';
import { heartsToPriority, PRIORITIES } from '../lib/gift';
import type { Priority } from '../lib/types';
import { colors } from '../theme';

interface Props {
  value: Priority | null;
  onChange: (p: Priority | null) => void;
}

/** Saisie du niveau d'envie en 1 à 3 cœurs, sans texte ; retoucher le même cœur efface. */
export default function HeartRating({ value, onChange }: Props) {
  const [hover, setHover] = useState<number | null>(null);
  const current = value ? PRIORITIES[value].hearts : 0;
  const shown = hover ?? current;

  return (
    <Stack gap={4}>
      <Group gap={4} role="radiogroup" aria-label="Envie" onMouseLeave={() => setHover(null)}>
        {[1, 2, 3].map((n) => {
          const on = n <= shown;
          const Icon = on ? IconHeartFilled : IconHeart;
          return (
            <UnstyledButton
              key={n}
              role="radio"
              aria-checked={current === n}
              aria-label={PRIORITIES[heartsToPriority(n)].label}
              onMouseEnter={() => setHover(n)}
              onClick={() => onChange(current === n ? null : heartsToPriority(n))}
              style={{
                width: 48,
                height: 48,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 24,
                transition: 'transform 120ms ease',
                transform: on ? 'scale(1.05)' : undefined,
              }}
            >
              <Icon size={36} stroke={1.8} style={{ color: on ? colors.heart : colors.heartEmpty }} />
            </UnstyledButton>
          );
        })}
      </Group>
      {current > 0 && (
        <Text size="xs" c="dimmed">Touche le même cœur pour effacer</Text>
      )}
    </Stack>
  );
}
