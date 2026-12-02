import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AndroidImportance, AndroidNotificationVisibility } from 'expo-notifications';
import * as IntentLauncher from 'expo-intent-launcher';
import type { Notifier } from '../features/reminders/scheduler';
import { TaskAlarms } from '../../modules/task-alarms';
export type { NotificationResponse } from 'expo-notifications';
export const DEFAULT_ACTION_IDENTIFIER = Notifications.DEFAULT_ACTION_IDENTIFIER;

export const CATEGORY_ID = 'tarea';
export const ACTIONS = {
  hecho: 'hecho',
  posponer: 'posponer',
  reprogramar: 'reprogramar',
} as const;

// Notificación fija para anotar tareas rápido.
export const QUICK_ADD_ID = 'nueva-tarea';
const QUICK_ADD_CATEGORY = 'acceso';

export type NotificationPermission = 'granted' | 'undetermined' | 'denied' | 'blocked';

export const notifier: Notifier = {
  schedule: async (request) => {
    if (Platform.OS === 'web' || request.fireAt <= Date.now()) return;
    if (request.channelId === 'alarmas') {
      await TaskAlarms.schedule({
        id: request.id,
        fireAt: request.fireAt,
        title: request.title,
        body: request.body,
        dueLabel: request.dueLabel,
        taskId: request.taskId,
      });
      return;
    }
    const isSummary = request.channelId === 'resumenes';
    await Notifications.scheduleNotificationAsync({
      identifier: request.id,
      content: {
        title: request.title,
        body: request.body,
        data: { taskId: request.taskId, kind: request.kind },
        ...(isSummary ? {} : { categoryIdentifier: CATEGORY_ID }),
        sound: 'default',
        priority: isSummary
          ? Notifications.AndroidNotificationPriority.DEFAULT
          : Notifications.AndroidNotificationPriority.HIGH,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: request.fireAt,
        channelId: isSummary ? 'resumenes' : 'avisos',
        delivery: 'bestEffort',
      },
    });
  },
  cancel: async (id) => {
    await TaskAlarms.cancel(id);
    if (Platform.OS !== 'web') await Notifications.cancelScheduledNotificationAsync(id);
  },
  cancelAll: async () => {
    await TaskAlarms.cancelAll();
    if (Platform.OS !== 'web') await Notifications.cancelAllScheduledNotificationsAsync();
  },
};

export async function setupNotifications(): Promise<void> {
  if (Platform.OS === 'web') return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  // Sin 'sound', el canal usa el sonido de notificación del sistema.
  await Notifications.setNotificationChannelAsync('avisos', {
    name: 'Avisos de tareas',
    description: 'Te recuerda tus tareas antes de la hora',
    importance: AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 200, 250],
    lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
  });
  await Notifications.setNotificationChannelAsync('resumenes', {
    name: 'Resúmenes',
    description: 'Lo que tienes hoy, mañana y en la semana',
    importance: AndroidImportance.DEFAULT,
    lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
  });
  await Notifications.setNotificationChannelAsync('acceso', {
    name: 'Acceso rápido',
    description: 'Notificación fija para anotar tareas',
    importance: AndroidImportance.LOW,
    sound: null,
    enableVibrate: false,
    showBadge: false,
    lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
  });
  await Notifications.setNotificationCategoryAsync(QUICK_ADD_CATEGORY, [
    { identifier: 'nueva', buttonTitle: '+ Nueva tarea', options: { opensAppToForeground: true } },
  ]);
  // El canal del paso 3.3 ahora lo maneja el módulo nativo.
  await Notifications.deleteNotificationChannelAsync('alarmas');
  await Notifications.setNotificationCategoryAsync(CATEGORY_ID, [
    { identifier: ACTIONS.hecho, buttonTitle: 'Hecho', options: { opensAppToForeground: false } },
    {
      identifier: ACTIONS.posponer,
      buttonTitle: 'Posponer 10 min',
      options: { opensAppToForeground: false },
    },
    {
      identifier: ACTIONS.reprogramar,
      buttonTitle: 'Reprogramar',
      options: { opensAppToForeground: true },
    },
  ]);
}

/**
 * Muestra u oculta la notificación fija. Desde Android 14 el usuario puede deslizarla igual;
 * por eso se vuelve a mostrar cada vez que se abre Faro.
 */
export async function showQuickAdd(show: boolean): Promise<void> {
  if (Platform.OS === 'web') return;
  if (!show) return Notifications.dismissNotificationAsync(QUICK_ADD_ID);
  await Notifications.scheduleNotificationAsync({
    identifier: QUICK_ADD_ID,
    content: {
      title: 'Anota una tarea',
      body: 'Toca aquí para escribirla sin buscar Faro.',
      sticky: true,
      autoDismiss: false,
      categoryIdentifier: QUICK_ADD_CATEGORY,
      priority: Notifications.AndroidNotificationPriority.LOW,
    },
    trigger: { channelId: 'acceso' },
  });
}

export const canUseFullScreenIntent = (): boolean => TaskAlarms.canUseFullScreenIntent();
export const openFullScreenIntentSettings = (): void => TaskAlarms.openFullScreenIntentSettings();

function permissionFromStatus(
  status: Notifications.NotificationPermissionsStatus,
): NotificationPermission {
  if (status.granted) return 'granted';
  if (status.status === 'undetermined') return 'undetermined';
  return status.canAskAgain ? 'denied' : 'blocked';
}

export async function getNotificationPermission(): Promise<NotificationPermission> {
  if (Platform.OS === 'web') return 'granted';
  return permissionFromStatus(await Notifications.getPermissionsAsync());
}

export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (Platform.OS === 'web') return 'granted';
  return permissionFromStatus(await Notifications.requestPermissionsAsync());
}

export async function openNotificationSettings(): Promise<void> {
  await IntentLauncher.startActivityAsync(IntentLauncher.ActivityAction.APP_NOTIFICATION_SETTINGS, {
    extra: { 'android.provider.extra.APP_PACKAGE': 'com.ander1705.faro' },
  });
}

export async function dismissNotification(id: string): Promise<void> {
  if (Platform.OS !== 'web') await Notifications.dismissNotificationAsync(id);
}
