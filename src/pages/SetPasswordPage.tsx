import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, PasswordInput, Stack, Text } from '@mantine/core';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import { supabase } from '../lib/supabase';
import { errorMessage } from '../lib/gift';
import { useSession } from '../auth/SessionProvider';
import AuthCard from '../components/AuthCard';
import { FullPageLoader } from '../App';

/** Sert à la première connexion (invitation) et à la réinitialisation. */
export default function SetPasswordPage() {
  const { session, loading } = useSession();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const form = useForm({
    initialValues: { password: '', confirm: '' },
    validate: {
      password: (v) => (v.length >= 8 ? null : 'Au moins 8 caractères.'),
      confirm: (v, values) => (v === values.password ? null : 'Les deux mots de passe ne sont pas identiques.'),
    },
  });

  if (loading) return <FullPageLoader />;

  if (!session) {
    return (
      <AuthCard title="Lien expiré" subtitle="Ce lien n'est plus valable.">
        <Stack>
          <Text>Retourne à la page de connexion et clique sur « Mot de passe oublié ? » pour recevoir un nouveau lien.</Text>
          <Button component={Link} to="/connexion" fullWidth h={52}>Aller à la connexion</Button>
        </Stack>
      </AuthCard>
    );
  }

  async function submit({ password }: typeof form.values) {
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      form.setFieldError('password', errorMessage(error));
      return;
    }
    notifications.show({ message: 'Mot de passe enregistré !' });
    navigate('/', { replace: true });
  }

  return (
    <AuthCard title="Choisis ton mot de passe" subtitle={`Connecté avec ${session.user.email}`}>
      <form onSubmit={form.onSubmit(submit)}>
        <Stack gap="md">
          <PasswordInput label="Nouveau mot de passe" autoComplete="new-password" {...form.getInputProps('password')} />
          <PasswordInput label="Le même, encore une fois" autoComplete="new-password" {...form.getInputProps('confirm')} />
          <Button type="submit" fullWidth h={52} loading={busy}>Enregistrer</Button>
        </Stack>
      </form>
    </AuthCard>
  );
}
