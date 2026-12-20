import { useEffect, useState } from 'react';
import { Autocomplete, Button, Drawer, Stack, Text, Textarea, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import { supabase } from '../lib/supabase';
import { errorMessage, isValidUrl, normalizeUrl, PRIORITIES } from '../lib/gift';
import type { Item, Priority } from '../lib/types';

interface Props {
  opened: boolean;
  onClose: () => void;
  onSaved: () => void;
  /** Liste sur laquelle on ajoute le cadeau. */
  personId: string;
  /** Cadeau à modifier ; absent = ajout. */
  item?: Item | null;
  /** Catégories déjà visibles sur cette liste (suggestions). */
  categories: string[];
  /** Titre du panneau, ex. « Ajouter un souhait ». */
  heading: string;
}

interface FormValues {
  title: string;
  category: string;
  description: string;
  url: string;
  priority: Priority | null;
}

export default function ItemDrawer({ opened, onClose, onSaved, personId, item, categories, heading }: Props) {
  const [saving, setSaving] = useState(false);
  const form = useForm<FormValues>({
    initialValues: { title: '', category: '', description: '', url: '', priority: null },
    validate: {
      title: (v) => (v.trim() ? null : 'Donne au moins un nom au cadeau.'),
      url: (v) => {
        const u = normalizeUrl(v);
        return !u || isValidUrl(u) ? null : "Ce lien n'a pas l'air valide.";
      },
    },
  });

  useEffect(() => {
    if (!opened) return;
    form.setValues({
      title: item?.title ?? '',
      category: item?.category ?? '',
      description: item?.description ?? '',
      url: item?.url ?? '',
      priority: item?.priority ?? null,
    });
    form.resetDirty();
    form.clearErrors();
  }, [opened, item]);

  async function submit(values: FormValues) {
    setSaving(true);
    const fields = {
      title: values.title.trim(),
      category: values.category.trim() || null,
      description: values.description.trim() || null,
      url: normalizeUrl(values.url),
      priority: values.priority,
    };
    const { error } = item
      ? await supabase.from('item').update(fields).eq('id', item.id)
      : await supabase.from('item').insert({ ...fields, person_id: personId });
    setSaving(false);
    if (error) {
      notifications.show({ color: 'red', message: errorMessage(error) });
      return;
    }
    notifications.show({ message: item ? 'Modifications enregistrées.' : 'Cadeau ajouté !' });
    onSaved();
    onClose();
  }

  return (
    <Drawer
      opened={opened}
      onClose={onClose}
      position="bottom"
      size="auto"
      title={<Text fw={700} size="lg">{heading}</Text>}
      closeButtonProps={{ 'aria-label': 'Fermer', size: 'lg' }}
      styles={{ content: { borderTopLeftRadius: 10, borderTopRightRadius: 10, maxHeight: '92dvh' } }}
    >
      <form onSubmit={form.onSubmit(submit)}>
        <Stack gap="md" maw={480} mx="auto" pb="md">
          <TextInput label="Nom du cadeau" withAsterisk placeholder="Ex. : un livre de cuisine" {...form.getInputProps('title')} />
          <Autocomplete
            label="Catégorie"
            placeholder="Ex. : Livres, Cuisine…"
            data={categories}
            {...form.getInputProps('category')}
          />
          <Textarea label="Description" placeholder="Taille, couleur, modèle…" autosize minRows={2} {...form.getInputProps('description')} />
          <TextInput label="Lien" placeholder="https://…" inputMode="url" {...form.getInputProps('url')} />
          <Stack gap={8}>
            <Text fw={500} size="md">Envie</Text>
            {([1, 2, 3] as Priority[]).map((p) => {
              const selected = form.values.priority === p;
              return (
                <Button
                  key={p}
                  variant={selected ? 'filled' : 'default'}
                  color={PRIORITIES[p].color}
                  fullWidth
                  h={48}
                  justify="flex-start"
                  onClick={() => form.setFieldValue('priority', selected ? null : p)}
                  aria-pressed={selected}
                >
                  {PRIORITIES[p].label}
                </Button>
              );
            })}
          </Stack>
          <Button type="submit" fullWidth h={52} loading={saving}>
            {item ? 'Enregistrer' : 'Ajouter'}
          </Button>
        </Stack>
      </form>
    </Drawer>
  );
}
