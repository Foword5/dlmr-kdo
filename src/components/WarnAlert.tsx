import { Alert, type AlertProps } from '@mantine/core';
import { IconAlertTriangle } from '@tabler/icons-react';
import { colors } from '../theme';

/** Alerte orange : « modifié depuis ta réservation », « n'en veut plus ». */
export default function WarnAlert(props: AlertProps) {
  return (
    <Alert
      icon={<IconAlertTriangle size={20} />}
      radius="md"
      styles={{
        root: { backgroundColor: colors.warnBg, border: `1px solid ${colors.warnBorder}` },
        title: { color: colors.warnText, fontSize: 17 },
        message: { color: colors.warnText, fontSize: 15 },
        icon: { color: colors.warnText },
      }}
      {...props}
    />
  );
}
