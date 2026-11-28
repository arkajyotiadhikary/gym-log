import { StyleSheet, Text } from 'react-native';

import { PrimaryButton } from '@/ui/PrimaryButton';
import { Sheet } from '@/ui/Sheet';
import { fonts, useTheme } from '@/ui/theme';

/** Asks before something is removed. Closing the sheet is the way to say no. */
export function ConfirmSheet(props: {
  title: string;
  note: string;
  actionLabel: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const theme = useTheme();
  return (
    <Sheet visible title={props.title} onClose={props.onClose}>
      <Text style={[styles.note, { color: theme.muted }]}>{props.note}</Text>
      <PrimaryButton label={props.actionLabel} onPress={props.onConfirm} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  note: { fontFamily: fonts.body, fontSize: 17, marginBottom: 20 },
});
