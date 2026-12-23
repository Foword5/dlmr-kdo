import { useState } from 'react';
import { Button, Card, Stack, Text, TextInput } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconMail, IconUserPlus } from '@tabler/icons-react';
import SectionTitle from './SectionTitle';
import { FunctionsFetchError, FunctionsHttpError } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const INVITE_ERRORS: Record<string, string> = {
  email_exists: 'Cette adresse a déjà un compte.',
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

/**
 * Inviter quelqu'un : juste une adresse e-mail. À sa première connexion,
 * l'invité choisit sa liste (ou crée la sienne) sur « Qui es-tu ? ».
 */
export default function InviteCard() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function invite() {
    const address = email.trim();
    if (!EMAIL_RE.test(address)) return setError('Adresse e-mail invalide.');
    setBusy(true);
    const { error } = await supabase.functions.invoke('invite', {
      body: { email: address, redirect_to: window.location.origin },
    });
    setBusy(false);
    if (error) return setError(await inviteErrorMessage(error));
    notifications.show({ message: `Invitation envoyée à ${address}.` });
    setEmail('');
  }

  return (
    <Card>
      <form onSubmit={(e) => { e.preventDefault(); void invite(); }}>
        <Stack gap="md">
          <SectionTitle icon={IconUserPlus}>Inviter quelqu'un</SectionTitle>
          <Text c="dimmed" size="sm">
            La personne recevra un e-mail pour choisir son mot de passe. À sa première connexion,
            elle choisira sa liste (si elle en a déjà une) ou créera la sienne.
          </Text>
          <TextInput
            label="Son adresse e-mail"
            type="email"
            inputMode="email"
            autoComplete="off"
            placeholder="prenom@exemple.fr"
            value={email}
            error={error}
            onChange={(e) => { setEmail(e.currentTarget.value); setError(null); }}
          />
          <Button type="submit" h={48} leftSection={<IconMail size={20} />} loading={busy}>
            Envoyer l'invitation
          </Button>
        </Stack>
      </form>
    </Card>
  );
}
