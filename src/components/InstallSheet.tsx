import type { ReactNode } from 'react';
import { useState } from 'react';
import { Box, Button, Group, SegmentedControl, Stack, Text, ThemeIcon } from '@mantine/core';
import {
  IconBrandAndroid, IconBrandApple, IconDotsVertical, IconDownload, IconSquareArrowUp, IconSquarePlus,
} from '@tabler/icons-react';
import Sheet from './Sheet';
import { guessPlatform, useInstallPrompt } from '../lib/install';
import { colors } from '../theme';

type Platform = 'ios' | 'android';

/** Petite étiquette qui imite un bouton ou un menu du téléphone. */
function Key({ icon, children }: { icon?: ReactNode; children?: ReactNode }) {
  return (
    <Text
      span
      fw={700}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 4, padding: '1px 8px', borderRadius: 6,
        backgroundColor: colors.soft, color: colors.softText, whiteSpace: 'nowrap', verticalAlign: 'middle',
      }}
    >
      {icon}{children}
    </Text>
  );
}

function Step({ n, children }: { n: number; children: ReactNode }) {
  return (
    <Group wrap="nowrap" align="flex-start" gap="sm">
      <ThemeIcon radius="xl" size={30} style={{ flexShrink: 0 }}>
        <Text fw={800} size="sm" inherit>{n}</Text>
      </ThemeIcon>
      <Text style={{ lineHeight: 1.9, paddingTop: 1 }}>{children}</Text>
    </Group>
  );
}

const STEPS: Record<Platform, ReactNode[]> = {
  ios: [
    <>Ouvre <b>mere-noel.delamare.eu</b> dans <b>Safari</b>.</>,
    <>Appuie sur le bouton <Key icon={<IconSquareArrowUp size={16} />}>Partager</Key>, en bas de l'écran (en haut sur iPad).</>,
    <>Fais défiler et choisis <Key icon={<IconSquarePlus size={16} />}>Sur l'écran d'accueil</Key>.</>,
    <>Appuie sur <Key>Ajouter</Key>, en haut à droite.</>,
  ],
  android: [
    <>Ouvre <b>mere-noel.delamare.eu</b> dans <b>Chrome</b>.</>,
    <>Appuie sur le menu <Key icon={<IconDotsVertical size={16} />} /> (trois points), en haut à droite.</>,
    <>Choisis <Key>Ajouter à l'écran d'accueil</Key> (ou <Key>Installer l'application</Key>).</>,
    <>Confirme avec <Key>Installer</Key>.</>,
  ],
};

/** Tutoriel « ajouter l'appli à l'écran d'accueil », iPhone et Android. */
export default function InstallSheet({ opened, onClose }: { opened: boolean; onClose: () => void }) {
  const [platform, setPlatform] = useState<Platform>(guessPlatform);
  const install = useInstallPrompt();

  return (
    <Sheet opened={opened} onClose={onClose} title="Installer l'appli">
      <Stack gap="md" pb="md">
        <Text c="dimmed" size="sm">
          L'appli aura son icône sur ton téléphone et s'ouvrira en plein écran, comme les autres.
        </Text>

        {install && (
          <Button h={52} leftSection={<IconDownload size={20} />} onClick={() => void install()}>
            Installer maintenant
          </Button>
        )}

        <SegmentedControl
          fullWidth
          size="md"
          value={platform}
          onChange={(v) => setPlatform(v as Platform)}
          data={[
            { value: 'ios', label: <Group gap={6} justify="center" wrap="nowrap"><IconBrandApple size={18} />iPhone</Group> },
            { value: 'android', label: <Group gap={6} justify="center" wrap="nowrap"><IconBrandAndroid size={18} />Android</Group> },
          ]}
        />

        <Stack gap="md">
          {STEPS[platform].map((s, i) => <Step key={i} n={i + 1}>{s}</Step>)}
        </Stack>

        <Box p="sm" style={{ borderRadius: 8, backgroundColor: colors.soft }}>
          <Text size="sm" style={{ color: colors.softText }}>
            Ensuite, ouvre l'appli depuis l'icône 🎁 « Mère Noël » sur ton écran d'accueil.
          </Text>
        </Box>
      </Stack>
    </Sheet>
  );
}
