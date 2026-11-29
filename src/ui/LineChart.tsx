import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';

import { chartPoints } from '@/logic/progress';
import { fonts, useTheme } from '@/ui/theme';

const HEIGHT = 180;
const PAD = 12;
/** Above this many points the dots would touch, so only the line and the last dot are drawn. */
const MAX_DOTS = 24;

/**
 * A line through the values, left to right, with the highest and lowest value named on the left
 * and a label under each end. One value shows as a single dot.
 */
export function LineChart(props: {
  values: readonly number[];
  formatValue: (value: number) => string;
  startLabel: string;
  endLabel: string;
  /** What a screen reader says in place of the drawing. */
  description: string;
}) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const { values } = props;
  if (values.length === 0) return null;

  const high = Math.max(...values);
  const low = Math.min(...values);
  const points = chartPoints(values, { width, height: HEIGHT, pad: PAD });
  const last = points[points.length - 1];

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={props.description}>
      <View style={styles.row}>
        <View style={[styles.scale, high === low && styles.scaleFlat]}>
          <Text style={[styles.scaleText, { color: theme.muted }]}>{props.formatValue(high)}</Text>
          {high === low ? null : (
            <Text style={[styles.scaleText, { color: theme.muted }]}>{props.formatValue(low)}</Text>
          )}
        </View>
        <View style={styles.plot} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
          {width === 0 ? null : (
            <Svg width={width} height={HEIGHT}>
              <Line x1={0} y1={PAD} x2={width} y2={PAD} stroke={theme.line} strokeWidth={1.5} strokeDasharray="6 5" />
              <Line x1={0} y1={HEIGHT - PAD} x2={width} y2={HEIGHT - PAD} stroke={theme.line} strokeWidth={1.5} strokeDasharray="6 5" />
              <Polyline
                points={points.map((p) => `${p.x},${p.y}`).join(' ')}
                fill="none"
                stroke={theme.accent}
                strokeWidth={4}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              {(points.length > MAX_DOTS ? [] : points.slice(0, -1)).map((p, index) => (
                <Circle key={index} cx={p.x} cy={p.y} r={4.5} fill={theme.surface} stroke={theme.accent} strokeWidth={3} />
              ))}
              {last === undefined ? null : (
                <Circle cx={last.x} cy={last.y} r={7} fill={theme.highlight} stroke={theme.border} strokeWidth={3} />
              )}
            </Svg>
          )}
        </View>
      </View>
      {/* A single dot sits in the middle, so its one label does too. */}
      <View style={[styles.ends, values.length === 1 && styles.endsSingle]}>
        {values.length === 1 ? null : (
          <Text style={[styles.endText, { color: theme.muted }]}>{props.startLabel}</Text>
        )}
        <Text style={[styles.endText, { color: theme.muted }]}>{props.endLabel}</Text>
      </View>
    </View>
  );
}

const SCALE_WIDTH = 48;

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  scale: { width: SCALE_WIDTH, height: HEIGHT, justifyContent: 'space-between', paddingVertical: PAD - 10 },
  scaleFlat: { justifyContent: 'center' },
  scaleText: { fontFamily: fonts.numBold, fontSize: 17, lineHeight: 20 },
  plot: { flex: 1, height: HEIGHT },
  ends: { flexDirection: 'row', justifyContent: 'space-between', marginLeft: SCALE_WIDTH, marginTop: 4 },
  endsSingle: { justifyContent: 'center' },
  endText: { fontFamily: fonts.body, fontSize: 14 },
});
