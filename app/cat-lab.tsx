/**
 * A page for drawing the cat coach, used to check the animations in the browser:
 *   /cat-lab                                  every exercise at its still picture
 *   /cat-lab?ex=Squat&ts=0,0.3,0.5,0.8        one exercise frozen at those loop times
 *   /cat-lab?ex=Squat                         one exercise playing
 *   /cat-lab?ex=Squat|Deadlift&ts=0.5         several exercises, names split by |
 *   add &theme=dark or &theme=light, and &w=300 to change the size of each cat.
 * Not linked from anywhere in the app.
 */
import { useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { moveFor, moves, neutralMove } from '@/logic/cat/moves';
import { builtInExercises, exerciseInfo } from '@/logic/exerciseInfo';
import { parseThemeMode } from '@/logic/themeMode';
import { CatCoach } from '@/ui/cat/CatCoach';
import { ThemeModeContext, useTheme } from '@/ui/theme';

export default function CatLab() {
  const params = useLocalSearchParams<{ ex?: string; ts?: string; theme?: string; w?: string }>();
  const mode = parseThemeMode(params.theme);
  return (
    <ThemeModeContext.Provider value={{ mode, setMode: () => {} }}>
      <Lab ex={params.ex} ts={params.ts} width={Number(params.w) || 260} />
    </ThemeModeContext.Provider>
  );
}

function Lab(props: { ex?: string; ts?: string; width: number }) {
  const theme = useTheme();
  const names = props.ex ? props.ex.split('|') : Object.keys(builtInExercises).sort();
  const times = props.ts ? props.ts.split(',').map(Number) : [undefined];
  return (
    <ScrollView style={{ backgroundColor: theme.ground }} contentContainerStyle={styles.grid}>
      {names.flatMap((name) => {
        const move = moveFor(name);
        const info = exerciseInfo(name);
        return times.map((t) => (
          <View key={`${name}${t}`} style={[styles.cell, { borderColor: theme.border, backgroundColor: theme.surface }]}>
            <CatCoach
              move={move ?? neutralMove}
              main={info?.main ?? []}
              helper={info?.helper ?? []}
              width={props.width}
              animate={props.ex !== undefined}
              t={t}
            />
            <Text style={[styles.label, { color: move ? theme.ink : theme.accent }]}>
              {name}
              {t === undefined ? '' : `  t=${t}`}
              {move ? '' : '  (no move yet)'}
            </Text>
          </View>
        ));
      })}
      <Text style={{ color: theme.muted, width: '100%' }}>{Object.keys(moves).length} of 39 exercises have a move.</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, padding: 8 },
  cell: { borderWidth: 2 },
  label: { fontSize: 12, padding: 4, fontWeight: '600' },
});
