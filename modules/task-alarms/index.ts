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
  addActionsListener: (listener: () => void): { remove(): void } =>
    emitter?.addListener('onActionsAvailable', listener) ?? { remove() {} },
};
