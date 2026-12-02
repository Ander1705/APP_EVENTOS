import type { Db } from '../../data/database';
import {
  ACTIONS,
  DEFAULT_ACTION_IDENTIFIER,
  dismissNotification,
  notifier,
  QUICK_ADD_ID,
} from '../../services/notifications';
import type { NotificationResponse } from '../../services/notifications';
import { handleNotificationAction, resyncAll, runExclusive, syncReminders } from './scheduler';
import { TaskAlarms } from '../../../modules/task-alarms';

export async function applyNativeAlarmActions(db: Db): Promise<number> {
  const actions = TaskAlarms.consumeActions();
  for (const action of actions) {
    await runExclusive(() =>
      handleNotificationAction(db, notifier, action.action, action.taskId, Date.now(), action.at),
    );
  }
  return actions.length;
}

export function requestReminderSync(db: Db, hard = false): Promise<void> {
  return runExclusive(async () => {
    if (hard) await resyncAll(db, notifier, Date.now());
    else await syncReminders(db, notifier, Date.now());
  }).then(() => undefined);
}

const handledResponses = new Set<string>();

export async function respondToNotification(
  db: Db,
  response: NotificationResponse,
): Promise<{ taskId: string; reprogramar: boolean } | { nueva: true } | null> {
  const { request } = response.notification;
  if (request.identifier === QUICK_ADD_ID) return { nueva: true };
  if (request.identifier.startsWith('resumen|')) return null;
  const key = `${request.identifier}|${response.actionIdentifier}|${response.notification.date}`;
  if (handledResponses.has(key)) return null;
  handledResponses.add(key);
  const taskId = request.identifier.split('|')[0]!;
  if (
    response.actionIdentifier === ACTIONS.hecho ||
    response.actionIdentifier === ACTIONS.posponer
  ) {
    await runExclusive(() =>
      handleNotificationAction(
        db,
        notifier,
        response.actionIdentifier as 'hecho' | 'posponer',
        taskId,
        Date.now(),
      ),
    );
    await dismissNotification(request.identifier);
    return null;
  }
  if (response.actionIdentifier === ACTIONS.reprogramar) {
    await dismissNotification(request.identifier);
    return { taskId, reprogramar: true };
  }
  if (response.actionIdentifier === DEFAULT_ACTION_IDENTIFIER) {
    return { taskId, reprogramar: false };
  }
  return null;
}
