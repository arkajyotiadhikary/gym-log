import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { TodayView } from '@/logic/today';
import type { DayId } from '@/logic/types';
import { Sheet } from '@/ui/Sheet';
import { fonts, useTheme } from '@/ui/theme';

/** Lists the active program's days. The day on screen carries a "Today" tag. */
export function DayPickerSheet(props: {
  title: string;
  days: TodayView['pickerDays'];
  onPick: (dayId: DayId) => void;
  onClose: () => void;
}) {
  const theme = useTheme();
  return (
    <Sheet visible title={props.title} onClose={props.onClose}>
      {props.days.map((day, index) => (
        <Pressable
          key={day.id}
          accessibilityRole="button"
          onPress={() => props.onPick(day.id)}
          style={[styles.day, index > 0 && { borderTopWidth: 1, borderTopColor: theme.line }]}>
          <Text style={[styles.name, { color: theme.ink }]}>{day.name}</Text>
          {day.isShown ? (
            <View style={[styles.tag, { backgroundColor: theme.accentSoft }]}>
              <Text style={[styles.tagText, { color: theme.accent }]}>Today</Text>
            </View>
          ) : null}
        </Pressable>
      ))}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  day: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 60,
    paddingHorizontal: 4,
  },
  name: { fontFamily: fonts.bodySemiBold, fontSize: 22 },
  tag: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999 },
  tagText: { fontFamily: fonts.bodySemiBold, fontSize: 14 },
});
