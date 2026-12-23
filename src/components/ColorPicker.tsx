import { SimpleGrid, UnstyledButton } from '@mantine/core';
import { IconCheck } from '@tabler/icons-react';
import { useAccent } from '../lib/useAccent';
import { LIST_COLORS, type ListColor } from '../theme';

interface Props {
  value: ListColor | null;
  onChange: (c: ListColor | null) => void;
}

/** Pastilles de couleur pour la liste ; prune = couleur de l'appli (null en base). */
export default function ColorPicker({ value, onChange }: Props) {
  const accent = useAccent();
  const current = value ?? 'prune';
  return (
    <SimpleGrid cols={5} spacing={10} role="radiogroup" aria-label="Couleur de la liste">
      {(Object.keys(LIST_COLORS) as ListColor[]).map((c) => {
        const selected = c === current;
        return (
          <UnstyledButton
            key={c}
            role="radio"
            aria-checked={selected}
            aria-label={LIST_COLORS[c].label}
            title={LIST_COLORS[c].label}
            onClick={() => onChange(c === 'prune' ? null : c)}
            style={{
              ...accent(c),
              height: 48,
              borderRadius: 24,
              backgroundColor: 'var(--kdo-accent)',
              color: 'var(--kdo-on-accent)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              outline: selected ? '3px solid var(--kdo-accent)' : undefined,
              outlineOffset: 3,
            }}
          >
            {selected && <IconCheck size={24} stroke={3} />}
          </UnstyledButton>
        );
      })}
    </SimpleGrid>
  );
}
