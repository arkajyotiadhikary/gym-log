import { Pressable, StyleSheet, Text, View } from 'react-native';

import { fonts, useTheme } from '@/ui/theme';

/** How much one tap on a weight stepper adds or takes away. */
export const WEIGHT_STEP_KG = 2.5;

/** A labelled number with a minus and a plus button. Numbers are never typed. */
export function Stepper(props: {
  label: string;
  value: string;
  unit?: string;
  lessLabel: string;
  moreLabel: string;
  canGoLower: boolean;
  onLess: () => void;
  onMore: () => void;
}) {
  const theme = useTheme();
  return (
    <View style={styles.stepper}>
      <Text style={[styles.label, { color: theme.muted }]}>{props.label}</Text>
      <View style={styles.controls}>
        <StepButton label={props.lessLabel} sign="−" disabled={!props.canGoLower} onPress={props.onLess} />
        <View style={styles.value}>
          <Text style={[styles.number, { color: theme.ink }]}>{props.value}</Text>
          {props.unit === undefined ? null : <Text style={[styles.unit, { color: theme.muted }]}>{props.unit}</Text>}
        </View>
        <StepButton label={props.moreLabel} sign="+" disabled={false} onPress={props.onMore} />
      </View>
    </View>
  );
}

function StepButton(props: { label: string; sign: string; disabled: boolean; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={props.label}
      accessibilityState={{ disabled: props.disabled }}
      disabled={props.disabled}
      onPress={props.onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: theme.ground, opacity: props.disabled ? 0.4 : pressed ? 0.7 : 1 },
      ]}>
      <Text style={[styles.sign, { color: theme.ink }]}>{props.sign}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  stepper: { marginBottom: 14 },
  label: { fontFamily: fonts.body, fontSize: 15, marginBottom: 6 },
  controls: { flexDirection: 'row', alignItems: 'center' },
  button: { width: 64, height: 64, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  sign: { fontFamily: fonts.bodyMedium, fontSize: 30, lineHeight: 34 },
  value: { flex: 1, flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center' },
  number: { fontFamily: fonts.numSemiBold, fontSize: 44, lineHeight: 46 },
  unit: { fontFamily: fonts.bodyMedium, fontSize: 18, marginLeft: 4 },
});
