import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { TaskAlarms } from '../../modules/task-alarms';
import type { Preferences } from '../domain/preferences';
import { brandOf, type HealthInput } from '../domain/health';
import { getNotificationPermission } from './notifications';
import { formatTime12 } from '../domain/day';

export function currentBrand() {
  const { brand, manufacturer } = TaskAlarms.getBrand();
  return brandOf(brand, manufacturer);
}

export async function readHealthInput(manual: Preferences['manualChecks']): Promise<HealthInput> {
  if (Platform.OS === 'web')
    return {
      notifications: true,
      exactAlarms: true,
      fullScreen: true,
      battery: true,
      alarmVolume: { current: 1, max: 1 },
      brand: 'otro',
      manual,
    };
  const [permission, exact, fullScreen, battery, alarmVolume] = await Promise.all([
    getNotificationPermission(),
    Notifications.getExactAlarmPermissionsAsync(),
    TaskAlarms.canUseFullScreenIntent(),
    TaskAlarms.isIgnoringBatteryOptimizations(),
    TaskAlarms.getAlarmVolume(),
  ]);
  return {
    notifications: permission === 'granted',
    exactAlarms: exact.granted,
    fullScreen,
    battery,
    alarmVolume,
    brand: currentBrand().family,
    manual,
  };
}

export async function openExactAlarmSettings(): Promise<void> {
  try {
    await Notifications.requestExactAlarmPermissionsAsync();
  } catch {
    /* Ajustes puede no estar disponible en este dispositivo. */
  }
}

function nextMinute(): number {
  return Math.ceil((Date.now() + 60000) / 1000) * 1000;
}

export async function scheduleTestReminder(): Promise<number> {
  const fireAt = nextMinute();
  if (Platform.OS !== 'web')
    await Notifications.scheduleNotificationAsync({
      identifier: `prueba|aviso|${fireAt}`,
      content: {
        title: 'Prueba de aviso',
        body: 'Si ves esto, los avisos funcionan.',
        sound: 'default',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: fireAt,
        channelId: 'avisos',
      },
    });
  return fireAt;
}

export async function scheduleTestAlarm(): Promise<number> {
  const fireAt = nextMinute();
  if (Platform.OS !== 'web')
    await TaskAlarms.schedule({
      id: `prueba|alarma|${fireAt}`,
      fireAt,
      title: 'Prueba de alarma',
      body: 'Si ves esto, la alarma funciona.',
      dueLabel: formatTime12(
        `${String(new Date(fireAt).getHours()).padStart(2, '0')}:${String(new Date(fireAt).getMinutes()).padStart(2, '0')}`,
      ),
      taskId: 'prueba',
    });
  return fireAt;
}
