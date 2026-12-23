import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Card, PasswordInput, Stack, Text, Title } from '@mantine/core';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import { IconLock } from '@tabler/icons-react';
import { supabase } from '../lib/supabase';
import { errorMessage } from '../lib/gift';
import { useOnline } from '../lib/useOnline';
import BackLink from '../components/BackLink';

export default function ChangePasswordPage() {
  const online = useOnline();
  const navigate = useNavigate();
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
    notifications.show({ message: 'Mot de passe changé !' });
    navigate('/parametres', { replace: true });
  }

  return (
    <Stack gap="md">
      <div>
        <BackLink to="/parametres" label="Paramètres" />
        <Title order={1}>Mot de passe</Title>
      </div>
      {online ? (
        <Card>
          <form onSubmit={form.onSubmit(changePassword)}>
            <Stack gap="md">
              <Text c="dimmed" size="sm">Au moins 8 caractères. Tu resteras connecté sur ce téléphone.</Text>
              <PasswordInput label="Nouveau mot de passe" autoComplete="new-password" {...form.getInputProps('password')} />
              <PasswordInput label="Le même, encore une fois" autoComplete="new-password" {...form.getInputProps('confirm')} />
              <Button type="submit" h={52} leftSection={<IconLock size={20} />} loading={busy}>
                Changer mon mot de passe
              </Button>
            </Stack>
          </form>
        </Card>
      ) : (
        <Card><Text c="dimmed" ta="center">Il faut être connecté à Internet pour changer de mot de passe.</Text></Card>
      )}
    </Stack>
  );
}
