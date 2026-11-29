import { useWindowDimensions, StyleSheet, Text, View } from 'react-native';

import { moveFor, neutralMove } from '@/logic/cat/moves';
import { exerciseInfo, muscleList, type MuscleId } from '@/logic/exerciseInfo';
import { Sheet } from '@/ui/Sheet';
import { borderWidth, fonts, useTheme } from '@/ui/theme';

import { CatCoach } from './CatCoach';
import { useCatColors } from './colors';
import { useReduceMotion } from './useReduceMotion';

/** Opens from an exercise name: the cat doing the move, and the muscles it works. */
export function ExerciseInfoSheet(props: { name: string; onClose: () => void }) {
  const theme = useTheme();
  const colors = useCatColors();
  const reduceMotion = useReduceMotion();
  const { width, height } = useWindowDimensions();
  const info = exerciseInfo(props.name);
  const move = moveFor(props.name);
  // The sheet keeps its title and the muscle list on screen on a short phone.
  const stageWidth = Math.min(width - 46, 360, (height * 0.55 * 400) / 444);
  return (
    <Sheet title={props.name} onClose={props.onClose}>
      <View style={[styles.stage, { borderColor: theme.border, backgroundColor: theme.surface }]}>
        <CatCoach
          move={move ?? neutralMove}
          main={move ? (info?.main ?? []) : []}
          helper={move ? (info?.helper ?? []) : []}
          width={stageWidth}
          animate={!reduceMotion}
        />
      </View>
      {move === null ? (
        <Text style={[styles.note, { color: theme.muted }]}>No animation for this one yet.</Text>
      ) : null}
      {info ? (
        <View style={styles.muscles}>
          <MuscleRow label="Main" muscles={info.main} background={colors.main} ink="#FFFFFF" />
          {info.helper.length > 0 ? (
            <MuscleRow label="Helper" muscles={info.helper} background={colors.helper} ink="#111111" />
          ) : null}
        </View>
      ) : null}
    </Sheet>
  );
}

function MuscleRow(props: { label: string; muscles: readonly MuscleId[]; background: string; ink: string }) {
  const theme = useTheme();
  return (
    <View style={styles.row} accessible accessibilityLabel={`${props.label} muscles: ${muscleList(props.muscles)}`}>
      <Text style={[styles.tag, { backgroundColor: props.background, color: props.ink, borderColor: theme.border }]}>
        {props.label}
      </Text>
      <Text style={[styles.list, { color: theme.ink }]}>{muscleList(props.muscles)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { alignSelf: 'center', borderWidth, overflow: 'hidden' },
  note: { fontFamily: fonts.bodyMedium, fontSize: 15, textAlign: 'center', marginTop: 12 },
  muscles: { gap: 10, marginTop: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  tag: {
    fontFamily: fonts.display,
    fontSize: 11,
    textTransform: 'uppercase',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderWidth: 2,
    overflow: 'hidden',
  },
  list: { flex: 1, fontFamily: fonts.bodySemiBold, fontSize: 16 },
});
