import { Group, Stack, Text } from '@mantine/core';
import { IconCloudOff } from '@tabler/icons-react';
import { colors } from '../theme';

/** Bandeau hors connexion : consultation seulement, les boutons d'action sont masqués. */
export default function OfflineBanner() {
  return (
    <Group
      role="status"
      gap="sm"
      wrap="nowrap"
      px={20}
      py={10}
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 100,
        backgroundColor: colors.warnBg,
        color: colors.warnText,
        borderBottom: `1px solid ${colors.warnBorder}`,
      }}
    >
      <IconCloudOff size={22} style={{ flexShrink: 0 }} />
      <Stack gap={0}>
        <Text fw={700} size="sm" inherit>Hors connexion</Text>
        <Text size="xs" inherit>Consultation seulement, listes de ta dernière visite.</Text>
      </Stack>
    </Group>
  );
}
