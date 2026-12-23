import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Anchor, Button, Card, Center, Divider, Group, Loader, Stack, Text, Textarea, Title } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconExternalLink } from '@tabler/icons-react';
import { useMe, useSession } from '../auth/SessionProvider';
import { supabase } from '../lib/supabase';
import { commentsQuery, itemQuery } from '../lib/queries';
import { canEditItem, errorMessage, ideaLabel, reservationAlert, updatedLabel } from '../lib/gift';
import type { GiftComment, ItemWithReservation } from '../lib/types';
import BackLink from '../components/BackLink';
import ItemDrawer from '../components/ItemDrawer';
import PriorityBadge from '../components/PriorityBadge';
import RemoveDrawer from '../components/RemoveDrawer';
import WarnAlert from '../components/WarnAlert';
import PageColumns from '../components/PageColumns';
import { useMyReservations } from '../components/Layout';
import { useOnline } from '../lib/useOnline';
import { useAccent } from '../lib/useAccent';
import { colors } from '../theme';
import CategoryTitle from '../components/CategoryTitle';

const dateFmt = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

export default function ItemPage() {
  const me = useMe();
  const online = useOnline();
  const accent = useAccent();
  const { itemId } = useParams();
  const navigate = useNavigate();
  const { peopleById } = useSession();
  const { refreshReservations } = useMyReservations();
  const [item, setItem] = useState<ItemWithReservation | null | undefined>(undefined);
  const [comments, setComments] = useState<GiftComment[]>([]);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    if (!itemId) return;
    const [{ data: it }, { data: cs }] = await Promise.all([
      itemQuery(itemId),
      commentsQuery(itemId),
    ]);
    setItem((it as ItemWithReservation | null) ?? null);
    setComments((cs ?? []) as GiftComment[]);
  }, [itemId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function run(action: PromiseLike<{ error: unknown }>, success: string) {
    setBusy(true);
    const { error } = await action;
    setBusy(false);
    if (error) {
      notifications.show({ color: 'red', message: errorMessage(error) });
    } else {
      notifications.show({ message: success });
    }
    await Promise.all([load(), refreshReservations()]);
  }

  if (item === undefined) return <Center py="xl"><Loader /></Center>;

  if (item === null) {
    return (
      <Stack>
        <BackLink to="/listes" label="Les autres" />
        <Card><Text ta="center" c="dimmed">Ce cadeau n'existe plus.</Text></Card>
      </Stack>
    );
  }

  const owner = peopleById.get(item.person_id);
  const ownerName = owner?.display_name ?? 'La personne';
  const isMine = item.person_id === me.id;
  const canEdit = canEditItem(item, me.id);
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
    const { error } = await supabase.from('comment').insert({ item_id: item!.id, body: newComment.trim() });
    setSending(false);
    if (error) return notifications.show({ color: 'red', message: errorMessage(error) });
    setNewComment('');
    await load();
  }

  async function deleteComment(id: string) {
    const { error } = await supabase.from('comment').delete().eq('id', id);
    if (error) return notifications.show({ color: 'red', message: errorMessage(error) });
    await load();
  }

  const reserver = r ? peopleById.get(r.reserved_by) : undefined;

  /** Idée : vraie suppression, sans demander pourquoi (réservation et commentaires partent avec). */
  async function deleteIdea() {
    if (!item) return;
    setDeleting(true);
    const { data, error } = await supabase.from('item').delete().eq('id', item.id).select('id');
    setDeleting(false);
    if (error || !data?.length) {
      return notifications.show({ color: 'red', message: error ? errorMessage(error) : 'Suppression impossible.' });
    }
    notifications.show({ message: `« ${item.title} » a été supprimé.` });
    await refreshReservations();
    navigate(`/listes/${item.person_id}`, { replace: true });
  }

  const side = (
    <>
      <div>
        <BackLink to={isMine ? '/' : `/listes/${item.person_id}`} label={isMine ? 'Ma liste' : ownerName} />
        <Stack gap={6}>
          {item.category && <Text size="sm" fw={800} tt="uppercase" style={{ color: colors.primary, letterSpacing: 0.4 }}>{item.category}</Text>}
          <Title order={1} style={{ overflowWrap: 'anywhere' }}>{item.title}</Title>
          {item.priority && <Group><PriorityBadge priority={item.priority} /></Group>}
          <Text c="dimmed" size="sm">Mis à jour le {updatedLabel(item, true)}</Text>
        </Stack>
      </div>

      {online && alert === 'modified' && (
        <WarnAlert title="Modifié depuis ta réservation">
          <Stack gap={8}>
            <Button variant="white" color="dark" h={44} loading={busy} onClick={() => acknowledge('Parfait, c’est noté.')}>
              C'est bon
            </Button>
          </Stack>
        </WarnAlert>
      )}
      {online && item.status === 'unwanted' && reservedByMe && (
        <WarnAlert title={`${ownerName} n'en veut plus`}>
          <Stack gap={8}>
            <Button variant="white" color="dark" h={44} loading={busy} onClick={release}>Libérer ma réservation</Button>
            {alert === 'unwanted' && (
              <Button variant="subtle" color="dark" h={44} loading={busy} onClick={() => acknowledge('Tu gardes ta réservation.')}>
                Je le garde (déjà acheté)
              </Button>
            )}
          </Stack>
        </WarnAlert>
      )}

      {(item.description || item.url || isIdea) && <Card>
        <Stack gap="sm">
          {item.description && (
            <Text style={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{item.description}</Text>
          )}
          {item.url && (
            <Button
              component="a"
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              variant="light"
              h={48}
              rightSection={<IconExternalLink size={18} />}
            >
              Voir le lien
            </Button>
          )}
          {isIdea && (
            <Text size="sm" c="dimmed">
              💡 {ideaLabel(item, me.id, (id) => peopleById.get(id)?.display_name)}
            </Text>
          )}
        </Stack>
      </Card>}

      {online && canEdit && active && (confirmDelete ? (
        <Card>
          <Stack gap="sm">
            <Text fw={600}>Supprimer « {item.title} » ?</Text>
            {r && (
              <Text size="sm" c="dimmed">
                {reservedByMe ? 'Ta réservation' : `La réservation de ${reserver?.display_name ?? 'quelqu’un'}`} et les
                commentaires seront supprimés aussi.
              </Text>
            )}
            <Button h={48} color="red" loading={deleting} onClick={deleteIdea}>Oui, supprimer</Button>
            <Button h={44} variant="subtle" onClick={() => setConfirmDelete(false)}>Annuler</Button>
          </Stack>
        </Card>
      ) : (
        <Group grow gap="sm">
          <Button variant="light" h={48} onClick={() => setEditing(true)}>Modifier</Button>
          {isIdea ? (
            <Button variant="default" h={48} onClick={() => setConfirmDelete(true)}>Supprimer</Button>
          ) : (
            <Button variant="default" h={48} onClick={() => setRemoving(true)}>Retirer</Button>
          )}
        </Group>
      ))}

      {!isMine && (
        <>
          {online && active && !r && (
            <Button fullWidth h={52} loading={busy} onClick={reserve}>Je le réserve</Button>
          )}
          {active && r && reservedByMe && (
            <Card style={{ ...accent(me.color), background: colors.soft, borderColor: colors.soft }}>
              <Stack gap="sm">
                <Text fw={700} c={colors.softText}>Tu l'as réservé ✓</Text>
                {item.hidden && (
                  <Text size="sm" c={colors.softText}>Caché par {ownerName}.</Text>
                )}
                {online && <Button variant="default" h={44} loading={busy} onClick={release}>Annuler ma réservation</Button>}
              </Stack>
            </Card>
          )}
          {active && r && !reservedByMe && (
            <Card style={{ ...accent(reserver?.color), background: colors.soft, borderColor: colors.soft }}>
              <Text fw={700} c={colors.softText}>Réservé par {reserver?.display_name ?? 'quelqu’un'}</Text>
            </Card>
          )}

        </>
      )}
    </>
  );

  return (
    <div style={accent(owner?.color)}>
      {isMine ? (
        <Stack gap="md" maw={560}>{side}</Stack>
      ) : (
        <PageColumns side={side} sideWidth={420}>
          <Divider my="xs" hiddenFrom="md" />
          <Stack gap="sm">
            <CategoryTitle>Commentaires</CategoryTitle>
            {comments.map((c) => (
              <Card key={c.id} padding="sm">
                <Group justify="space-between" align="flex-start" wrap="nowrap">
                  <Stack gap={2} style={{ minWidth: 0 }}>
                    <Text size="sm" fw={700}>
                      {c.author_id === me.id ? 'Toi' : peopleById.get(c.author_id)?.display_name ?? 'Quelqu’un'}
                      <Text span c="dimmed" fw={400}> · {dateFmt.format(new Date(c.created_at))}</Text>
                    </Text>
                    <Text style={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{c.body}</Text>
                  </Stack>
                  {online && c.author_id === me.id && (
                    <Anchor component="button" type="button" size="sm" c="dimmed" onClick={() => deleteComment(c.id)}>
                      Supprimer
                    </Anchor>
                  )}
                </Group>
              </Card>
            ))}
            {online && (
              <>
              <Textarea
                placeholder="Écrire un commentaire…"
                autosize
                minRows={2}
                value={newComment}
                onChange={(e) => setNewComment(e.currentTarget.value)}
              />
              <Button h={48} variant="light" loading={sending} disabled={!newComment.trim()} onClick={sendComment}>
                Envoyer
              </Button>
              </>
            )}
          </Stack>
        </PageColumns>
      )}

      <ItemDrawer
        opened={editing}
        onClose={() => setEditing(false)}
        onSaved={load}
        personId={item.person_id}
        item={item}
        categories={[]}
        heading={isIdea ? "Modifier l'idée" : 'Modifier le souhait'}
      />
      <RemoveDrawer
        item={removing ? item : null}
        onClose={() => setRemoving(false)}
        onRemoved={load}
        ownWish={isMine}
        ownerName={ownerName}
      />
    </div>
  );
}
