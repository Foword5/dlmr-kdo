import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Button, Card, Center, Group, SegmentedControl, SimpleGrid, Stack, Text, ThemeIcon, Title, UnstyledButton,
  useMantineColorScheme, type MantineColorScheme,
} from '@mantine/core';
import {
  IconChevronRight, IconDeviceMobile, IconLock, IconLogout, IconMoon, IconPalette, IconPencil, IconSun } from '@tabler/icons-react';
import { useMe, useSession } from '../auth/SessionProvider';
import { supabase } from '../lib/supabase';
import PersonAvatar from '../components/PersonAvatar';
import PersonDrawer from '../components/PersonDrawer';
import InviteCard from '../components/InviteCard';
import InstallSheet from '../components/InstallSheet';
import { isInstalled } from '../lib/install';
import SectionTitle from '../components/SectionTitle';
import { useOnline } from '../lib/useOnline';
import { colors } from '../theme';

const SCHEMES: { value: MantineColorScheme; label: string; Icon: typeof IconSun }[] = [
  { value: 'light', label: 'Clair', Icon: IconSun },
  { value: 'dark', label: 'Sombre', Icon: IconMoon },
  { value: 'auto', label: 'Auto', Icon: IconDeviceMobile },
];

export default function SettingsPage() {
  const me = useMe();
  const online = useOnline();
  const { session } = useSession();
  const [editing, setEditing] = useState(false);
  const { colorScheme, setColorScheme } = useMantineColorScheme();
  const [installing, setInstalling] = useState(false);
  // Déjà ouverte depuis l'écran d'accueil : pas besoin du tutoriel.
  const installed = isInstalled();

  return (
    <Stack gap="md">
      <Title order={1}>Paramètres</Title>

      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md" verticalSpacing="md" style={{ alignItems: 'start' }}>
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
              Nom, image et couleur
            </Button>
          )}
        </Stack>
      </Card>

      <Card>
        <Stack gap="sm">
          <SectionTitle icon={IconPalette}>Apparence</SectionTitle>
          <SegmentedControl
            fullWidth
            size="md"
            value={colorScheme}
            onChange={(v) => setColorScheme(v as MantineColorScheme)}
            data={SCHEMES.map(({ value, label, Icon }) => ({
              value,
              label: (
                <Center style={{ gap: 6 }}>
                  <Icon size={18} />
                  <span>{label}</span>
                </Center>
              ),
            }))}
          />
        </Stack>
      </Card>

      {online && <InviteCard />}

      <Stack gap="md">
      {!installed && (
        <UnstyledButton onClick={() => setInstalling(true)}>
          <Card>
            <Group wrap="nowrap">
              <ThemeIcon variant="light" size={36} radius="md"><IconDeviceMobile size={20} /></ThemeIcon>
              <Text fw={600} style={{ flex: 1 }}>Installer l'appli</Text>
              <IconChevronRight size={22} style={{ color: colors.muted }} />
            </Group>
          </Card>
        </UnstyledButton>
      )}

      {online && (
        <UnstyledButton component={Link} to="/parametres/mot-de-passe">
          <Card>
            <Group wrap="nowrap">
              <ThemeIcon variant="light" size={36} radius="md"><IconLock size={20} /></ThemeIcon>
              <Text fw={600} style={{ flex: 1 }}>Changer mon mot de passe</Text>
              <IconChevronRight size={22} style={{ color: colors.muted }} />
            </Group>
          </Card>
        </UnstyledButton>
      )}

      <Button
        variant="light"
        color="red"
        className="kdo-danger"
        h={52}
        leftSection={<IconLogout size={20} />}
        onClick={() => supabase.auth.signOut()}
      >
        Se déconnecter
      </Button>
      </Stack>
      </SimpleGrid>

      <PersonDrawer opened={editing} onClose={() => setEditing(false)} person={me} />
      <InstallSheet opened={installing} onClose={() => setInstalling(false)} />
    </Stack>
  );
}
