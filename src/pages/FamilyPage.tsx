import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge, Button, Card, Group, Stack, Text, Title, UnstyledButton } from '@mantine/core';
import { IconChevronRight, IconUserPlus } from '@tabler/icons-react';
import { useMe, useSession } from '../auth/SessionProvider';
import { supabase } from '../lib/supabase';
import { reservationAlert } from '../lib/gift';
import { useMyReservations } from '../components/Layout';
import PersonAvatar from '../components/PersonAvatar';
import PersonDrawer from '../components/PersonDrawer';
import WarnAlert from '../components/WarnAlert';
import { colors } from '../theme';

export default function FamilyPage() {
  const me = useMe();
  const { people, peopleById } = useSession();
  const { myReservations } = useMyReservations();
  const [counts, setCounts] = useState<Map<string, number>>(new Map());
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    supabase.from('item').select('person_id').eq('status', 'active').then(({ data }) => {
      const m = new Map<string, number>();
      for (const { person_id } of (data ?? []) as { person_id: string }[]) m.set(person_id, (m.get(person_id) ?? 0) + 1);
      setCounts(m);
    });
  }, [people]);

  const alerts = myReservations
    .map((r) => ({ r, kind: r.item ? reservationAlert(r.item, r) : null }))
    .filter((a) => a.kind && a.r.item);
  const alertsByPerson = new Map<string, number>();
  for (const { r } of alerts) alertsByPerson.set(r.item!.person_id, (alertsByPerson.get(r.item!.person_id) ?? 0) + 1);

  const others = people.filter((p) => p.id !== me.id);

  return (
    <Stack gap="md">
      <Stack gap={4}>
        <Title order={1}>La famille</Title>
        <Text c="dimmed" size="sm">
          Réserve un cadeau ou propose une idée : la personne concernée n'en saura rien.
        </Text>
      </Stack>

      {alerts.map(({ r, kind }) => {
        const owner = peopleById.get(r.item!.person_id)?.display_name ?? 'La personne';
        return (
          <WarnAlert key={r.item_id} title={kind === 'modified' ? 'Cadeau modifié' : `${owner} n'en veut plus`}>
            <Stack gap={8}>
              <Text inherit>
                « {r.item!.title} » ({owner}){kind === 'modified' ? ' a été modifié depuis ta réservation.' : ' a été retiré de sa liste.'}
              </Text>
              <Button component={Link} to={`/famille/${r.item!.person_id}?cadeau=${r.item_id}`} variant="white" color="dark" size="sm" h={44}>
                Voir le cadeau
              </Button>
            </Stack>
          </WarnAlert>
        );
      })}

      {others.map((p) => {
        const n = counts.get(p.id) ?? 0;
        const a = alertsByPerson.get(p.id) ?? 0;
        return (
          <UnstyledButton key={p.id} component={Link} to={`/famille/${p.id}`}>
            <Card style={{ minHeight: 72 }}>
              <Group wrap="nowrap">
                <PersonAvatar person={p} size={48} />
                <Stack gap={0} style={{ flex: 1 }}>
                  <Text fw={700} size="lg">{p.display_name}</Text>
                  <Text c="dimmed" size="sm">
                    {n === 0 ? 'Aucun cadeau' : n === 1 ? '1 cadeau' : `${n} cadeaux`}
                    {!p.user_id && ' · sans compte'}
                  </Text>
                </Stack>
                {a > 0 && <Badge color={colors.badge} radius="xl">{a}</Badge>}
                <IconChevronRight size={22} color={colors.muted} />
              </Group>
            </Card>
          </UnstyledButton>
        );
      })}

      <Button variant="light" leftSection={<IconUserPlus size={20} />} h={48} onClick={() => setAdding(true)}>
        Ajouter quelqu'un sans compte
      </Button>

      <PersonDrawer opened={adding} onClose={() => setAdding(false)} />
    </Stack>
  );
}
