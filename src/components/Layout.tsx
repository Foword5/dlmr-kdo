import { useCallback, useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useOutletContext } from 'react-router-dom';
import { AppShell, Box, Group, Indicator, Text, UnstyledButton } from '@mantine/core';
import { IconGift, IconSettings, IconUsers, type Icon as TablerIcon } from '@tabler/icons-react';
import { useMe } from '../auth/SessionProvider';
import { myReservationsQuery } from '../lib/queries';
import { prefetchAll } from '../lib/offlineData';
import { useOnline } from '../lib/useOnline';
import { useIsDesktop } from '../lib/useIsDesktop';
import OfflineBanner from './OfflineBanner';
import { reservationAlert } from '../lib/gift';
import type { Item, Reservation } from '../lib/types';
import { colors } from '../theme';

export interface MyReservation extends Reservation {
  item: Item | null;
}

interface LayoutContext {
  myReservations: MyReservation[];
  refreshReservations: () => Promise<void>;
}

/** Réservations de l'utilisateur, pour les pastilles. */
export function useMyReservations(): LayoutContext {
  return useOutletContext<LayoutContext>();
}

function Tab({ to, label, Icon, active, alert }: {
  to: string; label: string; Icon: TablerIcon; active: boolean; alert?: number;
}) {
  return (
    <UnstyledButton
      component={Link}
      to={to}
      aria-current={active ? 'page' : undefined}
      style={{
        flex: 1,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 2,
        color: active ? colors.primary : colors.muted,
        fontWeight: active ? 700 : 500,
      }}
    >
      <Indicator disabled={!alert} label={alert} color={colors.badge} size={16} offset={3}>
        <Box
          style={{
            width: 44,
            height: 24,
            borderRadius: 12,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: active ? colors.soft : 'transparent',
          }}
        >
          <Icon size={18} stroke={active ? 2 : 1.6} />
        </Box>
      </Indicator>
      <Text inherit style={{ fontSize: 12, lineHeight: 1 }}>{label}</Text>
    </UnstyledButton>
  );
}

/** Onglet de la barre du haut (ordinateur) : icône et libellé côte à côte. */
function TopTab({ to, label, Icon, active, alert }: {
  to: string; label: string; Icon: TablerIcon; active: boolean; alert?: number;
}) {
  return (
    <UnstyledButton
      component={Link}
      to={to}
      aria-current={active ? 'page' : undefined}
      px={16}
      h={40}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        borderRadius: 20,
        color: active ? colors.primary : colors.muted,
        backgroundColor: active ? colors.soft : 'transparent',
        fontWeight: active ? 700 : 500,
      }}
    >
      <Indicator disabled={!alert} label={alert} color={colors.badge} size={16} offset={2}>
        <Icon size={20} stroke={active ? 2 : 1.6} />
      </Indicator>
      <Text inherit size="sm">{label}</Text>
    </UnstyledButton>
  );
}

// Marge sous la barre du bas (iPhone, appli installée) : un quart de la zone
// du geste d'accueil suffit, la zone entière laissait un trop grand vide.
const BOTTOM_GAP = 'calc(env(safe-area-inset-bottom, 0px) / 4)';
/** Hauteur de la barre du bas, hors marge du geste d'accueil. */
const BAR_HEIGHT = 52;

export default function Layout() {
  const me = useMe();
  const { pathname } = useLocation();
  const [myReservations, setMyReservations] = useState<MyReservation[]>([]);

  const refreshReservations = useCallback(async () => {
    const { data, error } = await myReservationsQuery(me.id);
    if (!error) setMyReservations((data ?? []) as MyReservation[]);
  }, [me.id]);

  useEffect(() => {
    void refreshReservations();
  }, [pathname, refreshReservations]);

  // Copie pour la consultation hors connexion : au démarrage et à chaque retour du réseau.
  const online = useOnline();
  useEffect(() => {
    if (online) void prefetchAll(me.id);
  }, [online, me.id]);

  const alertCount = myReservations.filter((r) => r.item && reservationAlert(r.item, r)).length;
  const onOthers = pathname.startsWith('/listes') || pathname.startsWith('/cadeau');

  const desktop = useIsDesktop();
  const tabs = [
    { to: '/', label: 'Ma liste', Icon: IconGift, active: pathname === '/' },
    { to: '/listes', label: 'Les autres', Icon: IconUsers, active: onOthers, alert: alertCount },
    { to: '/parametres', label: 'Paramètres', Icon: IconSettings, active: pathname.startsWith('/parametres') },
  ];

  return (
    <AppShell
      header={{ height: 64, collapsed: !desktop }}
      footer={{ height: `calc(${BAR_HEIGHT}px + ${BOTTOM_GAP})`, collapsed: desktop }}
      padding={0}
    >
      {desktop && (
        <AppShell.Header style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
          <Group h="100%" maw={1200} mx="auto" px={32} justify="space-between" wrap="nowrap">
            <UnstyledButton component={Link} to="/" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <img src="/favicon.svg" alt="" width={28} height={28} />
              <Text fw={800} size="lg">Liste de cadeaux</Text>
            </UnstyledButton>
            <Group gap={6} wrap="nowrap" component="nav" aria-label="Navigation">
              {tabs.map((t) => <TopTab key={t.to} {...t} />)}
            </Group>
          </Group>
        </AppShell.Header>
      )}
      <AppShell.Main style={{ paddingTop: desktop ? undefined : 'env(safe-area-inset-top, 0px)' }}>
        {!online && <OfflineBanner />}
        <Box
          maw={{ base: 480, md: 1200 }}
          mx="auto"
          px={{ base: 20, md: 32 }}
          pt={{ base: 20, md: 28 }}
          // Téléphone : marge du bas qui inclut la zone du geste d'accueil, pour que
          // la barre du bas ne recouvre jamais le dernier élément (appli installée).
          pb={desktop ? 28 : 'calc(24px + env(safe-area-inset-bottom, 0px))'}
        >
          <Outlet context={{ myReservations, refreshReservations } satisfies LayoutContext} />
        </Box>
      </AppShell.Main>
      {!desktop && (
        <AppShell.Footer style={{ backgroundColor: colors.surface, borderColor: colors.border, paddingBottom: BOTTOM_GAP }}>
          <Group h={BAR_HEIGHT} gap={0} maw={480} mx="auto" wrap="nowrap" component="nav" aria-label="Navigation">
            {tabs.map((t) => <Tab key={t.to} {...t} />)}
          </Group>
        </AppShell.Footer>
      )}
    </AppShell>
  );
}
