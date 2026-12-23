import { useEffect, useState } from 'react';
import { Button, Drawer, Stack, Text, TextInput } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { supabase } from '../lib/supabase';
import { errorMessage } from '../lib/gift';
import type { Person } from '../lib/types';
import { useSession } from '../auth/SessionProvider';
import AvatarPicker from './AvatarPicker';
import ColorPicker from './ColorPicker';
import type { ListColor } from '../theme';

interface Props {
  opened: boolean;
  onClose: () => void;
  /** Fiche à modifier ; absent = création d'une liste sans compte. */
  person?: Person | null;
  /** Appelé après une suppression (la fiche n'existe plus). */
  onDeleted?: () => void;
}

/** Nom, image et couleur de liste d'une personne : sa propre fiche, ou une fiche sans compte. */
export default function PersonDrawer({ opened, onClose, person, onDeleted }: Props) {
  const { me, refreshPeople } = useSession();
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState<string | null>(null);
  const [color, setColor] = useState<ListColor | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [busy, setBusy] = useState<'save' | 'delete' | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const isMe = !!person && person.id === me?.id;
  const canDelete = !!person && !person.user_id;

  useEffect(() => {
    if (!opened) return;
    setName(person?.display_name ?? '');
    setAvatar(person?.avatar ?? null);
    setColor(person?.color ?? null);
    setNameError(null);
    setConfirmDelete(false);
  }, [opened, person]);

  async function save() {
    const display_name = name.trim();
    if (!display_name) return setNameError('Saisis un prénom.');
    setBusy('save');
    const { error } = person
      ? await supabase.from('person').update({ display_name, avatar, color }).eq('id', person.id)
      : await supabase.from('person').insert({ display_name, avatar, color });
    setBusy(null);
    if (error) return setNameError(errorMessage(error));
    notifications.show({
      message: person ? 'Modifications enregistrées.' : `${display_name} a été ajouté(e).`,
    });
    await refreshPeople();
    onClose();
  }

  async function remove() {
    if (!person) return;
    setBusy('delete');
    // Fiche sans compte : supprimée avec tous ses cadeaux (réservations et
    // commentaires compris). La RLS refuse (0 ligne) une fiche rattachée à un compte.
    const { data, error } = await supabase.from('person').delete().eq('id', person.id).select('id');
    setBusy(null);
    if (error) return notifications.show({ color: 'red', message: errorMessage(error) });
    if (!data?.length) {
      setConfirmDelete(false);
      return notifications.show({
        color: 'red',
        message: `Impossible : ${person.display_name} a un compte.`,
      });
    }
    notifications.show({ message: `La liste de ${person.display_name} a été supprimée.` });
    onClose();
    onDeleted?.();
    await refreshPeople();
  }

  const title = !person
    ? 'Créer une liste'
    : isMe ? 'Mon nom, mon image, ma couleur' : `Modifier ${person.display_name}`;

  return (
    <Drawer
      opened={opened}
      onClose={onClose}
      position="bottom"
      size="auto"
      title={<Text fw={700} size="lg">{title}</Text>}
      closeButtonProps={{ 'aria-label': 'Fermer', size: 'lg' }}
      styles={{ content: { borderTopLeftRadius: 10, borderTopRightRadius: 10 } }}
    >
      <Stack gap="md" maw={480} mx="auto" pb="md">
        {!person && (
          <Text c="dimmed" size="sm">Pour quelqu'un qui ne se connecte pas.</Text>
        )}
        <TextInput
          label="Prénom"
          placeholder="Ex. : Mamie"
          value={name}
          error={nameError}
          onChange={(e) => { setName(e.currentTarget.value); setNameError(null); }}
        />
        <Stack gap={6}>
          <Text fw={500}>Image</Text>
          <AvatarPicker value={avatar} onChange={setAvatar} name={name} />
        </Stack>
        <Stack gap={6}>
          <Text fw={500}>Couleur de la liste</Text>
          <ColorPicker value={color} onChange={setColor} />
        </Stack>
        <Button h={52} fullWidth loading={busy === 'save'} onClick={save}>
          {person ? 'Enregistrer' : 'Ajouter'}
        </Button>

        {canDelete && (confirmDelete ? (
          <Stack gap="xs">
            <Text size="sm" ta="center">
              Supprimer la liste de {person.display_name} ? Tous ses cadeaux, réservations et
              commentaires seront supprimés.
            </Text>
            <Button h={48} fullWidth color="red" loading={busy === 'delete'} onClick={remove}>
              Oui, supprimer
            </Button>
            <Button h={44} fullWidth variant="subtle" onClick={() => setConfirmDelete(false)}>Annuler</Button>
          </Stack>
        ) : (
          <Button h={44} fullWidth variant="subtle" color="red" onClick={() => setConfirmDelete(true)}>
            Supprimer la liste de {person.display_name}
          </Button>
        ))}
      </Stack>
    </Drawer>
  );
}
