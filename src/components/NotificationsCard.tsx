import { useEffect, useState } from 'react';
import { Button, Card, Stack, Text } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconBell } from '@tabler/icons-react';
import SectionTitle from './SectionTitle';
import { disablePush, enablePush, pushState, type PushState } from '../lib/push';
import { errorMessage } from '../lib/gift';

/** Activer / couper les notifications sur cet appareil (Paramètres). */
export default function NotificationsCard() {
  const [state, setState] = useState<PushState | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void pushState().then(setState);
  }, []);

  async function toggle() {
    setBusy(true);
    try {
      if (state === 'on') {
        await disablePush();
        setState('off');
        notifications.show({ message: 'Notifications coupées sur cet appareil.' });
      } else {
        const next = await enablePush();
        setState(next);
        if (next === 'on') notifications.show({ message: 'Notifications activées 🔔' });
      }
    } catch (error) {
      notifications.show({ color: 'red', message: errorMessage(error) });
    } finally {
      setBusy(false);
    }
  }

  if (state === null) return null;

  return (
    <Card>
      <Stack gap="sm">
        <SectionTitle icon={IconBell}>Notifications</SectionTitle>
        <Text c="dimmed" size="sm">
          Quand un cadeau que tu as réservé est modifié ou retiré, et un mois avant Noël et ton
          anniversaire pour penser à mettre ta liste à jour.
        </Text>
        {state === 'install' && (
          <Text size="sm">
            Sur iPhone, ajoute d'abord l'appli à l'écran d'accueil (bouton Partager › « Sur l'écran
            d'accueil »), puis ouvre-la depuis l'icône.
          </Text>
        )}
        {state === 'unsupported' && (
          <Text size="sm">Ce navigateur ne permet pas les notifications.</Text>
        )}
        {state === 'denied' && (
          <Text size="sm">
            Les notifications sont bloquées pour cette appli. Autorise-les dans les réglages du
            téléphone ou du navigateur, puis reviens ici.
          </Text>
        )}
        {(state === 'on' || state === 'off') && (
          <Button h={48} variant={state === 'on' ? 'default' : 'light'} loading={busy} onClick={toggle}>
            {state === 'on' ? 'Couper les notifications' : 'Activer les notifications'}
          </Button>
        )}
      </Stack>
    </Card>
  );
}
