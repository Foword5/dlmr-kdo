import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { ActionIcon, Alert, Badge, Button, Card, Center, Group, Loader, SegmentedControl, Stack, Text, Title, UnstyledButton } from '@mantine/core';
import { IconBulb, IconChevronDown, IconChevronRight, IconChevronUp, IconMessage, IconPencil } from '@tabler/icons-react';
import { useMe, useSession } from '../auth/SessionProvider';
import { groupByCategory, groupByPriority, reservationAlert } from '../lib/gift';
import { useListSort, type ListSort } from '../lib/useListSort';
import { useList, type ListItem } from '../lib/useList';
import BackLink from '../components/BackLink';
import ItemDrawer from '../components/ItemDrawer';
import ItemSummary from '../components/ItemSummary';
import PriorityBadge from '../components/PriorityBadge';
import PersonAvatar from '../components/PersonAvatar';
import PersonDrawer from '../components/PersonDrawer';
import { useOnline } from '../lib/useOnline';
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
  const online = useOnline();
  const { personId } = useParams();
  const { peopleById } = useSession();
  const person = personId ? peopleById.get(personId) : undefined;
  const { items, loading, error, refresh, categories } = useList(person?.id);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(false);
  const [sort, setSort] = useListSort();
  // Section « réservés » : ouverte/fermée, gardée le temps de la visite (retour d'une page cadeau).
  const [showReserved, setShowReservedState] = useState(() => sessionStorage.getItem('kdo.showReserved') === '1');
  const setShowReserved = (f: (v: boolean) => boolean) =>
    setShowReservedState((v) => {
      const next = f(v);
      sessionStorage.setItem('kdo.showReserved', next ? '1' : '0');
      return next;
    });
  const navigate = useNavigate();

  if (personId === me.id) return <Navigate to="/" replace />;
  if (!person) return <Navigate to="/listes" replace />;

  const groupsOf = (list: ListItem[]) =>
    sort === 'envie'
      ? groupByPriority(list).map(([priority, group]) => ({
          key: String(priority),
          header: priority ? (
            <PriorityBadge priority={priority} />
          ) : (
            <Text fw={700} c="dimmed" size="sm">Envie non précisée</Text>
          ),
          items: group,
        }))
      : groupByCategory(list).map(([category, group]) => ({
          key: category ?? '',
          header: <Text fw={700} c="dimmed" size="sm" tt="uppercase">{category ?? 'Sans catégorie'}</Text>,
          items: group,
        }));

  const renderGroups = (list: ListItem[]) =>
    groupsOf(list).map(({ key, header, items: group }) => (
      <Stack key={key} gap="sm">
        {header}
        {group.map((item) => {
          const isIdea = item.created_by !== item.person_id;
          const nComments = item.comment[0]?.count ?? 0;
          return (
            <UnstyledButton key={item.id} component={Link} to={`/cadeau/${item.id}`}>
              <Card style={item.reservation?.reserved_by === me.id ? { borderColor: colors.primary } : undefined}>
                <Group wrap="nowrap" align="flex-start">
                  <Stack gap="xs" style={{ flex: 1, minWidth: 0 }}>
                    <ItemSummary item={item} showCategory={sort === 'envie'} />
                    {isIdea && (
                      <Text size="sm" c="dimmed">
                        💡 Idée de {item.created_by === me.id ? 'toi' : peopleById.get(item.created_by)?.display_name ?? 'quelqu’un'}
                      </Text>
                    )}
                    <Group gap="md">
                      <ReservationLine item={item} meId={me.id} />
                      {nComments > 0 && (
                        <Group gap={4} c="dimmed">
                          <IconMessage size={16} />
                          <Text size="sm">{nComments}</Text>
                        </Group>
                      )}
                    </Group>
                  </Stack>
                  <IconChevronRight size={22} color={colors.muted} style={{ flexShrink: 0, marginTop: 2 }} />
                </Group>
              </Card>
            </UnstyledButton>
          );
        })}
      </Stack>
    ));

  // Réservés (par n'importe qui) : en bas, cachés par défaut.
  const available = items.filter((i) => !i.reservation);
  const reserved = items.filter((i) => i.reservation);
  const reservedAlerts = reserved.filter((i) => i.reservation!.reserved_by === me.id && reservationAlert(i, i.reservation!)).length;

  return (
    <Stack gap="md">
      <div>
        <BackLink to="/listes" label="Les autres" />
        <Group wrap="nowrap">
          <PersonAvatar person={person} size={56} />
          <Title order={1} style={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>{person.display_name}</Title>
          {!person.user_id && online && (
            <ActionIcon
              variant="light"
              size={44}
              radius="xl"
              aria-label={`Modifier le nom ou l'image de ${person.display_name}`}
              onClick={() => setEditing(true)}
            >
              <IconPencil size={20} />
            </ActionIcon>
          )}
        </Group>
      </div>

      <Text size="sm" px={12} py={10} style={{ background: colors.soft, color: colors.softText, borderRadius: 6 }}>
        {person.display_name} ne voit ni les réservations, ni les idées des autres, ni les commentaires.
      </Text>

      {online && (
        <Button leftSection={<IconBulb size={20} />} fullWidth h={52} onClick={() => setAdding(true)}>
          Proposer une idée
        </Button>
      )}

      {items.length > 1 && (
        <Group gap="sm" wrap="nowrap">
          <Text size="sm" c="dimmed" style={{ flexShrink: 0 }}>Trier</Text>
          <SegmentedControl
            fullWidth
            style={{ flex: 1 }}
            value={sort}
            onChange={(v) => setSort(v as ListSort)}
            data={[
              { value: 'categorie', label: 'Par catégorie' },
              { value: 'envie', label: 'Par envie' },
            ]}
          />
        </Group>
      )}

      {error && <Alert color="red">{error}</Alert>}
      {loading ? (
        <Center py="xl"><Loader /></Center>
      ) : items.length === 0 ? (
        <Card><Text c="dimmed" ta="center">Rien sur cette liste pour l'instant.</Text></Card>
      ) : (
        <>
          {available.length === 0 && (
            <Card><Text c="dimmed" ta="center">Tout est déjà réservé !</Text></Card>
          )}
          <Stack gap="md">{renderGroups(available)}</Stack>
          {reserved.length > 0 && (
            <Button
              variant="default"
              h={48}
              mt="xs"
              onClick={() => setShowReserved((v) => !v)}
              rightSection={showReserved ? <IconChevronUp size={18} /> : <IconChevronDown size={18} />}
              aria-expanded={showReserved}
            >
              <Group gap={8} wrap="nowrap">
                {showReserved
                  ? 'Masquer les cadeaux réservés'
                  : `Voir ${reserved.length === 1 ? 'le cadeau déjà réservé' : `les ${reserved.length} cadeaux déjà réservés`}`}
                {reservedAlerts > 0 && <Badge color={colors.badge} radius="xl">{reservedAlerts}</Badge>}
              </Group>
            </Button>
          )}
          {showReserved && <Stack gap="md">{renderGroups(reserved)}</Stack>}
        </>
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
        onDeleted={() => navigate('/listes', { replace: true })}
      />
    </Stack>
  );
}
