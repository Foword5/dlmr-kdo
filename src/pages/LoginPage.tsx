import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Alert, Anchor, Button, PasswordInput, Stack, Text, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import { supabase, initialAuthLinkError } from '../lib/supabase';
import { errorMessage } from '../lib/gift';
import { useSession } from '../auth/SessionProvider';
import AuthCard from '../components/AuthCard';

export default function LoginPage() {
  const { session, loading } = useSession();
  const navigate = useNavigate();
  const [mode, setMode] = useState<'login' | 'forgot'>('login');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(
    initialAuthLinkError ? 'Ce lien a expiré ou a déjà servi. Demande un nouveau lien ci-dessous.' : null,
  );

  const form = useForm({
    initialValues: { email: '', password: '' },
    validate: {
      email: (v) => (/^\S+@\S+\.\S+$/.test(v.trim()) ? null : 'Saisis ton adresse e-mail.'),
      password: (v) => (mode === 'forgot' || v ? null : 'Saisis ton mot de passe.'),
    },
  });

  if (!loading && session) return <Navigate to="/" replace />;

  async function submit({ email, password }: typeof form.values) {
    setBusy(true);
    setError(null);
    if (mode === 'login') {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      setBusy(false);
      if (error) return setError(errorMessage(error));
      navigate('/', { replace: true });
    } else {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/mot-de-passe`,
      });
      setBusy(false);
      if (error) return setError(errorMessage(error));
      notifications.show({ message: 'E-mail envoyé ! Clique sur le lien reçu pour choisir un mot de passe.' });
      setMode('login');
    }
  }

  return (
    <AuthCard
      title="Liste de cadeaux"
      subtitle={mode === 'login' ? 'Connecte-toi pour voir les listes de la famille.' : 'On t’envoie un lien pour choisir un nouveau mot de passe.'}
    >
      <form onSubmit={form.onSubmit(submit)}>
        <Stack gap="md">
          {error && <Alert color="red">{error}</Alert>}
          <TextInput label="Adresse e-mail" type="email" autoComplete="email" {...form.getInputProps('email')} />
          {mode === 'login' && (
            <PasswordInput label="Mot de passe" autoComplete="current-password" {...form.getInputProps('password')} />
          )}
          <Button type="submit" fullWidth h={52} loading={busy}>
            {mode === 'login' ? 'Se connecter' : 'Recevoir le lien'}
          </Button>
          <Text ta="center">
            <Anchor component="button" type="button" onClick={() => { setMode(mode === 'login' ? 'forgot' : 'login'); setError(null); }}>
              {mode === 'login' ? 'Mot de passe oublié ?' : 'Retour à la connexion'}
            </Anchor>
          </Text>
        </Stack>
      </form>
    </AuthCard>
  );
}
