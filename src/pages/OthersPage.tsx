import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge, Button, Card, Group, SimpleGrid, Stack, Text, Title, UnstyledButton } from '@mantine/core';
import PageColumns from '../components/PageColumns';
import { IconChevronRight, IconUserPlus } from '@tabler/icons-react';
import { useMe, useSession } from '../auth/SessionProvider';
import { activeItemsQuery } from '../lib/queries';
import { reservationAlert } from '../lib/gift';
import { useMyReservations } from '../components/Layout';
import PersonAvatar from '../components/PersonAvatar';
import PersonDrawer from '../components/PersonDrawer';
import WarnAlert from '../components/WarnAlert';
import { useOnline } from '../lib/useOnline';
import { useAccent } from '../lib/useAccent';
import { colors } from '../theme';

export default function OthersPage() {
  const me = useMe();
  const online = useOnline();
  const accent = useAccent();
  const { people, peopleById } = useSession();
  const { myReservations } = useMyReservations();
  const [counts, setCounts] = useState<Map<string, { total: number; free: number }>>(new Map());
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    activeItemsQuery().then(({ data }) => {
      const m = new Map<string, { total: number; free: number }>();
      for (const { person_id, reservation } of (data ?? []) as { person_id: string; reservation: unknown }[]) {
        const c = m.get(person_id) ?? { total: 0, free: 0 };
        c.total += 1;
        if (!reservation) c.free += 1;
        m.set(person_id, c);
      }
      setCounts(m);
    });
  }, [people]);

  const alerts = myReservations
    .map((r) => ({ r, kind: r.item ? reservationAlert(r.item, r) : null }))
    .filter((a) => a.kind && a.r.item);
  const alertsByPerson = new Map<string, number>();
  for (const { r } of alerts) alertsByPerson.set(r.item!.person_id, (alertsByPerson.get(r.item!.person_id) ?? 0) + 1);

  const others = people.filter((p) => p.id !== me.id);

  // Ordinateur : dans la colonne de gauche ; téléphone : sous la liste.
  const createButton = (bp: 'md', mode: 'visible' | 'hidden') => (
    <Button
      variant="light"
      leftSection={<IconUserPlus size={20} />}
      h={48}
      onClick={() => setAdding(true)}
      {...(mode === 'visible' ? { visibleFrom: bp } : { hiddenFrom: bp })}
    >
      Créer une liste
    </Button>
  );

  return (
    <PageColumns side={<>
      <Title order={1}>Les autres</Title>
      {online && createButton('md', 'visible')}
    </>}>
      {alerts.map(({ r, kind }) => {
        const owner = peopleById.get(r.item!.person_id)?.display_name ?? 'La personne';
        return (
          <WarnAlert key={r.item_id} title={kind === 'modified' ? 'Cadeau modifié' : `${owner} n'en veut plus`}>
            <Stack gap={8}>
              <Text inherit>
                « {r.item!.title} » ({owner}){kind === 'modified' ? ' a été modifié depuis ta réservation.' : ' a été retiré de sa liste.'}
              </Text>
              <Button component={Link} to={`/cadeau/${r.item_id}`} variant="white" color="dark" size="sm" h={44}>
                Voir le cadeau
              </Button>
            </Stack>
          </WarnAlert>
        );
      })}

      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
      {others.map((p) => {
        const { total, free } = counts.get(p.id) ?? { total: 0, free: 0 };
        const a = alertsByPerson.get(p.id) ?? 0;
        return (
          <UnstyledButton key={p.id} component={Link} to={`/listes/${p.id}`} style={{ display: 'block' }}>
            <Card style={{ ...accent(p.color), minHeight: 72, borderLeft: '5px solid var(--kdo-accent)' }}>
              <Group wrap="nowrap">
                <PersonAvatar person={p} size={48} />
                <Stack gap={0} style={{ flex: 1 }}>
                  <Text fw={700} size="lg">{p.display_name}</Text>
                  <Text c="dimmed" size="sm">
                    {total === 0 ? 'Aucun cadeau'
                      : free === 0 ? (total === 1 ? 'Son cadeau est réservé' : `Les ${total} cadeaux sont réservés`)
                      : <><Text span fw={700} c={colors.primary}>{free} {free === 1 ? 'restant' : 'restants'}</Text> sur {total} {total === 1 ? 'cadeau' : 'cadeaux'}</>}
                  </Text>
                </Stack>
                {a > 0 && <Badge color={colors.badge} radius="xl">{a}</Badge>}
                <IconChevronRight size={22} style={{ color: colors.muted }} />
              </Group>
            </Card>
          </UnstyledButton>
        );
      })}
      </SimpleGrid>

      {online && createButton('md', 'hidden')}

      <PersonDrawer opened={adding} onClose={() => setAdding(false)} />
    </PageColumns>
  );
}
