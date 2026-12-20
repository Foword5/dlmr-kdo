import { Anchor } from '@mantine/core';
import { Link } from 'react-router-dom';
import { colors } from '../theme';

export default function BackLink({ to, label }: { to: string; label: string }) {
  return (
    <Anchor component={Link} to={to} fw={600} c={colors.softText} display="inline-block" py={10} mb={4}>
      ‹ {label}
    </Anchor>
  );
}
