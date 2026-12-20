import { SimpleGrid, Text, UnstyledButton } from '@mantine/core';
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
  aspectRatio: '1',
  borderRadius: 8,
  overflow: 'hidden',
  border: `3px solid ${active ? colors.primary : 'transparent'}`,
  boxShadow: active ? `0 0 0 2px ${colors.soft}` : undefined,
});

/** Grille d'images au choix ; la première case = pas d'image (initiales). */
export default function AvatarPicker({ value, onChange, name }: Props) {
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
      {AVATARS.map((file) => (
        <UnstyledButton
          key={file}
          onClick={() => onChange(file)}
          aria-pressed={value === file}
          aria-label={`Image ${file.replace('.svg', '')}`}
          style={cell(value === file)}
        >
          <img src={avatarUrl(file)} alt="" width="100%" height="100%" style={{ display: 'block' }} />
        </UnstyledButton>
      ))}
    </SimpleGrid>
  );
}
