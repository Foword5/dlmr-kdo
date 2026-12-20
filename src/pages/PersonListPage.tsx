import { useEffect, useState } from 'react';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Alert, Badge, Box, Button, Card, Center, Collapse, Group, Loader, Stack, Text, Title, UnstyledButton } from '@mantine/core';
import { IconBulb, IconMessage, IconPencil, IconPlus } from '@tabler/icons-react';
import { useMe, useSession } from '../auth/SessionProvider';
import { groupByCategory, reservationAlert } from '../lib/gift';
import { useList, type ListItem } from '../lib/useList';
import BackLink from '../components/BackLink';
import ItemDrawer from '../components/ItemDrawer';
import ItemDetails from '../components/ItemDetails';
import ItemSummary from '../components/ItemSummary';
import PersonAvatar from '../components/PersonAvatar';
import PersonDrawer from '../components/PersonDrawer';
import { colors } from '../theme';

function ReservationLine({ item, meId }: { item: ListItem; meId: string }) {
  const { peopleById } = useSession();
  const r = item.reservation;
  if (item.status === 'unwanted') {
    return <Badge color={colors.badge} tt="none" radius="xs">N'en veut plus — tu l'avais réservé</Badge>;
  }
  if (!r) return <Text size="sm" c="dimmed">Pas encore réservé</Text>;
  if (r.reserved_by === meId) {
    return (
      <Text size="sm" fw={600} px={8} py={4} style={{ background: colors.soft, color: colors.softText, borderRadius: 4, alignSelf: 'flex-start' }}>
        Tu l'as réservé
        {reservationAlert(item, r) && <Text span c={colors.badge} fw={700}> · modifié depuis</Text>}
      </Text>
    );
  }
  return <Text size="sm" fw={600}>Réservé par {peopleById.get(r.reserved_by)?.display_name ?? 'quelqu’un'}</Text>;
}

export default function PersonListPage() {
  const me = useMe();
  const { personId } = useParams();
  const { peopleById } = useSession();
  const person = personId ? peopleById.get(personId) : undefined;
  const { items, loading, error, refresh, categories } = useList(person?.id);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(false);
  const navigate = useNavigate();
  // Cadeau à ouvrir d'office (?cadeau=…, depuis une alerte de « La famille »).
  const [searchParams] = useSearchParams();
  const target = searchParams.get('cadeau');
  const [open, setOpen] = useState<Set<string>>(() => new Set(target ? [target] : []));
  const toggle = (id: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  useEffect(() => {
    if (!target || loading) return;
    setOpen((prev) => (prev.has(target) ? prev : new Set(prev).add(target)));
    document.getElementById(`cadeau-${target}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [target, loading]);

  if (personId === me.id) return <Navigate to="/" replace />;
  if (!person) return <Navigate to="/famille" replace />;

  const groups = groupByCategory(items);

  return (
    <Stack gap="md">
      <div>
        <BackLink to="/famille" label="La famille" />
        <Group wrap="nowrap">
          <PersonAvatar person={person} size={56} />
          <Stack gap={0} style={{ flex: 1 }}>
            <Title order={1}>{person.display_name}</Title>
            {!person.user_id && <Text c="dimmed" size="sm">Sans compte : la famille remplit sa liste.</Text>}
          </Stack>
        </Group>
        {!person.user_id && (
          <Button variant="light" h={44} mt="sm" fullWidth leftSection={<IconPencil size={18} />} onClick={() => setEditing(true)}>
            Modifier le nom ou l'image
          </Button>
        )}
      </div>

      <Text size="sm" px={12} py={10} style={{ background: colors.soft, color: colors.softText, borderRadius: 6 }}>
        {person.display_name} ne voit ni les réservations, ni les idées des autres, ni les commentaires.
      </Text>

      <Button leftSection={<IconBulb size={20} />} fullWidth h={52} onClick={() => setAdding(true)}>
        Proposer une idée
      </Button>

      {error && <Alert color="red">{error}</Alert>}
      {loading ? (
        <Center py="xl"><Loader /></Center>
      ) : items.length === 0 ? (
        <Card><Text c="dimmed" ta="center">Rien sur cette liste pour l'instant.</Text></Card>
      ) : (
        groups.map(([category, group]) => (
          <Stack key={category ?? ''} gap="sm">
            <Text fw={700} c="dimmed" size="sm" tt="uppercase">{category ?? 'Sans catégorie'}</Text>
            {group.map((item) => {
              const isIdea = item.created_by !== item.person_id;
              const nComments = item.comment[0]?.count ?? 0;
              const isOpen = open.has(item.id);
              return (
                <Card
                  key={item.id}
                  id={`cadeau-${item.id}`}
                  style={item.reservation?.reserved_by === me.id ? { borderColor: colors.primary } : undefined}
                >
                  <UnstyledButton
                    onClick={() => toggle(item.id)}
                    aria-expanded={isOpen}
                    aria-label={`${isOpen ? 'Replier' : 'Voir le détail de'} ${item.title}`}
                    style={{ display: 'block', width: '100%' }}
                  >
                    <Group wrap="nowrap" align="flex-start">
                      <Stack gap="xs" style={{ flex: 1, minWidth: 0 }}>
                        <ItemSummary item={item} full={isOpen} />
                        {isIdea && (
                          <Text size="sm" c="dimmed">
                            💡 Idée de {item.created_by === me.id ? 'toi' : peopleById.get(item.created_by)?.display_name ?? 'quelqu’un'}
                          </Text>
                        )}
                        <Group gap="md">
                          <ReservationLine item={item} meId={me.id} />
                          {nComments > 0 && !isOpen && (
                            <Group gap={4} c="dimmed">
                              <IconMessage size={16} />
                              <Text size="sm">{nComments}</Text>
                            </Group>
                          )}
                        </Group>
                      </Stack>
                      <Box
                        aria-hidden
                        style={{
                          flexShrink: 0,
                          width: 36,
                          height: 36,
                          borderRadius: 18,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: isOpen ? colors.primary : colors.soft,
                          color: isOpen ? '#fff' : colors.softText,
                          transition: 'transform 150ms ease, background-color 150ms ease',
                          transform: isOpen ? 'rotate(45deg)' : undefined,
                        }}
                      >
                        <IconPlus size={20} stroke={2.2} />
                      </Box>
                    </Group>
                  </UnstyledButton>
                  <Collapse in={isOpen} transitionDuration={150}>
                    {isOpen && <ItemDetails item={item} onChanged={refresh} categories={categories} />}
                  </Collapse>
                </Card>
              );
            })}
          </Stack>
        ))
      )}

      <ItemDrawer
        opened={adding}
        onClose={() => setAdding(false)}
        onSaved={refresh}
        personId={person.id}
        categories={categories}
        heading={`Une idée pour ${person.display_name}`}
      />
      <PersonDrawer
        opened={editing}
        onClose={() => setEditing(false)}
        person={person}
        onDeleted={() => navigate('/famille', { replace: true })}
      />
    </Stack>
  );
}
