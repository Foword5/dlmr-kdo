import { useState } from 'react';
import { ActionIcon, Card, Group, Stack, Text, TextInput } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconSend, IconUserPlus } from '@tabler/icons-react';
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
        <Stack gap="sm">
          <SectionTitle icon={IconUserPlus}>Inviter quelqu'un</SectionTitle>
          <Text c="dimmed" size="sm">Elle recevra un e-mail pour choisir son mot de passe.</Text>
          <Group gap="xs" wrap="nowrap" align="flex-start">
            <TextInput
              style={{ flex: 1 }}
              aria-label="Son adresse e-mail"
              type="email"
              inputMode="email"
              autoComplete="off"
              placeholder="Son adresse e-mail"
              value={email}
              error={error}
              onChange={(e) => { setEmail(e.currentTarget.value); setError(null); }}
            />
            <ActionIcon type="submit" size={42} radius="md" aria-label="Envoyer l'invitation" title="Envoyer l'invitation" loading={busy}>
              <IconSend size={20} />
            </ActionIcon>
          </Group>
        </Stack>
      </form>
    </Card>
  );
}
