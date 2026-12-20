import { useEffect, useState } from 'react';
import { Button, Center, Stack, Text, Title } from '@mantine/core';
import { IconWifiOff } from '@tabler/icons-react';
import { useOnline } from '../lib/useOnline';
import { colors } from '../theme';

// Appli ouverte sans réseau : elle affiche la copie locale ; au retour du réseau
// on recharge pour repartir de données fraîches.
const startedOffline = !navigator.onLine;

export function ReloadWhenBackOnline() {
  const online = useOnline();
  useEffect(() => {
    if (online && startedOffline) window.location.reload();
  }, [online]);
  return null;
}

/** Hors connexion et aucune copie des listes sur ce téléphone. */
export default function OfflineScreen() {
  const [checking, setChecking] = useState(false);

  function retry() {
    setChecking(true);
    if (navigator.onLine) window.location.reload();
    else setTimeout(() => setChecking(false), 1200);
  }

  return (
    <Center h="100dvh" p={24} style={{ backgroundColor: colors.bg }}>
      <Stack align="center" gap="md" maw={360} ta="center">
        <Center w={88} h={88} style={{ borderRadius: 44, backgroundColor: colors.soft, color: colors.softText }}>
          <IconWifiOff size={44} stroke={1.6} />
        </Center>
        <Title order={1}>Pas de connexion</Title>
        <Text c="dimmed">
          Les listes n'ont pas encore été enregistrées sur ce téléphone. Connecte-toi une première fois
          avec Internet : ensuite, tu pourras les consulter même hors connexion.
        </Text>
        <Button fullWidth h={52} loading={checking} onClick={retry}>Réessayer</Button>
      </Stack>
    </Center>
  );
}
