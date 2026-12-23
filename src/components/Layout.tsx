import { useCallback, useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useOutletContext } from 'react-router-dom';
import { AppShell, Box, Group, Indicator, Text, UnstyledButton } from '@mantine/core';
import { IconGift, IconSettings, IconUsers, type Icon as TablerIcon } from '@tabler/icons-react';
import { useMe } from '../auth/SessionProvider';
import { myReservationsQuery } from '../lib/queries';
import { prefetchAll } from '../lib/offlineData';
import { useOnline } from '../lib/useOnline';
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
        gap: 3,
        color: active ? colors.primary : colors.muted,
        fontWeight: active ? 700 : 500,
      }}
    >
      <Indicator disabled={!alert} label={alert} color={colors.badge} size={16} offset={3}>
        <Box
          style={{
            width: 48,
            height: 26,
            borderRadius: 13,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: active ? colors.soft : 'transparent',
          }}
        >
          <Icon size={18} stroke={active ? 2 : 1.6} />
        </Box>
      </Indicator>
      <Text inherit style={{ fontSize: 12.5, lineHeight: 1 }}>{label}</Text>
    </UnstyledButton>
  );
}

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

  return (
    <AppShell footer={{ height: 'calc(60px + env(safe-area-inset-bottom, 0px))' }} padding={0}>
      <AppShell.Main style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}>
        {!online && <OfflineBanner />}
        <Box maw={480} mx="auto" px={20} py={20}>
          <Outlet context={{ myReservations, refreshReservations } satisfies LayoutContext} />
        </Box>
      </AppShell.Main>
      <AppShell.Footer style={{ backgroundColor: colors.surface, borderColor: colors.border, paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
        <Group h={60} gap={0} maw={480} mx="auto" wrap="nowrap">
          <Tab to="/" label="Ma liste" Icon={IconGift} active={pathname === '/'} />
          <Tab
            to="/listes"
            label="Les autres"
            Icon={IconUsers}
            active={onOthers}
            alert={alertCount}
          />
          <Tab
            to="/parametres"
            label="Paramètres"
            Icon={IconSettings}
            active={pathname.startsWith('/parametres')}
          />
        </Group>
      </AppShell.Footer>
    </AppShell>
  );
}
