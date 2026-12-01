import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import {
  AndroidAudioContentType,
  AndroidAudioUsage,
  AndroidImportance,
  AndroidNotificationVisibility,
} from 'expo-notifications';
import * as IntentLauncher from 'expo-intent-launcher';
import type { Notifier } from '../features/reminders/scheduler';
export type { NotificationResponse } from 'expo-notifications';
export const DEFAULT_ACTION_IDENTIFIER = Notifications.DEFAULT_ACTION_IDENTIFIER;

export const CATEGORY_ID = 'tarea';
export const ACTIONS = {
  hecho: 'hecho',
  posponer: 'posponer',
  reprogramar: 'reprogramar',
} as const;

export type NotificationPermission = 'granted' | 'undetermined' | 'denied' | 'blocked';

export const notifier: Notifier = {
  schedule: async (request) => {
    if (Platform.OS === 'web' || request.fireAt <= Date.now()) return;
    await Notifications.scheduleNotificationAsync({
      identifier: request.id,
      content: {
        title: request.title,
        body: request.body,
        data: { taskId: request.taskId, kind: request.kind },
        categoryIdentifier: CATEGORY_ID,
        sound: 'default',
        priority:
          request.channelId === 'alarmas'
            ? Notifications.AndroidNotificationPriority.MAX
            : Notifications.AndroidNotificationPriority.HIGH,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: request.fireAt,
        channelId: request.channelId,
        delivery: request.channelId === 'alarmas' ? 'alarmClock' : 'bestEffort',
      },
    });
  },
  cancel: async (id) => {
    if (Platform.OS !== 'web') await Notifications.cancelScheduledNotificationAsync(id);
  },
  cancelAll: async () => {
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
  // Android no deja cambiar sonido ni vibración de un canal ya creado; para cambiarlos hay que crear un canal con otro id.
  await Notifications.setNotificationChannelAsync('alarmas', {
    name: 'Modo alarma',
    description: 'Para las tareas que no se te pueden pasar',
    importance: AndroidImportance.MAX,
    bypassDnd: true,
    vibrationPattern: [0, 600, 300, 600, 300, 600],
    lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
    audioAttributes: {
      usage: AndroidAudioUsage.ALARM,
      contentType: AndroidAudioContentType.SONIFICATION,
    },
  });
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
