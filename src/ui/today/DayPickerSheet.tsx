import { Fragment } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import type { TodayView } from '@/logic/today';
import type { DayId } from '@/logic/types';
import { Chip, DashedRule } from '@/ui/flyer';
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
    <Sheet title={props.title} onClose={props.onClose}>
      {props.days.map((day, index) => (
        <Fragment key={day.id}>
          {index > 0 ? <DashedRule /> : null}
          <Pressable accessibilityRole="button" onPress={() => props.onPick(day.id)} style={styles.day}>
            <Text style={[styles.name, { color: theme.ink }]}>{day.name}</Text>
            {day.isShown ? <Chip label="Today" color={theme.accent} ink={theme.accentInk} /> : null}
          </Pressable>
        </Fragment>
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
  name: { fontFamily: fonts.display, fontSize: 20, textTransform: 'uppercase', flexShrink: 1 },
});
