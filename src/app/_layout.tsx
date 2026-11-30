import { useEffect } from 'react';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider as RouterThemeProvider } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import * as SplashScreen from 'expo-splash-screen';
import { useFaroFonts } from '../ui/theme/fonts';
import { ThemeProvider, useTheme } from '../ui/theme/ThemeProvider';

void SplashScreen.preventAutoHideAsync();

function Navigation() {
  const { colors, scheme } = useTheme();
  return (
    <RouterThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }} />
    </RouterThemeProvider>
  );
}

export default function RootLayout() {
  const [loaded, error] = useFaroFonts();
  useEffect(() => {
    if (loaded || error) void SplashScreen.hideAsync();
  }, [loaded, error]);
  if (!loaded && !error) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider>
        <Navigation />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
