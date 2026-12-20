import { useState } from 'react';
import { Button, Drawer, Stack, Text } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { supabase } from '../lib/supabase';
import { errorMessage } from '../lib/gift';
import type { Item, ItemStatus } from '../lib/types';

interface Props {
  item: Item | null;
  onClose: () => void;
  onRemoved: () => void;
  /** true = souhait sur sa propre liste ; false = idée pour quelqu'un d'autre. */
  ownWish: boolean;
  ownerName?: string;
}

export default function RemoveDrawer({ item, onClose, onRemoved, ownWish, ownerName }: Props) {
  const [busy, setBusy] = useState<ItemStatus | null>(null);

  async function remove(status: 'received' | 'unwanted') {
    if (!item) return;
    setBusy(status);
    const { error } = await supabase.rpc('remove_item', { p_item_id: item.id, p_status: status });
    setBusy(null);
    if (error) {
      notifications.show({ color: 'red', message: errorMessage(error) });
      return;
    }
    notifications.show({ message: 'Cadeau retiré de la liste.' });
    onRemoved();
    onClose();
  }

  return (
    <Drawer
      opened={!!item}
      onClose={onClose}
      position="bottom"
      size="auto"
      title={<Text fw={700} size="lg">Retirer « {item?.title} »</Text>}
      closeButtonProps={{ 'aria-label': 'Fermer', size: 'lg' }}
      styles={{ content: { borderTopLeftRadius: 10, borderTopRightRadius: 10 } }}
    >
      <Stack gap="sm" maw={480} mx="auto" pb="md">
        <Text c="dimmed">Pourquoi le retirer ?</Text>
        <Button h={52} fullWidth loading={busy === 'received'} onClick={() => remove('received')}>
          {ownWish ? "On me l'a offert" : `${ownerName ?? 'La personne'} l'a déjà reçu`}
        </Button>
        <Button h={52} fullWidth variant="default" loading={busy === 'unwanted'} onClick={() => remove('unwanted')}>
          {ownWish ? "Je n'en veux plus" : "Ce n'est plus une bonne idée"}
        </Button>
        <Button h={48} fullWidth variant="subtle" onClick={onClose}>
          Annuler
        </Button>
      </Stack>
    </Drawer>
  );
}
