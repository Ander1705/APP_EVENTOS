import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';
import { openDatabaseAsync } from 'expo-sqlite';
import { DATABASE_NAME, migrate } from '../../data/database';
import { respondToNotification } from './index';

const TASK_NAME = 'faro-respuesta-aviso';

// Con la app cerrada, Android ejecuta esta tarea al tocar "Hecho" o "Posponer"; por eso se define en el punto de entrada.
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

if (Platform.OS !== 'web') void Notifications.registerTaskAsync(TASK_NAME).catch(() => {});
