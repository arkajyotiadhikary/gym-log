import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { THEME_MODES, type ThemeMode } from '@/logic/themeMode';
import { Banner, Box, DashedRule, SectionHeading, StatusBarCover } from '@/ui/flyer';
import { IconButton } from '@/ui/IconButton';
import { BackIcon, CheckIcon } from '@/ui/icons';
import { borderWidth, darkTheme, fonts, lightTheme, useTheme, useThemeMode, type Theme } from '@/ui/theme';

const CHOICES: Record<ThemeMode, { label: string; note: string }> = {
  system: { label: 'Match phone', note: 'Light or dark, the same as your phone.' },
  light: { label: 'Light', note: 'Cream paper, black lines.' },
  dark: { label: 'Dark', note: 'Night print, yellow lines.' },
};

export function SettingsScreen() {
  const theme = useTheme();
  const { mode, setMode } = useThemeMode();
  const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <View style={[styles.screen, { backgroundColor: theme.ground }]}>
      <ScrollView>
        <Banner
          title="Settings"
          titleSize={44}
          above={
            <View style={styles.back}>
              <IconButton label="Back" onPress={leave}>
                <BackIcon size={28} color={theme.highlight} />
              </IconButton>
            </View>
          }
        />
        <View style={styles.content}>
          <SectionHeading>Theme</SectionHeading>
          <Box innerStyle={styles.list}>
            <View role="radiogroup">
              {THEME_MODES.map((choice, index) => (
                <View key={choice}>
                  {index === 0 ? null : <DashedRule />}
                  <Choice
                    mode={choice}
                    selected={mode === choice}
                    onPress={() => setMode(choice)}
                  />
                </View>
              ))}
            </View>
          </Box>
        </View>
      </ScrollView>
      <StatusBarCover color={theme.accent} />
    </View>
  );
}

/** One theme row: its name, a line about it, a small colour sample and a round check. */
function Choice(props: { mode: ThemeMode; selected: boolean; onPress: () => void }) {
  const theme = useTheme();
  const { label, note } = CHOICES[props.mode];
  return (
    <Pressable
      accessibilityRole="radio"
      aria-checked={props.selected}
      accessibilityLabel={`${label}. ${note}`}
      onPress={props.onPress}
      style={({ pressed }) => [styles.row, { opacity: pressed ? 0.7 : 1 }]}>
      <Sample mode={props.mode} />
      <View style={styles.text}>
        <Text style={[styles.label, { color: theme.ink }]}>{label}</Text>
        <Text style={[styles.note, { color: theme.muted }]}>{note}</Text>
      </View>
      <View
        style={[
          styles.radio,
          { borderColor: theme.border, backgroundColor: props.selected ? theme.accent : 'transparent' },
        ]}>
        {props.selected ? <CheckIcon size={20} color={theme.accentInk} /> : null}
      </View>
    </Pressable>
  );
}

/** A tiny flyer in the theme's colours. "Match phone" shows light and dark side by side. */
function Sample(props: { mode: ThemeMode }) {
  const theme = useTheme();
  const half = (t: Theme) => (
    <View style={[styles.sampleHalf, { backgroundColor: t.ground }]}>
      <View style={[styles.sampleBar, { backgroundColor: t.accent }]} />
      <View style={[styles.sampleCard, { backgroundColor: t.surface, borderColor: t.border }]} />
    </View>
  );
  return (
    <View style={[styles.sample, { borderColor: theme.border }]}>
      {props.mode === 'dark' ? half(darkTheme) : half(lightTheme)}
      {props.mode === 'system' ? half(darkTheme) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  back: { marginLeft: -12, marginTop: -8 },
  content: { width: '100%', maxWidth: 480, alignSelf: 'center', paddingHorizontal: 12, paddingTop: 20, paddingBottom: 32 },
  list: { paddingHorizontal: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 76, paddingVertical: 12 },
  text: { flex: 1 },
  label: { fontFamily: fonts.display, fontSize: 18, textTransform: 'uppercase' },
  note: { fontFamily: fonts.body, fontSize: 14, marginTop: 2 },
  radio: { width: 32, height: 32, borderRadius: 16, borderWidth, alignItems: 'center', justifyContent: 'center' },
  sample: { width: 44, height: 52, borderWidth: 2, flexDirection: 'row', overflow: 'hidden' },
  sampleHalf: { flex: 1 },
  sampleBar: { height: 14 },
  sampleCard: { marginHorizontal: 4, marginTop: 6, height: 20, borderWidth: 1.5 },
});
