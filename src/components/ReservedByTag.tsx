import type { ReactNode } from 'react';
import { Text } from '@mantine/core';
import { useSession } from '../auth/SessionProvider';
import { useAccent } from '../lib/useAccent';

/** « Réservé par X » / « Tu l'as réservé », dans la couleur de la liste de celui qui a réservé. */
export default function ReservedByTag({ personId, meId, size = 'sm', children }: {
  personId: string; meId: string; size?: 'sm' | 'md'; children?: ReactNode;
}) {
  const { peopleById } = useSession();
  const accent = useAccent();
  const person = peopleById.get(personId);
  return (
    <Text
      size={size}
      fw={700}
      px={8}
      py={4}
      style={{
        ...accent(person?.color),
        background: 'var(--kdo-soft)',
        color: 'var(--kdo-soft-text)',
        borderRadius: 4,
        alignSelf: 'flex-start',
      }}
    >
      {personId === meId ? "Tu l'as réservé" : `Réservé par ${person?.display_name ?? 'quelqu’un'}`}
      {children}
    </Text>
  );
}
