import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { IntroScreen } from '@/components/intro-screen';
import { Brand } from '@/constants/theme';
import { BudgetProvider } from '@/context/budget-context';
import { CompareProvider } from '@/context/compare-context';
import { CountryProvider } from '@/context/country-context';
import { IntroDoneContext } from '@/context/intro-context';
import { useColorScheme } from '@/hooks/use-color-scheme';

// The root of the app. It wraps every screen in:
// - ThemeProvider: light/dark colours for navigation parts
// - CompareProvider: the list of cars picked to compare
// The Stack holds the tabs, plus the car picker that slides up on top of them.
export default function RootLayout() {
  const colorScheme = useColorScheme();
  // The arcade intro plays once each time the app starts, on top of everything.
  const [showIntro, setShowIntro] = useState(true);
  // On the web, play it only once per browser session, so people moving between pages don't see it again.
  useEffect(() => {
    // Runs after first render on purpose: the server-drawn page can't read sessionStorage.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (Platform.OS === 'web' && window.sessionStorage.getItem('introSeen')) setShowIntro(false);
  }, []);
  const finishIntro = () => {
    if (Platform.OS === 'web') window.sessionStorage.setItem('introSeen', '1');
    setShowIntro(false);
  };
  // On the web, pages are first drawn on the server (which can't know about dark mode),
  // so keep the navigation theme light there. Our own screens still switch to dark.
  const navTheme = colorScheme === 'dark' && Platform.OS !== 'web' ? DarkTheme : DefaultTheme;
  return (
    <ThemeProvider value={navTheme}>
      <IntroDoneContext value={!showIntro}>
      <CountryProvider>
      <BudgetProvider>
      <CompareProvider>
        <StatusBar style="light" />
        <Stack>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen
            name="pick-car"
            options={{
              presentation: 'modal',
              title: 'Add a car',
              headerStyle: { backgroundColor: Brand.primary },
              headerTintColor: Brand.onPrimary,
            }}
          />
        </Stack>
        {showIntro && <IntroScreen onDone={finishIntro} />}
      </CompareProvider>
      </BudgetProvider>
      </CountryProvider>
      </IntroDoneContext>
    </ThemeProvider>
  );
}
