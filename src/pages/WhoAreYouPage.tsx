import { useState } from 'react';
import { Anchor, Button, Group, Stack, Text, TextInput, UnstyledButton } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { supabase } from '../lib/supabase';
import { errorMessage } from '../lib/gift';
import { useSession } from '../auth/SessionProvider';
import AuthCard from '../components/AuthCard';
import PersonAvatar from '../components/PersonAvatar';
import { colors } from '../theme';

/** Première connexion : rattacher le compte à une fiche person. */
export default function WhoAreYouPage() {
  const { people, refreshPeople } = useSession();
  const free = people.filter((p) => !p.user_id);
  const [selected, setSelected] = useState<string | null>(null);
  const [newName, setNewName] = useState<string | null>(free.length ? null : '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function claim() {
    if (!selected) return;
    setBusy(true);
    const { error } = await supabase.rpc('claim_person', { p_person_id: selected });
    setBusy(false);
    if (error) return notifications.show({ color: 'red', message: errorMessage(error) });
    await refreshPeople();
  }

  async function create() {
    if (!newName?.trim()) return setError('Saisis ton prénom.');
    setBusy(true);
    const { error } = await supabase.rpc('create_my_person', { p_display_name: newName.trim() });
    setBusy(false);
    if (error) return setError(errorMessage(error));
    await refreshPeople();
  }

  const selectedPerson = free.find((p) => p.id === selected);

  return (
    <AuthCard title="Qui es-tu ?" subtitle="Choisis ton nom dans la liste. Tu ne le feras qu'une fois.">
      {newName === null ? (
        <Stack gap="sm">
          {free.map((p) => {
            const active = p.id === selected;
            return (
              <UnstyledButton
                key={p.id}
                onClick={() => setSelected(p.id)}
                aria-pressed={active}
                p="sm"
                style={{
                  minHeight: 56,
                  borderRadius: 6,
                  border: `2px solid ${active ? colors.primary : colors.border}`,
                  backgroundColor: active ? colors.soft : colors.surface,
                }}
              >
                <Group>
                  <PersonAvatar person={p} />
                  <Text fw={600}>{p.display_name}</Text>
                </Group>
              </UnstyledButton>
            );
          })}
          <Button fullWidth h={52} mt="sm" disabled={!selectedPerson} loading={busy} onClick={claim}>
            {selectedPerson ? `C'est moi : ${selectedPerson.display_name}` : 'Choisis ton nom'}
          </Button>
          <Text ta="center">
            <Anchor component="button" type="button" onClick={() => setNewName('')}>
              Je ne suis pas dans la liste
            </Anchor>
          </Text>
        </Stack>
      ) : (
        <Stack gap="md">
          <TextInput
            label="Ton prénom"
            placeholder="Ex. : Marie"
            value={newName}
            error={error}
            onChange={(e) => { setNewName(e.currentTarget.value); setError(null); }}
          />
          <Button fullWidth h={52} loading={busy} onClick={create}>Valider</Button>
          {free.length > 0 && (
            <Text ta="center">
              <Anchor component="button" type="button" onClick={() => setNewName(null)}>
                Revenir à la liste
              </Anchor>
            </Text>
          )}
        </Stack>
      )}
      <Text ta="center" mt="lg">
        <Anchor component="button" type="button" size="sm" c="dimmed" onClick={() => supabase.auth.signOut()}>
          Ce n'est pas mon compte : me déconnecter
        </Anchor>
      </Text>
    </AuthCard>
  );
}
