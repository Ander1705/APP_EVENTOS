import { addDays, DEFAULT_TIMEZONE, formatTime12, toLocalParts } from '../../domain/day';
import { notificationContent } from '../../domain/scheduling/describe';
import { reconcile, notificationKey } from '../../domain/scheduling/diff';
import { computeReminders, SNOOZE_MINUTES } from '../../domain/scheduling/reminders';
import type { PlannedKind, ReminderSettings } from '../../domain/scheduling/reminders';
import type { Db } from '../../data/database';
import { completeTask, getTask, listPendingBetween, snoozeTask } from '../../data/tasks';
import { listReminderOffsets } from '../../data/reminders';
import { getPreferences } from '../../data/preferences';
import { toReminderSettings } from '../../domain/preferences';
import { planSummaries, summaryContent } from '../../domain/scheduling/summaries';

export type ScheduleRequest = {
  id: string;
  title: string;
  body: string;
  dueLabel: string;
  fireAt: number;
  channelId: 'avisos' | 'alarmas' | 'resumenes';
  taskId: string;
  kind: PlannedKind | 'resumen';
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
  settings?: ReminderSettings,
): Promise<{ added: number; cancelled: number }> {
  const prefs = await getPreferences(db);
  const reminderSettings = settings ?? toReminderSettings(prefs);
  const today = toLocalParts(now, DEFAULT_TIMEZONE).date;
  // +7 incluye las tareas de los resúmenes semanales.
  const tasks = await listPendingBetween(
    db,
    addDays(today, -1),
    addDays(today, reminderSettings.windowDays + 7),
  );
  const desired: { key: string; content: string; request: ScheduleRequest }[] = [];
  for (const task of tasks) {
    const reminderOffsets = await listReminderOffsets(db, task.id);
    for (const item of computeReminders({ ...task, reminderOffsets }, reminderSettings, now)) {
      const content = notificationContent(task, item, reminderSettings.allDayTime);
      const id = notificationKey(item);
      desired.push({
        key: id,
        content: `${content.title}\n${content.body}`,
        request: {
          id,
          ...content,
          dueLabel: formatTime12(task.time ?? reminderSettings.allDayTime),
          fireAt: item.fireAt,
          channelId:
            item.kind === 'alarma' || (item.kind === 'pospuesto' && task.alarmMode)
              ? 'alarmas'
              : 'avisos',
          taskId: item.taskId,
          kind: item.kind,
        },
      });
    }
  }
  for (const item of planSummaries(
    prefs.summaries,
    today,
    now,
    DEFAULT_TIMEZONE,
    reminderSettings.windowDays,
  )) {
    const summaryTasks =
      item.kind === 'noche'
        ? tasks.filter(({ date }) => date === addDays(item.date, 1))
        : item.kind === 'manana'
          ? tasks.filter(({ date }) => date === item.date)
          : tasks.filter(({ date }) => date > item.date && date <= addDays(item.date, 7));
    const content = summaryContent(item.kind, summaryTasks);
    if (!content) continue;
    const id = `resumen|${item.kind}|${item.fireAt}`;
    desired.push({
      key: id,
      content: `${content.title}\n${content.body}`,
      request: {
        id,
        ...content,
        dueLabel: '',
        fireAt: item.fireAt,
        channelId: 'resumenes',
        taskId: 'resumen',
        kind: 'resumen',
      },
    });
  }
  const scheduled = await db.getAllAsync<{
    key: string;
    notification_id: string;
    content: string;
  }>('SELECT key, notification_id, content FROM scheduled_alarms', []);
  const diff = reconcile(
    desired.map(({ key, content }) => ({ key, content })),
    scheduled.map(({ key, notification_id, content }) => ({
      key,
      notificationId: notification_id,
      content,
    })),
  );
  for (const id of diff.toCancel) {
    await notifier.cancel(id);
    await db.runAsync('DELETE FROM scheduled_alarms WHERE notification_id = ?', [id]);
  }
  let failure: unknown;
  for (const key of diff.toAdd) {
    const item = desired.find((entry) => entry.key === key)!;
    try {
      await notifier.schedule(item.request);
      await db.runAsync(
        'INSERT INTO scheduled_alarms (key, notification_id, task_id, kind, fire_at, content) VALUES (?, ?, ?, ?, ?, ?)',
        [key, key, item.request.taskId, item.request.kind, item.request.fireAt, item.content],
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
  settings?: ReminderSettings,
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
