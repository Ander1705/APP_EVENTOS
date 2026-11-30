import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

type HapticKind = 'press' | 'confirm' | 'toggleOn' | 'toggleOff' | 'reject' | 'dragStart' | 'snap';
export function haptic(kind: HapticKind) {
  if (Platform.OS === 'web') return;
  let task: Promise<void>;
  if (Platform.OS === 'android') {
    const effects: Record<HapticKind, Haptics.AndroidHaptics> = {
      press: Haptics.AndroidHaptics.Virtual_Key,
      confirm: Haptics.AndroidHaptics.Confirm,
      toggleOn: Haptics.AndroidHaptics.Toggle_On,
      toggleOff: Haptics.AndroidHaptics.Toggle_Off,
      reject: Haptics.AndroidHaptics.Reject,
      dragStart: Haptics.AndroidHaptics.Drag_Start,
      snap: Haptics.AndroidHaptics.Gesture_End,
    };
    task = Haptics.performAndroidHapticsAsync(effects[kind]);
  } else if (kind === 'press' || kind === 'dragStart' || kind === 'snap')
    task = Haptics.selectionAsync();
  else if (kind === 'confirm')
    task = Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  else if (kind === 'reject')
    task = Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  else task = Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  void task.catch(() => undefined);
}
