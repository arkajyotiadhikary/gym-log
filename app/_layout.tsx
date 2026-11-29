import { Barlow_400Regular, Barlow_500Medium, Barlow_600SemiBold } from '@expo-google-fonts/barlow';
import {
  BarlowCondensed_500Medium,
  BarlowCondensed_600SemiBold,
  BarlowCondensed_700Bold,
} from '@expo-google-fonts/barlow-condensed';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { DatabaseProvider } from '@/db/database';
import { useTheme } from '@/ui/theme';
import { ThemeModeProvider } from '@/ui/ThemeModeProvider';

/** Loads fonts and the saved theme choice, opens the database, then shows the app. */
export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Barlow_400Regular,
    Barlow_500Medium,
    Barlow_600SemiBold,
    BarlowCondensed_500Medium,
    BarlowCondensed_600SemiBold,
    BarlowCondensed_700Bold,
    // English letters only, cut from the full font to keep the app small. See assets/fonts/README.md.
    DelaGothicOne: require('../assets/fonts/DelaGothicOne-Latin.ttf'),
  });
  // A failed font load falls back to the system font; the app must still open.
  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <ThemeModeProvider>
        <App />
      </ThemeModeProvider>
    </SafeAreaProvider>
  );
}

/** Inside ThemeModeProvider, so it gets the colours from the Settings choice. */
function App() {
  const theme = useTheme();
  return (
    <>
      <StatusBar style={theme.statusBar} />
      <DatabaseProvider>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.ground } }} />
      </DatabaseProvider>
    </>
  );
}
