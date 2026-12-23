import { useState } from 'react';
import { SimpleGrid, Stack, Text, UnstyledButton } from '@mantine/core';
import { IconMinus, IconPlus } from '@tabler/icons-react';
import { AVATARS, avatarUrl } from '../lib/avatars';
import { initials } from '../lib/gift';
import { colors } from '../theme';

interface Props {
  value: string | null;
  onChange: (file: string | null) => void;
  /** Nom affiché dans la case « initiales ». */
  name: string;
}

const cell = (active: boolean): React.CSSProperties => ({
  position: 'relative',
  aspectRatio: '1',
  borderRadius: 8,
  overflow: 'hidden',
  border: `3px solid ${active ? colors.primary : 'transparent'}`,
  boxShadow: active ? `0 0 0 2px ${colors.soft}` : undefined,
});

/** Images montrées avant « + » (avec la case initiales et la case « + » : 2 lignes). */
const PREVIEW = 6;

/**
 * Grille d'images au choix ; la première case = pas d'image (initiales).
 * Repliée : quelques images (dont celle choisie) et une case « + » pour voir les autres.
 */
export default function AvatarPicker({ value, onChange, name }: Props) {
  const [expanded, setExpanded] = useState(false);
  let shown = AVATARS;
  if (!expanded) {
    shown = AVATARS.slice(0, PREVIEW);
    if (value && !shown.includes(value)) shown = [...shown.slice(0, PREVIEW - 1), value];
  }
  const moreCell: React.CSSProperties = {
    ...cell(false),
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    border: `2px dashed ${colors.border}`,
    color: colors.muted,
  };

  return (
    <SimpleGrid cols={4} spacing={10} verticalSpacing={10}>
      <UnstyledButton
        onClick={() => onChange(null)}
        aria-pressed={value === null}
        aria-label="Pas d'image (initiales)"
        style={{
          ...cell(value === null),
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: colors.soft,
          color: colors.softText,
        }}
      >
        <Text fw={700} size="lg" inherit>{initials(name) || 'Aa'}</Text>
      </UnstyledButton>
      {shown.map((file) => (
        <UnstyledButton
          key={file}
          onClick={() => onChange(file)}
          aria-pressed={value === file}
          aria-label={`Image ${file.replace('.svg', '')}`}
          style={cell(value === file)}
        >
          {/* Image posée sur toute la case : Safari (iPhone) décalait l'image dans le bouton. */}
          <img
            src={avatarUrl(file)}
            alt=""
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
        </UnstyledButton>
      ))}
      <UnstyledButton
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        aria-label={expanded ? 'Moins d’images' : 'Plus d’images'}
        style={moreCell}
      >
        <Stack gap={2} align="center">
          {expanded ? <IconMinus size={26} /> : <IconPlus size={26} />}
          <Text size="xs" fw={600} ta="center" lh={1.1} inherit>{expanded ? 'Moins' : 'Voir plus'}</Text>
        </Stack>
      </UnstyledButton>
    </SimpleGrid>
  );
}
