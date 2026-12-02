import { requireOptionalNativeModule } from 'expo';
import type { EventEmitter } from 'expo';

export type AlarmRequest = {
  id: string;
  fireAt: number;
  title: string;
  body: string;
  dueLabel: string;
  taskId: string;
};

export type NativeAlarmAction = {
  action: 'hecho' | 'posponer';
  taskId: string;
  at: number;
};

type NativeTaskAlarms = EventEmitter<{ onActionsAvailable: () => void }> & {
  schedule(request: AlarmRequest): Promise<void>;
  cancel(id: string): Promise<void>;
  cancelAll(): Promise<void>;
  consumeActions(): NativeAlarmAction[];
  canUseFullScreenIntent(): boolean;
  openFullScreenIntentSettings(): void;
  isIgnoringBatteryOptimizations(): boolean;
  requestIgnoreBatteryOptimizations(): void;
  updateWidget(json: string): void;
  getBrand(): { brand: string; manufacturer: string };
  openBrandSettings(kind: 'autostart' | 'background'): void;
  getAlarmVolume(): { current: number; max: number };
  raiseAlarmVolume(): void;
};

const nativeModule = requireOptionalNativeModule<NativeTaskAlarms>('TaskAlarms');
const emitter = nativeModule;

export const TaskAlarms = {
  schedule: (request: AlarmRequest): Promise<void> =>
    nativeModule?.schedule(request) ?? Promise.resolve(),
  cancel: (id: string): Promise<void> => nativeModule?.cancel(id) ?? Promise.resolve(),
  cancelAll: (): Promise<void> => nativeModule?.cancelAll() ?? Promise.resolve(),
  consumeActions: (): NativeAlarmAction[] => nativeModule?.consumeActions() ?? [],
  canUseFullScreenIntent: (): boolean => nativeModule?.canUseFullScreenIntent() ?? true,
  openFullScreenIntentSettings: (): void => nativeModule?.openFullScreenIntentSettings(),
  isIgnoringBatteryOptimizations: (): boolean =>
    nativeModule?.isIgnoringBatteryOptimizations() ?? true,
  requestIgnoreBatteryOptimizations: (): void => nativeModule?.requestIgnoreBatteryOptimizations(),
  updateWidget: (json: string): void => nativeModule?.updateWidget(json),
  getBrand: (): { brand: string; manufacturer: string } =>
    nativeModule?.getBrand() ?? { brand: '', manufacturer: '' },
  openBrandSettings: (kind: 'autostart' | 'background'): void =>
    nativeModule?.openBrandSettings(kind),
  getAlarmVolume: (): { current: number; max: number } =>
    nativeModule?.getAlarmVolume() ?? { current: 1, max: 1 },
  raiseAlarmVolume: (): void => nativeModule?.raiseAlarmVolume(),
  addActionsListener: (listener: () => void): { remove(): void } =>
    emitter?.addListener('onActionsAvailable', listener) ?? { remove() {} },
};
