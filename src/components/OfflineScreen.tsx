import { useEffect, useState } from 'react';
import { Button, Center, Stack, Text, Title } from '@mantine/core';
import { IconWifiOff } from '@tabler/icons-react';
import { useOnline } from '../lib/useOnline';
import { colors } from '../theme';

/**
 * Écran « Pas de connexion », par-dessus l'appli tant qu'on est hors ligne.
 * L'appli reste montée dessous : rien n'est perdu (saisie en cours…) au retour du réseau.
 */
// Appli ouverte sans réseau : rien n'a pu être chargé, il faudra recharger au retour.
const startedOffline = !navigator.onLine;

export default function OfflineScreen() {
  const online = useOnline();
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (online && startedOffline) window.location.reload();
  }, [online]);

  if (online) return null;

  function retry() {
    setChecking(true);
    // navigator.onLine se met à jour tout seul ; on laisse juste le temps de le voir.
    setTimeout(() => setChecking(false), 1200);
  }

  return (
    <Center
      role="alertdialog"
      aria-labelledby="offline-title"
      style={{ position: 'fixed', inset: 0, zIndex: 1000, backgroundColor: colors.bg, padding: 24 }}
    >
      <Stack align="center" gap="md" maw={360} ta="center">
        <Center w={88} h={88} style={{ borderRadius: 44, backgroundColor: colors.soft, color: colors.softText }}>
          <IconWifiOff size={44} stroke={1.6} />
        </Center>
        <Title order={1} id="offline-title">Pas de connexion</Title>
        <Text c="dimmed">
          L'appli a besoin d'Internet pour afficher les listes. Vérifie le Wi-Fi ou les données mobiles :
          elle reviendra toute seule dès que la connexion sera rétablie.
        </Text>
        <Button fullWidth h={52} loading={checking} onClick={retry}>Réessayer</Button>
      </Stack>
    </Center>
  );
}
