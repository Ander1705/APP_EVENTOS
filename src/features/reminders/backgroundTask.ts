import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';
import { openDatabaseAsync } from 'expo-sqlite';
import { DATABASE_NAME, migrate } from '../../data/database';
import { respondToNotification } from './index';
import * as BackgroundTask from 'expo-background-task';
import { syncReminders } from './scheduler';
import { notifier } from '../../services/notifications';

const TASK_NAME = 'faro-respuesta-aviso';

// Con la app cerrada, Android ejecuta esta tarea al tocar "Hecho" o "Posponer"; por eso se define en el punto de entrada.
if (Platform.OS !== 'web') {
  TaskManager.defineTask<Notifications.NotificationTaskPayload>(
    TASK_NAME,
    async ({ data, error }) => {
      if (error || !data || !('actionIdentifier' in data)) return;
      const db = await openDatabaseAsync(DATABASE_NAME);
      try {
        await migrate(db);
        await respondToNotification(db, data as Notifications.NotificationResponse);
      } finally {
        await db.closeAsync();
      }
    },
  );
  void Notifications.registerTaskAsync(TASK_NAME).catch(() => {});
}

const REFRESH_TASK_NAME = 'faro-refresco-avisos';
if (Platform.OS !== 'web') {
  TaskManager.defineTask(REFRESH_TASK_NAME, async () => {
    let db: Awaited<ReturnType<typeof openDatabaseAsync>> | null = null;
    let result = BackgroundTask.BackgroundTaskResult.Success;
    try {
      db = await openDatabaseAsync(DATABASE_NAME);
      await migrate(db);
      await syncReminders(db, notifier, Date.now());
    } catch {
      result = BackgroundTask.BackgroundTaskResult.Failed;
    } finally {
      try {
        await db?.closeAsync();
      } catch {
        result = BackgroundTask.BackgroundTaskResult.Failed;
      }
    }
    return result;
  });
}

export async function registerDailyRefresh(): Promise<void> {
  if (Platform.OS !== 'android') return;
  try {
    await BackgroundTask.registerTaskAsync(REFRESH_TASK_NAME, { minimumInterval: 720 });
  } catch {}
}
