import { addDays, DEFAULT_TIMEZONE, formatTime12, toLocalParts } from '../../domain/day';
import { notificationContent } from '../../domain/scheduling/describe';
import { diffSchedule, notificationKey } from '../../domain/scheduling/diff';
import {
  computeReminders,
  DEFAULT_REMINDER_SETTINGS,
  SNOOZE_MINUTES,
} from '../../domain/scheduling/reminders';
import type {
  PlannedKind,
  PlannedNotification,
  ReminderSettings,
} from '../../domain/scheduling/reminders';
import type { Db } from '../../data/database';
import type { Task } from '../../domain/types';
import { completeTask, getTask, listPendingBetween, snoozeTask } from '../../data/tasks';
import { listReminderOffsets } from '../../data/reminders';

export type ScheduleRequest = {
  id: string;
  title: string;
  body: string;
  dueLabel: string;
  fireAt: number;
  channelId: 'avisos' | 'alarmas';
  taskId: string;
  kind: PlannedKind;
};
export type Notifier = {
  schedule(request: ScheduleRequest): Promise<void>;
  cancel(id: string): Promise<void>;
  cancelAll(): Promise<void>;
};

export async function syncReminders(
  db: Db,
  notifier: Notifier,
  now: number,
  settings: ReminderSettings = DEFAULT_REMINDER_SETTINGS,
): Promise<{ added: number; cancelled: number }> {
  const today = toLocalParts(now, DEFAULT_TIMEZONE).date;
  // -1 incluye insistentes de anoche movidos a esta mañana; +2 cubre el aviso más largo.
  const tasks = await listPendingBetween(
    db,
    addDays(today, -1),
    addDays(today, settings.windowDays + 2),
  );
  const desired: PlannedNotification[] = [];
  const taskById = new Map<string, Task>();
  for (const task of tasks) {
    const reminderOffsets = await listReminderOffsets(db, task.id);
    taskById.set(task.id, task);
    desired.push(...computeReminders({ ...task, reminderOffsets }, settings, now));
  }
  const scheduled = await db.getAllAsync<{ key: string; notification_id: string }>(
    'SELECT key, notification_id FROM scheduled_alarms',
    [],
  );
  const diff = diffSchedule(
    desired,
    scheduled.map(({ key, notification_id }) => ({ key, notificationId: notification_id })),
  );
  for (const id of diff.toCancel) {
    await notifier.cancel(id);
    await db.runAsync('DELETE FROM scheduled_alarms WHERE notification_id = ?', [id]);
  }
  let failure: unknown;
  for (const item of diff.toAdd) {
    const id = notificationKey(item);
    const task = taskById.get(item.taskId);
    if (!task) continue;
    try {
      const content = notificationContent(task, item, settings.allDayTime);
      await notifier.schedule({
        id,
        ...content,
        dueLabel: formatTime12(task.time ?? settings.allDayTime),
        fireAt: item.fireAt,
        channelId:
          item.kind === 'alarma' || (item.kind === 'pospuesto' && task.alarmMode)
            ? 'alarmas'
            : 'avisos',
        taskId: item.taskId,
        kind: item.kind,
      });
      await db.runAsync(
        'INSERT INTO scheduled_alarms (key, notification_id, task_id, kind, fire_at) VALUES (?, ?, ?, ?, ?)',
        [id, id, item.taskId, item.kind, item.fireAt],
      );
    } catch (error) {
      failure ??= error;
    }
  }
  if (failure) throw failure;
  return { added: diff.toAdd.length, cancelled: diff.toCancel.length };
}

export async function resyncAll(
  db: Db,
  notifier: Notifier,
  now: number,
  settings: ReminderSettings = DEFAULT_REMINDER_SETTINGS,
): Promise<{ added: number; cancelled: number }> {
  // Android 15 elimina las alarmas cuando el usuario fuerza la detención.
  await notifier.cancelAll();
  await db.execAsync('DELETE FROM scheduled_alarms');
  return syncReminders(db, notifier, now, settings);
}

let queue: Promise<unknown> = Promise.resolve();
export function runExclusive<T>(job: () => Promise<T>): Promise<T> {
  const result = queue.then(job, job);
  queue = result.then(
    () => undefined,
    () => undefined,
  );
  return result;
}

export async function handleNotificationAction(
  db: Db,
  notifier: Notifier,
  action: 'hecho' | 'posponer',
  taskId: string,
  now: number,
  actionAt = now,
): Promise<void> {
  const task = await getTask(db, taskId);
  if (task?.status === 'pendiente') {
    if (action === 'hecho') await completeTask(db, taskId, actionAt);
    else await snoozeTask(db, taskId, actionAt + SNOOZE_MINUTES * 60000, now);
  }
  await syncReminders(db, notifier, now);
}
