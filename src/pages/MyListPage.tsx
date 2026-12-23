import { useRef, useState } from 'react';
import { ActionIcon, Alert, Anchor, Button, Card, Center, Group, Loader, SimpleGrid, Stack, Text, TextInput, Title } from '@mantine/core';
import PageColumns from '../components/PageColumns';
import { notifications } from '@mantine/notifications';
import { IconEye, IconEyeOff, IconPlus } from '@tabler/icons-react';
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
import CategoryTitle from '../components/CategoryTitle';

export default function MyListPage() {
  const me = useMe();
  const online = useOnline();
  const { items, loading, error, refresh, categories } = useList(me.id);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editItem, setEditItem] = useState<ListItem | null>(null);
  const openDrawer = (item: ListItem | null) => { setEditItem(item); setDrawerOpen(true); };
  const [removing, setRemoving] = useState<ListItem | null>(null);
  const active = items.filter((i) => i.status === 'active');
  // Souhaits ajoutés pendant cette visite : affichés tout en haut (le plus récent d'abord),
  // ils reprennent leur place dans leur catégorie au prochain affichage de la page.
  const [justAdded, setJustAdded] = useState<string[]>([]);
  const recent = justAdded.map((id) => active.find((i) => i.id === id)).filter((i): i is ListItem => !!i);
  const others = active.filter((i) => !justAdded.includes(i.id));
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
    const { data, error } = await supabase.from('item').insert({ person_id: me.id, title: t }).select('id').single();
    setAdding(false);
    if (error) return notifications.show({ color: 'red', message: errorMessage(error) });
    setJustAdded((ids) => [data.id, ...ids]);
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

  const renderCard = (item: ListItem) => (
    <Card key={item.id} style={{ height: '100%', ...(item.hidden ? { borderStyle: 'dashed' } : {}) }}>
      <Stack gap="sm" h="100%">
        <Group wrap="nowrap" align="flex-start" gap="xs">
          <div style={{ flex: 1, minWidth: 0, opacity: item.hidden ? 0.55 : undefined }}>
            <ItemSummary item={item} showLink={false} />
          </div>
          {(online || item.hidden) && (
            <ActionIcon
              variant={item.hidden ? 'filled' : 'subtle'}
              color="gray"
              size={40}
              radius={20}
              mt={-6}
              mr={-6}
              disabled={!online}
              loading={toggling === item.id}
              aria-label={item.hidden ? 'Caché pour les autres — afficher' : 'Cacher pour les autres'}
              aria-pressed={item.hidden}
              title={item.hidden ? 'Caché pour les autres' : 'Cacher pour les autres'}
              onClick={() => toggleHidden(item)}
            >
              {item.hidden ? <IconEyeOff size={22} /> : <IconEye size={22} />}
            </ActionIcon>
          )}
        </Group>
        {item.url && (
          <Anchor href={item.url} target="_blank" rel="noopener noreferrer" size="sm" c={colors.softText}>
            Voir le lien ↗
          </Anchor>
        )}
        {online && (
          <Group grow gap="sm" mt="auto">
            <Button variant="light" h={44} onClick={() => openDrawer(item)}>Modifier</Button>
            <Button variant="default" h={44} onClick={() => setRemoving(item)}>Retirer</Button>
          </Group>
        )}
      </Stack>
    </Card>
  );

  return (
    <PageColumns style={accent(me.color)} side={<>
      <Title order={1}>Ma liste</Title>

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
        </form>
      )}
    </>}>
      {error && <Alert color="red">{error}</Alert>}
      {loading ? (
        <Center py="xl"><Loader /></Center>
      ) : active.length === 0 ? (
        <Card><Text c="dimmed" ta="center">Ta liste est vide.</Text></Card>
      ) : (<>
        {recent.length > 0 && (
          <Stack gap="sm">
            <CategoryTitle>Tout juste ajouté</CategoryTitle>
            <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
              {recent.map(renderCard)}
            </SimpleGrid>
          </Stack>
        )}
        {groupByCategory(others).map(([category, group]) => (
          <Stack key={category ?? ''} gap="sm">
            <CategoryTitle>{category ?? 'Sans catégorie'}</CategoryTitle>
            <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
            {group.map(renderCard)}
            </SimpleGrid>
          </Stack>
        ))}
      </>)}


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
    </PageColumns>
  );
}
