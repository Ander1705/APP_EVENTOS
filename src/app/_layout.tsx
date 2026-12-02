import { Suspense, useEffect } from 'react';
import {
  DarkTheme,
  DefaultTheme,
  router,
  type Href,
  Stack,
  ThemeProvider as RouterThemeProvider,
} from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import * as SplashScreen from 'expo-splash-screen';
import { useFaroFonts } from '../ui/theme/fonts';
import { ThemeProvider, useTheme } from '../ui/theme/ThemeProvider';
import { DATABASE_NAME, migrate } from '../data/database';
import { useSettingsStore } from '../features/settings/store';
import { AppState, Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import {
  applyNativeAlarmActions,
  requestReminderSync,
  respondToNotification,
} from '../features/reminders';
import { registerDailyRefresh } from '../features/reminders/backgroundTask';
import { setupNotifications, showQuickAdd } from '../services/notifications';
import { useLastNotificationResponse } from '../services/useLastNotificationResponse';
import { useTasksStore } from '../features/tasks/store';
import { TaskAlarms } from '../../modules/task-alarms';
import { listPhotoUris } from '../data/attachments';
import { getPreferences } from '../data/preferences';
import { deleteOrphanPhotos } from '../services/photos';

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
  const loadPreferences = useSettingsStore((state) => state.loadPreferences);
  useEffect(() => {
    void load(db);
    void loadPreferences(db);
    // Las fotos de tareas eliminadas quedan sin dueño: se limpian al abrir la app.
    listPhotoUris(db)
      .then(deleteOrphanPhotos)
      .catch(() => {});
  }, [db, load, loadPreferences]);
  return (
    <ThemeProvider mode={themeMode}>
      <ReminderBridge />
      <Navigation />
    </ThemeProvider>
  );
}

function ReminderBridge() {
  const db = useSQLiteContext();
  const loadNotificationPermission = useSettingsStore((state) => state.loadNotificationPermission);
  const response = useLastNotificationResponse();
  const refreshHealth = useSettingsStore((state) => state.refreshHealth);
  useEffect(() => {
    const applyActionsAndRefresh = async () => {
      const count = await applyNativeAlarmActions(db);
      if (count > 0) await useTasksStore.getState().refresh(db);
    };
    void (async () => {
      await applyActionsAndRefresh();
      await setupNotifications();
      await requestReminderSync(db, true);
      void registerDailyRefresh();
      await loadNotificationPermission();
      await refreshHealth();
      await useTasksStore.getState().refresh(db);
      // Se lee de la base: las preferencias del estado pueden no haber cargado todavía.
      await showQuickAdd((await getPreferences(db)).quickAdd);
    })();
    const actionsSubscription = TaskAlarms.addActionsListener(() => {
      void applyActionsAndRefresh();
    });
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void (async () => {
          await applyActionsAndRefresh();
          await requestReminderSync(db);
          await loadNotificationPermission();
          await refreshHealth();
          await showQuickAdd((await getPreferences(db)).quickAdd);
        })();
      }
    });
    return () => {
      subscription.remove();
      actionsSubscription.remove();
    };
  }, [db, loadNotificationPermission, refreshHealth]);
  useEffect(() => {
    if (!response) return;
    void (async () => {
      const target = await respondToNotification(db, response);
      if (Platform.OS !== 'web') Notifications.clearLastNotificationResponse();
      await useTasksStore.getState().refresh(db);
      if (target && 'nueva' in target) router.navigate(`/?nueva=${Date.now()}` as Href);
      else if (target) {
        router.push({
          pathname: '/tarea/[id]',
          params: target.reprogramar
            ? { id: target.taskId, accion: 'reprogramar' }
            : { id: target.taskId },
        });
      }
    })();
  }, [db, response]);
  return null;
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
