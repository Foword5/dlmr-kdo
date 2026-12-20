import { useCallback, useEffect, useState } from 'react';
import { Anchor, Button, Card, Divider, Group, Stack, Text, Textarea } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconExternalLink } from '@tabler/icons-react';
import { useMe, useSession } from '../auth/SessionProvider';
import { supabase } from '../lib/supabase';
import { errorMessage, reservationAlert } from '../lib/gift';
import type { GiftComment, ItemWithReservation } from '../lib/types';
import ItemDrawer from './ItemDrawer';
import RemoveDrawer from './RemoveDrawer';
import WarnAlert from './WarnAlert';
import { useMyReservations } from './Layout';
import { colors } from '../theme';

const dateFmt = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

interface Props {
  item: ItemWithReservation;
  /** Recharger la liste après une action (réservation, modif, commentaire…). */
  onChanged: () => Promise<void> | void;
  categories: string[];
}

/** Détail déroulé d'un cadeau sur la liste de quelqu'un d'autre. */
export default function ItemDetails({ item, onChanged, categories }: Props) {
  const me = useMe();
  const { peopleById } = useSession();
  const { refreshReservations } = useMyReservations();
  const [comments, setComments] = useState<GiftComment[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [sending, setSending] = useState(false);

  const loadComments = useCallback(async () => {
    const { data } = await supabase.from('comment').select('*').eq('item_id', item.id).order('created_at');
    setComments((data ?? []) as GiftComment[]);
  }, [item.id]);

  useEffect(() => {
    void loadComments();
  }, [loadComments]);

  const refreshAll = () => Promise.all([onChanged(), refreshReservations(), loadComments()]);

  async function run(action: PromiseLike<{ error: unknown }>, success: string) {
    setBusy(true);
    const { error } = await action;
    setBusy(false);
    notifications.show(error ? { color: 'red', message: errorMessage(error) } : { message: success });
    await refreshAll();
  }

  const ownerName = peopleById.get(item.person_id)?.display_name ?? 'La personne';
  const isAuthor = item.created_by === me.id;
  const isIdea = item.created_by !== item.person_id;
  const r = item.reservation;
  const reservedByMe = r?.reserved_by === me.id;
  const alert = r && reservedByMe ? reservationAlert(item, r) : null;
  const active = item.status === 'active';

  const reserve = () =>
    run(supabase.from('reservation').insert({ item_id: item.id }), `Réservé ! ${ownerName} n'en saura rien.`);
  const release = () =>
    run(supabase.from('reservation').delete().eq('item_id', item.id), 'Réservation annulée.');
  const acknowledge = (msg: string) =>
    run(
      supabase.from('reservation').update({ acknowledged_at: new Date().toISOString() }).eq('item_id', item.id),
      msg,
    );

  async function sendComment() {
    if (!newComment.trim()) return;
    setSending(true);
    const { error } = await supabase.from('comment').insert({ item_id: item.id, body: newComment.trim() });
    setSending(false);
    if (error) return notifications.show({ color: 'red', message: errorMessage(error) });
    setNewComment('');
    await refreshAll();
  }

  async function deleteComment(id: string) {
    const { error } = await supabase.from('comment').delete().eq('id', id);
    if (error) return notifications.show({ color: 'red', message: errorMessage(error) });
    await refreshAll();
  }

  return (
    <Stack gap="sm" pt="sm">
      {alert === 'modified' && (
        <WarnAlert title="Modifié depuis ta réservation">
          <Stack gap={8}>
            <Text inherit>Relis le détail pour vérifier que ça te convient toujours.</Text>
            <Button variant="white" color="dark" h={44} loading={busy} onClick={() => acknowledge('Parfait, c’est noté.')}>
              C'est bon
            </Button>
          </Stack>
        </WarnAlert>
      )}
      {item.status === 'unwanted' && reservedByMe && (
        <WarnAlert title={`${ownerName} n'en veut plus`}>
          <Stack gap={8}>
            <Text inherit>Tu peux libérer ta réservation, ou la garder si tu l'as déjà acheté.</Text>
            <Button variant="white" color="dark" h={44} loading={busy} onClick={release}>Libérer ma réservation</Button>
            {alert === 'unwanted' && (
              <Button variant="subtle" color="dark" h={44} loading={busy} onClick={() => acknowledge('Tu gardes ta réservation.')}>
                Je le garde (déjà acheté)
              </Button>
            )}
          </Stack>
        </WarnAlert>
      )}

      {!item.description && <Text c="dimmed" size="sm">Pas de description.</Text>}
      {item.url && (
        <Button
          component="a"
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          variant="light"
          h={44}
          rightSection={<IconExternalLink size={18} />}
        >
          Voir le lien
        </Button>
      )}

      {active && !r && <Button fullWidth h={52} loading={busy} onClick={reserve}>Je le réserve</Button>}
      {active && r && reservedByMe && (
        <Button variant="default" h={44} loading={busy} onClick={release}>Annuler ma réservation</Button>
      )}

      {isAuthor && active && (
        <Group grow gap="sm">
          <Button variant="light" h={44} onClick={() => setEditing(true)}>Modifier</Button>
          <Button variant="default" h={44} onClick={() => setRemoving(true)}>Retirer</Button>
        </Group>
      )}

      <Divider my={4} />
      <Stack gap="xs">
        <Text fw={700}>
          Commentaires <Text span c="dimmed" fw={400} size="sm">· {ownerName} ne les voit pas</Text>
        </Text>
        {comments?.length === 0 && <Text c="dimmed" size="sm">Pas encore de commentaire.</Text>}
        {comments?.map((c) => (
          <Card key={c.id} padding="sm" style={{ backgroundColor: colors.bg }}>
            <Group justify="space-between" align="flex-start" wrap="nowrap">
              <Stack gap={2} style={{ minWidth: 0 }}>
                <Text size="sm" fw={700}>
                  {c.author_id === me.id ? 'Toi' : peopleById.get(c.author_id)?.display_name ?? 'Quelqu’un'}
                  <Text span c="dimmed" fw={400}> · {dateFmt.format(new Date(c.created_at))}</Text>
                </Text>
                <Text style={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{c.body}</Text>
              </Stack>
              {c.author_id === me.id && (
                <Anchor component="button" type="button" size="sm" c="dimmed" onClick={() => deleteComment(c.id)}>
                  Supprimer
                </Anchor>
              )}
            </Group>
          </Card>
        ))}
        <Textarea
          placeholder="Écrire un commentaire…"
          autosize
          minRows={1}
          value={newComment}
          onChange={(e) => setNewComment(e.currentTarget.value)}
        />
        {newComment.trim() && (
          <Button h={44} variant="light" loading={sending} onClick={sendComment}>Envoyer</Button>
        )}
      </Stack>

      <ItemDrawer
        opened={editing}
        onClose={() => setEditing(false)}
        onSaved={refreshAll}
        personId={item.person_id}
        item={item}
        categories={categories}
        heading={isIdea ? "Modifier l'idée" : 'Modifier le souhait'}
      />
      <RemoveDrawer
        item={removing ? item : null}
        onClose={() => setRemoving(false)}
        onRemoved={refreshAll}
        ownWish={false}
        ownerName={ownerName}
      />
    </Stack>
  );
}
