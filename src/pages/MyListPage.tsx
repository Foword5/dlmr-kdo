import { useState } from 'react';
import { Alert, Anchor, Button, Card, Center, Group, Loader, Stack, Text, Title } from '@mantine/core';
import { IconPlus } from '@tabler/icons-react';
import { useMe } from '../auth/SessionProvider';
import { groupByCategory } from '../lib/gift';
import { useList, type ListItem } from '../lib/useList';
import ItemDrawer from '../components/ItemDrawer';
import RemoveDrawer from '../components/RemoveDrawer';
import ItemSummary from '../components/ItemSummary';
import { useOnline } from '../lib/useOnline';
import { colors } from '../theme';

export default function MyListPage() {
  const me = useMe();
  const online = useOnline();
  const { items, loading, error, refresh, categories } = useList(me.id);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editItem, setEditItem] = useState<ListItem | null>(null);
  const openDrawer = (item: ListItem | null) => { setEditItem(item); setDrawerOpen(true); };
  const [removing, setRemoving] = useState<ListItem | null>(null);
  const active = items.filter((i) => i.status === 'active');

  return (
    <Stack gap="md">
      <Stack gap={4}>
        <Title order={1}>Ma liste</Title>
        <Text c="dimmed" size="sm">
          Tout le monde voit ta liste. Toi, tu ne verras jamais qui a réservé quoi, ni les idées des autres.
        </Text>
      </Stack>

      {online && (
        <Button leftSection={<IconPlus size={20} />} fullWidth h={52} onClick={() => openDrawer(null)}>
          Ajouter un souhait
        </Button>
      )}

      {error && <Alert color="red">{error}</Alert>}
      {loading ? (
        <Center py="xl"><Loader /></Center>
      ) : active.length === 0 ? (
        <Card><Text c="dimmed" ta="center">Ta liste est vide pour l'instant. Ajoute ton premier souhait !</Text></Card>
      ) : (
        groupByCategory(active).map(([category, group]) => (
          <Stack key={category ?? ''} gap="sm">
            <Text fw={700} c="dimmed" size="sm" tt="uppercase">{category ?? 'Sans catégorie'}</Text>
            {group.map((item) => (
              <Card key={item.id}>
                <Stack gap="sm">
                  <ItemSummary item={item} />
                  {item.url && (
                    <Anchor href={item.url} target="_blank" rel="noopener noreferrer" size="sm" c={colors.softText}>
                      Voir le lien ↗
                    </Anchor>
                  )}
                  {online && (
                    <Group grow gap="sm">
                      <Button variant="light" h={44} onClick={() => openDrawer(item)}>Modifier</Button>
                      <Button variant="default" h={44} onClick={() => setRemoving(item)}>Retirer</Button>
                    </Group>
                  )}
                </Stack>
              </Card>
            ))}
          </Stack>
        ))
      )}


      <ItemDrawer
        opened={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onSaved={refresh}
        personId={me.id}
        item={editItem}
        categories={categories}
        heading={editItem ? 'Modifier le souhait' : 'Ajouter un souhait'}
      />
      <RemoveDrawer item={removing} onClose={() => setRemoving(null)} onRemoved={refresh} ownWish />
    </Stack>
  );
}
