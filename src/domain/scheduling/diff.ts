import type { PlannedNotification } from './reminders';

export function notificationKey(notification: PlannedNotification): string {
  return `${notification.taskId}|${notification.kind}|${notification.fireAt}`;
}

export function reconcile(
  desired: { key: string; content: string }[],
  scheduled: { key: string; notificationId: string; content: string }[],
): { toAdd: string[]; toCancel: string[] } {
  const scheduledByKey = new Map(scheduled.map((item) => [item.key, item.content]));
  const desiredByKey = new Map(desired.map((item) => [item.key, item.content]));
  return {
    toAdd: desired
      .filter((item) => scheduledByKey.get(item.key) !== item.content)
      .map(({ key }) => key),
    toCancel: scheduled
      .filter(({ key, content }) => desiredByKey.get(key) !== content)
      .map(({ notificationId }) => notificationId),
  };
}
