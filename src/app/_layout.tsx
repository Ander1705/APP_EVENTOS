import { Suspense, useEffect } from 'react';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider as RouterThemeProvider } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import * as SplashScreen from 'expo-splash-screen';
import { useFaroFonts } from '../ui/theme/fonts';
import { ThemeProvider, useTheme } from '../ui/theme/ThemeProvider';
import { DATABASE_NAME, migrate } from '../data/database';
import { useSettingsStore } from '../features/settings/store';

void SplashScreen.preventAutoHideAsync();

function Navigation() {
  const { colors, scheme } = useTheme();
  return (
    <RouterThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }} />
    </RouterThemeProvider>
  );
}

function AppTheme() {
  const db = useSQLiteContext();
  const themeMode = useSettingsStore((state) => state.themeMode);
  const load = useSettingsStore((state) => state.load);
  useEffect(() => {
    void load(db);
  }, [db, load]);
  return (
    <ThemeProvider mode={themeMode}>
      <Navigation />
    </ThemeProvider>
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
      <Suspense fallback={null}>
        <SQLiteProvider databaseName={DATABASE_NAME} onInit={migrate} useSuspense>
          <AppTheme />
        </SQLiteProvider>
      </Suspense>
    </GestureHandlerRootView>
  );
}
