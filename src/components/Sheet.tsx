import type { ReactNode } from 'react';
import { Drawer, Modal, Text } from '@mantine/core';
import { useIsDesktop } from '../lib/useIsDesktop';

/**
 * Fenêtre d'ajout / modification : monte du bas sur téléphone,
 * fenêtre centrée de taille moyenne sur ordinateur.
 */
export default function Sheet({ opened, onClose, title, children }: {
  opened: boolean; onClose: () => void; title: ReactNode; children: ReactNode;
}) {
  const desktop = useIsDesktop();
  const common = {
    opened,
    onClose,
    title: <Text fw={700} size="lg">{title}</Text>,
    closeButtonProps: { 'aria-label': 'Fermer', size: 'lg' as const },
  };
  return desktop ? (
    <Modal {...common} centered size={500} radius={10}>
      {children}
    </Modal>
  ) : (
    <Drawer
      {...common}
      position="bottom"
      size="auto"
      styles={{ content: { borderTopLeftRadius: 10, borderTopRightRadius: 10, maxHeight: '92dvh' } }}
    >
      {children}
    </Drawer>
  );
}
