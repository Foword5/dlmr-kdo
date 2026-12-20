import { useCallback, useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useOutletContext } from 'react-router-dom';
import { AppShell, Box, Group, Indicator, Text, UnstyledButton } from '@mantine/core';
import { IconGift, IconSettings, IconUsers } from '@tabler/icons-react';
import { useMe } from '../auth/SessionProvider';
import { supabase } from '../lib/supabase';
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

function Tab({ to, label, icon, active, alert }: {
  to: string; label: string; icon: React.ReactNode; active: boolean; alert?: number;
}) {
  return (
    <UnstyledButton
      component={Link}
      to={to}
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
        borderTop: `3px solid ${active ? colors.primary : 'transparent'}`,
      }}
    >
      <Indicator
        disabled={!alert}
        label={alert}
        color={colors.badge}
        size={18}
        offset={2}
      >
        {icon}
      </Indicator>
      <Text inherit style={{ fontSize: 12.5 }}>{label}</Text>
    </UnstyledButton>
  );
}

export default function Layout() {
  const me = useMe();
  const { pathname } = useLocation();
  const [myReservations, setMyReservations] = useState<MyReservation[]>([]);

  const refreshReservations = useCallback(async () => {
    const { data } = await supabase
      .from('reservation')
      .select('*, item(*)')
      .eq('reserved_by', me.id);
    setMyReservations((data ?? []) as MyReservation[]);
  }, [me.id]);

  useEffect(() => {
    void refreshReservations();
  }, [pathname, refreshReservations]);

  const alertCount = myReservations.filter((r) => r.item && reservationAlert(r.item, r)).length;
  const onFamily = pathname.startsWith('/famille') || pathname.startsWith('/cadeau');

  return (
    <AppShell footer={{ height: 68 }} padding={0}>
      <AppShell.Main>
        <Box maw={480} mx="auto" px={20} py={20}>
          <Outlet context={{ myReservations, refreshReservations } satisfies LayoutContext} />
        </Box>
      </AppShell.Main>
      <AppShell.Footer style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
        <Group h="100%" gap={0} maw={480} mx="auto" wrap="nowrap">
          <Tab to="/" label="Ma liste" icon={<IconGift size={22} />} active={pathname === '/'} />
          <Tab
            to="/famille"
            label="La famille"
            icon={<IconUsers size={22} />}
            active={onFamily}
            alert={alertCount}
          />
          <Tab
            to="/parametres"
            label="Paramètres"
            icon={<IconSettings size={22} />}
            active={pathname === '/parametres'}
          />
        </Group>
      </AppShell.Footer>
    </AppShell>
  );
}
