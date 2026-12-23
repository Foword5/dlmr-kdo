import { Avatar, type AvatarProps } from '@mantine/core';
import { avatarUrl } from '../lib/avatars';
import { initials } from '../lib/gift';
import type { Person } from '../lib/types';
import { colors } from '../theme';
import { useAccent } from '../lib/useAccent';

/** Image de la personne, ou ses initiales sur un fond à la couleur de sa liste. */
export default function PersonAvatar({ person, style, ...props }: { person: Person } & AvatarProps) {
  const accent = useAccent();
  return (
    <Avatar
      src={person.avatar ? avatarUrl(person.avatar) : null}
      alt={person.display_name}
      radius="md"
      style={{ ...accent(person.color), ...(style as object) }}
      styles={{ placeholder: { backgroundColor: colors.soft, color: colors.softText, fontWeight: 700 } }}
      {...props}
    >
      {initials(person.display_name)}
    </Avatar>
  );
}
