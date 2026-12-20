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

/** Saisie du niveau d'envie en 1 à 3 cœurs ; retoucher le même cœur efface. */
export default function HeartRating({ value, onChange }: Props) {
  const [hover, setHover] = useState<number | null>(null);
  const current = value ? PRIORITIES[value].hearts : 0;
  const shown = hover ?? current;
  const label = shown ? PRIORITIES[heartsToPriority(shown)].label : 'Pas précisé';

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
              <Icon size={36} color={on ? colors.heart : colors.heartEmpty} stroke={1.8} />
            </UnstyledButton>
          );
        })}
      </Group>
      <Text size="sm" fw={600} c={shown ? colors.text : colors.muted}>
        {label}
        {current > 0 && hover === null && (
          <Text span c="dimmed" fw={400}> · touche le même cœur pour effacer</Text>
        )}
      </Text>
    </Stack>
  );
}
