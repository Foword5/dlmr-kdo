import { useRef, useState } from 'react';
import { ActionIcon, Alert, Anchor, Badge, Button, Card, Center, Group, Loader, Stack, Text, TextInput, Title } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconEyeOff, IconPlus } from '@tabler/icons-react';
import { supabase } from '../lib/supabase';
import { errorMessage } from '../lib/gift';
import { useAccent } from '../lib/useAccent';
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
  const accent = useAccent();

  // Ajout rapide : juste le titre, les détails se modifient ensuite.
  const [title, setTitle] = useState('');
  const [adding, setAdding] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  async function quickAdd(e: React.FormEvent) {
    e.preventDefault();
    const t = title.trim();
    if (!t || adding) return;
    setAdding(true);
    const { error } = await supabase.from('item').insert({ person_id: me.id, title: t });
    setAdding(false);
    if (error) return notifications.show({ color: 'red', message: errorMessage(error) });
    setTitle('');
    await refresh();
    inputRef.current?.focus();
  }

  const [toggling, setToggling] = useState<string | null>(null);
  async function toggleHidden(item: ListItem) {
    setToggling(item.id);
    const { error } = await supabase.from('item').update({ hidden: !item.hidden }).eq('id', item.id);
    setToggling(null);
    if (error) return notifications.show({ color: 'red', message: errorMessage(error) });
    notifications.show({
      message: item.hidden ? `« ${item.title} » est de nouveau visible.` : `« ${item.title} » est caché : les autres ne le voient plus.`,
    });
    await refresh();
  }

  return (
    <Stack gap="md" style={accent(me.color)}>
      <Stack gap={4}>
        <Title order={1}>Ma liste</Title>
        <Text c="dimmed" size="sm">
          Tout le monde voit ta liste, sauf ce que tu caches. Toi, tu ne verras jamais qui a réservé quoi,
          ni les idées des autres.
        </Text>
      </Stack>

      {online && (
        <form onSubmit={quickAdd}>
          <Group gap="xs" wrap="nowrap">
            <TextInput
              ref={inputRef}
              style={{ flex: 1 }}
              size="lg"
              placeholder="Ajouter un souhait…"
              aria-label="Nouveau souhait"
              enterKeyHint="done"
              value={title}
              onChange={(e) => setTitle(e.currentTarget.value)}
            />
            <ActionIcon type="submit" size={50} radius="md" aria-label="Ajouter" loading={adding} disabled={!title.trim()}>
              <IconPlus size={26} />
            </ActionIcon>
          </Group>
          <Text c="dimmed" size="xs" mt={6}>Lien, envie, catégorie… : touche « Modifier » sur le souhait.</Text>
        </form>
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
              <Card key={item.id} style={item.hidden ? { borderStyle: 'dashed' } : undefined}>
                <Stack gap="sm">
                  {item.hidden && (
                    <Badge variant="default" leftSection={<IconEyeOff size={14} />} tt="none" style={{ alignSelf: 'flex-start' }}>
                      Caché pour les autres
                    </Badge>
                  )}
                  <div style={item.hidden ? { opacity: 0.55 } : undefined}><ItemSummary item={item} /></div>
                  {item.url && (
                    <Anchor href={item.url} target="_blank" rel="noopener noreferrer" size="sm" c={colors.softText}>
                      Voir le lien ↗
                    </Anchor>
                  )}
                  {online && (
                    <Group grow gap="xs">
                      <Button variant="light" h={44} px={8} onClick={() => openDrawer(item)}>Modifier</Button>
                      <Button variant="default" h={44} px={8} loading={toggling === item.id} onClick={() => toggleHidden(item)}>
                        {item.hidden ? 'Afficher' : 'Cacher'}
                      </Button>
                      <Button variant="default" h={44} px={8} onClick={() => setRemoving(item)}>Retirer</Button>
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
        heading="Modifier le souhait"
      />
      <RemoveDrawer item={removing} onClose={() => setRemoving(null)} onRemoved={refresh} ownWish />
    </Stack>
  );
}
