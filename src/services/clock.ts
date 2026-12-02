import { Platform } from 'react-native';
import * as IntentLauncher from 'expo-intent-launcher';

export const clockSupported = Platform.OS === 'android';

/** Crea una alarma en la app Reloj (AlarmClock.ACTION_SET_ALARM; requiere el permiso SET_ALARM). */
export async function addClockAlarm(hour: number, minutes: number, label: string): Promise<void> {
  await IntentLauncher.startActivityAsync('android.intent.action.SET_ALARM', {
    extra: {
      'android.intent.extra.alarm.HOUR': hour,
      'android.intent.extra.alarm.MINUTES': minutes,
      'android.intent.extra.alarm.MESSAGE': label,
      'android.intent.extra.alarm.SKIP_UI': true,
    },
  });
}
