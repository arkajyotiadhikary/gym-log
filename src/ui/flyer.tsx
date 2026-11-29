/**
 * The building blocks of the flyer look: boxes with a hard shadow, outlined poster type,
 * starbursts, ribbons, halftone dots and stripes. See docs/2026-11-28-japanese-redesign/flyer-mockup.html.
 */
import { useId, useState, type ReactNode } from 'react';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, Pattern, Polygon, Rect } from 'react-native-svg';

import { posterSize } from '@/logic/posterSize';
import { GearIcon } from '@/ui/icons';
import { borderWidth, fonts, minTouch, shadowOffset, useTheme } from '@/ui/theme';

/** Hidden from screen readers: decoration only. Works on iOS, Android and the web. */
const hidden = { 'aria-hidden': true } as const;

/** A box with a thick border and a hard shadow down and to the right. */
export function Box(props: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  innerStyle?: StyleProp<ViewStyle>;
  shadow?: boolean;
}) {
  const theme = useTheme();
  const shadow = props.shadow !== false;
  return (
    <View style={[shadow && styles.shadowRoom, props.style]}>
      {shadow ? <View style={[styles.shadow, { backgroundColor: theme.shadow }]} /> : null}
      <View style={[styles.box, { borderColor: theme.border, backgroundColor: theme.surface }, props.innerStyle]}>
        {props.children}
      </View>
    </View>
  );
}

/**
 * Big display type with a thick outline and a hard drop shadow. React Native has no text stroke,
 * so the outline is eight copies of the text, nudged in each direction, under the real one.
 */
export function PosterText(props: {
  children: string;
  size: number;
  color: string;
  outline: string;
  shadow: string;
  stroke?: number;
  style?: StyleProp<TextStyle>;
  header?: boolean;
}) {
  const stroke = props.stroke ?? Math.max(2, Math.round(props.size / 20));
  const drop = Math.round(stroke * 1.7);
  const type: TextStyle = { fontFamily: fonts.display, fontSize: props.size, lineHeight: Math.round(props.size * 1.12) };
  const copy = (dx: number, dy: number, color: string, key: string) => (
    <Text key={key} {...hidden} selectable={false} style={[type, props.style, styles.copy, { left: dx, right: -dx, top: dy, color }]}>
      {props.children}
    </Text>
  );
  const ring: [number, number][] = [
    [-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1],
  ];
  return (
    <View>
      {copy(drop, drop, props.shadow, 'drop')}
      {ring.map(([x, y]) => copy(drop + x * stroke, drop + y * stroke, props.shadow, `d${x}${y}`))}
      {ring.map(([x, y]) => copy(x * stroke, y * stroke, props.outline, `o${x}${y}`))}
      <Text accessibilityRole={props.header ? 'header' : undefined} style={[type, props.style, { color: props.color }]}>
        {props.children}
      </Text>
    </View>
  );
}

/** Points of a spiky star in a size × size square. */
function burstPoints(size: number, spikes: number): string {
  const c = size / 2;
  const points: string[] = [];
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? c : c * 0.78;
    const a = (Math.PI * i) / spikes - Math.PI / 2;
    points.push(`${(c + r * Math.cos(a)).toFixed(1)},${(c + r * Math.sin(a)).toFixed(1)}`);
  }
  return points.join(' ');
}

/** A starburst that shouts one fact, such as "+2.5 kg". */
export function Burst(props: { size: number; color: string; rotate?: number; children: ReactNode; label: string }) {
  return (
    <View
      accessible
      accessibilityLabel={props.label}
      style={{ width: props.size, height: props.size, transform: [{ rotate: `${props.rotate ?? 10}deg` }] }}>
      <Svg width={props.size} height={props.size} style={StyleSheet.absoluteFill}>
        <Polygon points={burstPoints(props.size, 14)} fill={props.color} />
      </Svg>
      <View style={styles.burstInner}>{props.children}</View>
    </View>
  );
}

/** A red tag with a notched tail, for a set that beat last time. */
export function Ribbon(props: { label: string }) {
  const theme = useTheme();
  return (
    <View style={styles.ribbon}>
      <View style={[styles.ribbonBody, { backgroundColor: theme.accent }]}>
        <Text style={[styles.ribbonText, { color: theme.accentInk }]}>{props.label}</Text>
      </View>
      <Svg width={9} height={26}>
        <Polygon points="0,0 9,0 3,13 9,26 0,26" fill={theme.accent} />
      </Svg>
    </View>
  );
}

/** An id safe to use inside url(#…): one per drawing, so two patterns never share a name on the web. */
function usePatternId(name: string): string {
  return name + useId().replace(/[^a-zA-Z0-9]/g, '');
}

/** Halftone dots over the whole parent. The parent needs overflow hidden. */
export function Dots(props: { color: string; gap?: number; radius?: number }) {
  const gap = props.gap ?? 8;
  const id = usePatternId('dots');
  return (
    <View {...hidden} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width="100%" height="100%">
      <Defs>
        <Pattern id={id} width={gap} height={gap} patternUnits="userSpaceOnUse">
          <Circle cx={gap / 2} cy={gap / 2} r={props.radius ?? 1.5} fill={props.color} />
        </Pattern>
      </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

/** Diagonal stripes over the whole parent. The parent needs overflow hidden. */
export function Stripes(props: { color: string; width?: number }) {
  const w = props.width ?? 8;
  const id = usePatternId('stripes');
  return (
    <View {...hidden} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width="100%" height="100%">
      <Defs>
        <Pattern id={id} width={w * 2} height={w * 2} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <Rect width={w} height={w * 2} fill={props.color} />
        </Pattern>
      </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

/** A dashed rule between rows. Drawn, because a dashed top border alone does not show on iOS. */
export function DashedRule() {
  const theme = useTheme();
  return (
    <View {...hidden} style={styles.dashes}>
      {Array.from({ length: 60 }, (_, i) => (
        <View key={i} style={[styles.dash, { backgroundColor: theme.line }]} />
      ))}
    </View>
  );
}

/** A heading in display type followed by a striped rule. */
export function SectionHeading(props: { children: string }) {
  const theme = useTheme();
  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={[styles.sectionText, { color: theme.ink }]}>
        {props.children}
      </Text>
      <View style={styles.sectionRule}>
        <Stripes color={theme.accent} width={4} />
      </View>
    </View>
  );
}

/**
 * The red banner at the top of a screen: halftone dots, an outlined yellow title, and whatever
 * the screen adds above and below it. It reaches up under the status bar.
 */
export function Banner(props: {
  title: string;
  above?: ReactNode;
  below?: ReactNode;
  /** Sits in the bottom right corner, such as a starburst. */
  corner?: ReactNode;
  titleSize?: number;
  /** Shows the settings button in the top right. */
  settings?: boolean;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [width, setWidth] = useState(0);
  return (
    <View style={[styles.banner, { backgroundColor: theme.accent, paddingTop: insets.top + 12 }]}>
      <Dots color="rgba(255,255,255,0.22)" />
      <View style={styles.bannerInner}>
        {props.settings === true ? (
          <View style={styles.bannerTop}>
            <View style={styles.bannerTopLeft}>{props.above}</View>
            <SettingsButton />
          </View>
        ) : (
          props.above
        )}
        <View
          onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
          style={[styles.bannerTitle, props.corner === undefined ? null : styles.bannerTitleRoom]}>
          <PosterText
            header
            size={posterSize(props.title, props.titleSize ?? 52, width - POSTER_ROOM)}
            color={theme.highlight}
            outline="#111111"
            shadow="#111111"
            style={styles.upper}>
            {props.title}
          </PosterText>
        </View>
        {props.below}
      </View>
      {props.corner === undefined ? null : <View style={styles.bannerCorner}>{props.corner}</View>}
    </View>
  );
}

/**
 * A solid strip behind the status bar, for screens whose banner scrolls away. Without it the
 * screen's content slides under the clock and battery icons. Put it after the ScrollView.
 */
export function StatusBarCover(props: { color: string }) {
  const insets = useSafeAreaInsets();
  return <View {...hidden} pointerEvents="none" style={[styles.statusBarCover, { height: insets.top, backgroundColor: props.color }]} />;
}

/** A yellow square with a gear, a black border and a hard shadow. Opens Settings. */
export function SettingsButton() {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Settings"
      hitSlop={4}
      onPress={() => router.push('/settings')}
      style={styles.settings}>
      {({ pressed }) => (
        <>
          <View style={styles.settingsShadow} />
          <View
            style={[
              styles.settingsFace,
              { backgroundColor: theme.highlight, transform: [{ translateX: pressed ? 3 : 0 }, { translateY: pressed ? 3 : 0 }] },
            ]}>
            <GearIcon size={28} color="#111111" />
          </View>
        </>
      )}
    </Pressable>
  );
}

/** Room the outline and drop shadow of a poster title take past its letters. */
export const POSTER_ROOM = 12;

/** A small solid label, such as "DAY 1 OF 3". */
export function Chip(props: { label: string; color: string; ink: string }) {
  return (
    <View style={[styles.chip, { backgroundColor: props.color }]}>
      <Text style={[styles.chipText, { color: props.ink }]}>{props.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  shadowRoom: { marginRight: shadowOffset, marginBottom: shadowOffset },
  shadow: { position: 'absolute', top: shadowOffset, left: shadowOffset, right: -shadowOffset, bottom: -shadowOffset },
  box: { borderWidth, overflow: 'hidden' },
  copy: { position: 'absolute' },
  upper: { textTransform: 'uppercase' },
  burstInner: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  ribbon: { flexDirection: 'row', alignSelf: 'center', marginLeft: 8 },
  ribbonBody: { height: 26, justifyContent: 'center', paddingLeft: 8, paddingRight: 4 },
  ribbonText: { fontFamily: fonts.display, fontSize: 12, letterSpacing: 0.4, textTransform: 'uppercase' },
  dashes: { flexDirection: 'row', overflow: 'hidden', height: 2, gap: 5 },
  dash: { width: 7, height: 2 },
  section: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8, marginBottom: 12 },
  sectionText: { fontFamily: fonts.display, fontSize: 18, textTransform: 'uppercase' },
  sectionRule: { flex: 1, height: 8, overflow: 'hidden' },
  banner: { overflow: 'hidden', paddingBottom: 16 },
  bannerInner: { width: '100%', maxWidth: 480, alignSelf: 'center', paddingHorizontal: 20 },
  bannerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: minTouch },
  bannerTopLeft: { flexShrink: 1 },
  bannerTitle: { marginTop: 8, marginBottom: 4 },
  bannerTitleRoom: { marginRight: 96 },
  bannerCorner: { position: 'absolute', right: 12, bottom: 10 },
  settings: { width: 47, height: 47 },
  settingsShadow: { position: 'absolute', top: 3, left: 3, width: 44, height: 44, backgroundColor: '#111111' },
  settingsFace: { width: 44, height: 44, borderWidth, borderColor: '#111111', alignItems: 'center', justifyContent: 'center' },
  statusBarCover: { position: 'absolute', top: 0, left: 0, right: 0 },
  chip: { paddingHorizontal: 8, paddingVertical: 2 },
  chipText: { fontFamily: fonts.bodySemiBold, fontSize: 12, letterSpacing: 1, textTransform: 'uppercase' },
});
