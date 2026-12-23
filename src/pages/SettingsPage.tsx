import { useState } from 'react';
import { Button, Card, Group, PasswordInput, Stack, Text, Title } from '@mantine/core';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import { IconLogout, IconPencil } from '@tabler/icons-react';
import { useMe, useSession } from '../auth/SessionProvider';
import { supabase } from '../lib/supabase';
import { errorMessage } from '../lib/gift';
import PersonAvatar from '../components/PersonAvatar';
import PersonDrawer from '../components/PersonDrawer';
import InviteCard from '../components/InviteCard';
import { useOnline } from '../lib/useOnline';

export default function SettingsPage() {
  const me = useMe();
  const online = useOnline();
  const { session } = useSession();
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const form = useForm({
    initialValues: { password: '', confirm: '' },
    validate: {
      password: (v) => (v.length >= 8 ? null : 'Au moins 8 caractères.'),
      confirm: (v, values) => (v === values.password ? null : 'Les deux mots de passe ne sont pas identiques.'),
    },
  });

  async function changePassword({ password }: typeof form.values) {
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) return form.setFieldError('password', errorMessage(error));
    form.reset();
    notifications.show({ message: 'Mot de passe changé !' });
  }

  return (
    <Stack gap="md">
      <Title order={1}>Paramètres</Title>

      <Card>
        <Stack gap="md">
          <Group wrap="nowrap">
            <PersonAvatar person={me} size={64} />
            <Stack gap={0} style={{ minWidth: 0 }}>
              <Text fw={700} size="lg">{me.display_name}</Text>
              <Text c="dimmed" size="sm" truncate>{session?.user.email}</Text>
            </Stack>
          </Group>
          {online && (
            <Button variant="light" h={48} leftSection={<IconPencil size={20} />} onClick={() => setEditing(true)}>
              Changer mon nom ou image
            </Button>
          )}
        </Stack>
      </Card>

      {online && <Card>
        <form onSubmit={form.onSubmit(changePassword)}>
          <Stack gap="md">
            <Title order={2}>Mot de passe</Title>
            <PasswordInput label="Nouveau mot de passe" autoComplete="new-password" {...form.getInputProps('password')} />
            <PasswordInput label="Le même, encore une fois" autoComplete="new-password" {...form.getInputProps('confirm')} />
            <Button type="submit" h={48} loading={busy}>Changer mon mot de passe</Button>
          </Stack>
        </form>
      </Card>}

      {online && <InviteCard />}

      <Button
        variant="default"
        h={52}
        leftSection={<IconLogout size={20} />}
        onClick={() => supabase.auth.signOut()}
      >
        Se déconnecter
      </Button>

      <PersonDrawer opened={editing} onClose={() => setEditing(false)} person={me} />
    </Stack>
  );
}
