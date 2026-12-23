import { useEffect, useState } from 'react';
import { Button, Group, Select, Stack, Text, TextInput } from '@mantine/core';
import Sheet from './Sheet';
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

const DAYS = Array.from({ length: 31 }, (_, i) => String(i + 1));
const MONTHS = [
  'janvier', 'février', 'mars', 'avril', 'mai', 'juin',
  'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre',
].map((label, i) => ({ value: String(i + 1), label }));

/**
 * Date stockée en base (année 2000, bissextile) ; null = pas d'anniversaire ;
 * undefined = saisie incomplète ou impossible (ex. 31 avril).
 */
function birthdayValue(day: string | null, month: string | null): string | null | undefined {
  if (!day && !month) return null;
  if (!day || !month) return undefined;
  const d = Number(day);
  const m = Number(month);
  if (d > new Date(Date.UTC(2000, m, 0)).getUTCDate()) return undefined;
  return `2000-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

/** Nom, image et couleur de liste d'une personne : sa propre fiche, ou une fiche sans compte. */
export default function PersonDrawer({ opened, onClose, person, onDeleted }: Props) {
  const { me, refreshPeople } = useSession();
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState<string | null>(null);
  const [color, setColor] = useState<ListColor | null>(null);
  const [bDay, setBDay] = useState<string | null>(null);
  const [bMonth, setBMonth] = useState<string | null>(null);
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
    setBDay(person?.birthday ? String(Number(person.birthday.slice(8, 10))) : null);
    setBMonth(person?.birthday ? String(Number(person.birthday.slice(5, 7))) : null);
    setNameError(null);
    setConfirmDelete(false);
  }, [opened, person]);

  async function save() {
    const display_name = name.trim();
    if (!display_name) return setNameError('Saisis un prénom.');
    const birthday = birthdayValue(bDay, bMonth);
    if (birthday === undefined) return setNameError('Anniversaire : choisis le jour et le mois.');
    setBusy('save');
    const fields = { display_name, avatar, color, birthday };
    const { error } = person
      ? await supabase.from('person').update(fields).eq('id', person.id)
      : await supabase.from('person').insert(fields);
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
    <Sheet opened={opened} onClose={onClose} title={title}>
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
        <Stack gap={6}>
          <Text fw={500}>Anniversaire</Text>
          <Group grow gap="sm">
            <Select
              aria-label="Jour"
              placeholder="Jour"
              data={DAYS}
              value={bDay}
              onChange={setBDay}
              clearable
              allowDeselect
            />
            <Select
              aria-label="Mois"
              placeholder="Mois"
              data={MONTHS}
              value={bMonth}
              onChange={setBMonth}
              clearable
              allowDeselect
            />
          </Group>
          {isMe && (
            <Text c="dimmed" size="xs">Un mois avant, tu recevras un rappel pour mettre ta liste à jour.</Text>
          )}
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
    </Sheet>
  );
}
