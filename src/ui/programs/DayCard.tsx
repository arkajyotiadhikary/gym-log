import { StyleSheet, TextInput, View } from 'react-native';

import type { DayDraft } from '@/logic/programDraft';
import { IconButton } from '@/ui/IconButton';
import { ArrowDownIcon, ArrowUpIcon, CloseIcon } from '@/ui/icons';
import { fonts, minTouch, useTheme } from '@/ui/theme';

/** One day of a program in the editor: its name, and buttons to move or remove it. */
export function DayCard(props: {
  day: DayDraft;
  /** Shown while the name is empty; it is also the name the day gets on save. */
  placeholder: string;
  isFirst: boolean;
  isLast: boolean;
  onRename: (name: string) => void;
  onMove: (by: -1 | 1) => void;
  onRemove: () => void;
}) {
  const theme = useTheme();
  const name = props.day.name.trim() === '' ? props.placeholder : props.day.name;
  return (
    <View style={[styles.card, { backgroundColor: theme.surface }]}>
      <View style={styles.top}>
        <TextInput
          accessibilityLabel={`Name of ${name}`}
          value={props.day.name}
          onChangeText={props.onRename}
          placeholder={props.placeholder}
          placeholderTextColor={theme.muted}
          style={[styles.name, { color: theme.ink }]}
        />
        <IconButton label={`Move ${name} up`} disabled={props.isFirst} onPress={() => props.onMove(-1)}>
          <ArrowUpIcon size={22} color={theme.muted} />
        </IconButton>
        <IconButton label={`Move ${name} down`} disabled={props.isLast} onPress={() => props.onMove(1)}>
          <ArrowDownIcon size={22} color={theme.muted} />
        </IconButton>
        <IconButton label={`Remove ${name}`} onPress={props.onRemove}>
          <CloseIcon size={22} color={theme.muted} />
        </IconButton>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 14, marginBottom: 12, paddingLeft: 16, paddingRight: 4 },
  top: { flexDirection: 'row', alignItems: 'center', minHeight: 60 },
  name: { flex: 1, minWidth: 0, fontFamily: fonts.bodySemiBold, fontSize: 20, minHeight: minTouch },
});
