import { Avatar, type AvatarProps } from '@mantine/core';
import { avatarUrl } from '../lib/avatars';
import { initials } from '../lib/gift';
import type { Person } from '../lib/types';
import { colors } from '../theme';

export default function PersonAvatar({ person, ...props }: { person: Person } & AvatarProps) {
  return (
    <Avatar
      src={person.avatar ? avatarUrl(person.avatar) : null}
      alt={person.display_name}
      radius="md"
      styles={{ placeholder: { backgroundColor: colors.soft, color: colors.softText, fontWeight: 700 } }}
      {...props}
    >
      {initials(person.display_name)}
    </Avatar>
  );
}
