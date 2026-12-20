import type { ReactNode } from 'react';
import { Box, Card, Stack, Text, Title } from '@mantine/core';

/** Cadre des pages hors appli : connexion, mot de passe, « Qui êtes-vous ? ». */
export default function AuthCard({ title, subtitle, children }: { title: string; subtitle?: ReactNode; children: ReactNode }) {
  return (
    <Box maw={480} mx="auto" px={20} py={40}>
      <Stack gap="lg">
        <Stack gap={4}>
          <Text size="xl">🎁</Text>
          <Title order={1}>{title}</Title>
          {subtitle && <Text c="dimmed">{subtitle}</Text>}
        </Stack>
        <Card>{children}</Card>
      </Stack>
    </Box>
  );
}
