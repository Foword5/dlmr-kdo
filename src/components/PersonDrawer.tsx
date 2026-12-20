import { useEffect, useState } from 'react';
import { Button, Divider, Drawer, SegmentedControl, Stack, Text, TextInput } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconMail } from '@tabler/icons-react';
import { FunctionsFetchError, FunctionsHttpError } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { errorMessage } from '../lib/gift';
import type { Person } from '../lib/types';
import { useSession } from '../auth/SessionProvider';
import AvatarPicker from './AvatarPicker';

interface Props {
  opened: boolean;
  onClose: () => void;
  /** Fiche à modifier ; absent = création (liste simple ou invitation par e-mail). */
  person?: Person | null;
  /** Appelé après une suppression (la fiche n'existe plus). */
  onDeleted?: () => void;
}

const INVITE_ERRORS: Record<string, string> = {
  email_exists: 'Cette adresse a déjà un compte.',
  already_linked: 'Cette personne a déjà un compte.',
  invalid_email: 'Adresse e-mail invalide.',
  over_email_send_rate_limit: "Trop d'e-mails envoyés. Réessaie dans une heure.",
};

/** Message lisible à partir d'une erreur de la fonction `invite`. */
async function inviteErrorMessage(error: unknown): Promise<string> {
  if (error instanceof FunctionsFetchError) return 'Pas de connexion. Vérifie ton accès à Internet.';
  if (error instanceof FunctionsHttpError) {
    const body = await error.context.json().catch(() => ({}));
    if (INVITE_ERRORS[body.code]) return INVITE_ERRORS[body.code];
  }
  return "L'invitation n'a pas pu être envoyée. Réessaie plus tard.";
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Nom + image d'une personne : sa propre fiche, ou une fiche sans compte. */
export default function PersonDrawer({ opened, onClose, person, onDeleted }: Props) {
  const { me, refreshPeople } = useSession();
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [busy, setBusy] = useState<'save' | 'delete' | 'invite' | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  // Création : « juste une liste » ou invitation ; fiche sans compte : bouton « Inviter ».
  const [inviting, setInviting] = useState(false);
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);

  const isMe = !!person && person.id === me?.id;
  const canDelete = !!person && !person.user_id;

  useEffect(() => {
    if (!opened) return;
    setName(person?.display_name ?? '');
    setAvatar(person?.avatar ?? null);
    setNameError(null);
    setConfirmDelete(false);
    setInviting(false);
    setEmail('');
    setEmailError(null);
  }, [opened, person]);

  async function invite() {
    const display_name = name.trim();
    if (!person && !display_name) return setNameError('Saisis un prénom.');
    const address = email.trim();
    if (!EMAIL_RE.test(address)) return setEmailError('Adresse e-mail invalide.');
    setBusy('invite');
    const redirect_to = window.location.origin;
    const { error } = await supabase.functions.invoke('invite', {
      body: person
        ? { email: address, person_id: person.id, redirect_to }
        : { email: address, display_name, avatar, redirect_to },
    });
    if (error) {
      setBusy(null);
      return setEmailError(await inviteErrorMessage(error));
    }
    notifications.show({ message: `Invitation envoyée à ${address}.` });
    await refreshPeople();
    setBusy(null);
    onClose();
  }

  const emailField = (
    <TextInput
      label="Son adresse e-mail"
      type="email"
      inputMode="email"
      autoComplete="off"
      placeholder="prenom@exemple.fr"
      value={email}
      error={emailError}
      onChange={(e) => { setEmail(e.currentTarget.value); setEmailError(null); }}
    />
  );

  async function save() {
    const display_name = name.trim();
    if (!display_name) return setNameError('Saisis un prénom.');
    setBusy('save');
    const { error } = person
      ? await supabase.from('person').update({ display_name, avatar }).eq('id', person.id)
      : await supabase.from('person').insert({ display_name, avatar });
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
    // La RLS refuse sans erreur (0 ligne) si la liste contient des cadeaux.
    const { data, error } = await supabase.from('person').delete().eq('id', person.id).select('id');
    setBusy(null);
    if (error) return notifications.show({ color: 'red', message: errorMessage(error) });
    if (!data?.length) {
      setConfirmDelete(false);
      return notifications.show({
        color: 'red',
        message: `Impossible : la liste de ${person.display_name} contient des cadeaux.`,
      });
    }
    notifications.show({ message: `La fiche de ${person.display_name} a été supprimée.` });
    onClose();
    onDeleted?.();
    await refreshPeople();
  }

  const title = !person
    ? "Ajouter quelqu'un"
    : isMe ? 'Mon nom et mon image' : `Modifier ${person.display_name}`;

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
          <>
            <SegmentedControl
              fullWidth
              size="md"
              value={inviting ? 'invite' : 'list'}
              onChange={(v) => setInviting(v === 'invite')}
              data={[
                { value: 'list', label: 'Juste une liste' },
                { value: 'invite', label: 'Inviter par e-mail' },
              ]}
            />
            <Text c="dimmed" size="sm">
              {inviting
                ? 'Cette personne recevra un e-mail pour choisir son mot de passe, puis pourra remplir sa liste elle-même.'
                : 'Pour un enfant ou un grand-parent qui ne se connecte pas : tout le monde pourra lui proposer des idées.'}
            </Text>
          </>
        )}
        <TextInput
          label="Prénom"
          placeholder="Ex. : Mamie"
          value={name}
          error={nameError}
          onChange={(e) => { setName(e.currentTarget.value); setNameError(null); }}
        />
        {!person && inviting && emailField}
        <Stack gap={6}>
          <Text fw={500}>Image</Text>
          <AvatarPicker value={avatar} onChange={setAvatar} name={name} />
        </Stack>
        {!person && inviting ? (
          <Button h={52} fullWidth leftSection={<IconMail size={20} />} loading={busy === 'invite'} onClick={invite}>
            Envoyer l'invitation
          </Button>
        ) : (
          <Button h={52} fullWidth loading={busy === 'save'} onClick={save}>
            {person ? 'Enregistrer' : 'Ajouter'}
          </Button>
        )}

        {canDelete && (inviting ? (
          <Stack gap="sm">
            <Divider />
            <Text size="sm">
              {person.display_name} recevra un e-mail pour choisir son mot de passe. Les idées déjà
              proposées sur sa liste lui resteront cachées.
            </Text>
            {emailField}
            <Button h={48} fullWidth leftSection={<IconMail size={20} />} loading={busy === 'invite'} onClick={invite}>
              Envoyer l'invitation
            </Button>
            <Button h={44} fullWidth variant="subtle" onClick={() => setInviting(false)}>Annuler</Button>
          </Stack>
        ) : (
          <Button h={48} fullWidth variant="light" leftSection={<IconMail size={20} />} onClick={() => setInviting(true)}>
            Inviter {person.display_name} par e-mail
          </Button>
        ))}

        {canDelete && (confirmDelete ? (
          <Stack gap="xs">
            <Text size="sm" ta="center">Supprimer la fiche de {person.display_name} ?</Text>
            <Button h={48} fullWidth color="red" loading={busy === 'delete'} onClick={remove}>
              Oui, supprimer
            </Button>
            <Button h={44} fullWidth variant="subtle" onClick={() => setConfirmDelete(false)}>Annuler</Button>
          </Stack>
        ) : (
          <Button h={44} fullWidth variant="subtle" color="red" onClick={() => setConfirmDelete(true)}>
            Supprimer la fiche de {person.display_name}
          </Button>
        ))}
      </Stack>
    </Drawer>
  );
}
