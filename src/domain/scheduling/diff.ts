import type { PlannedNotification } from './reminders';

export function notificationKey(notification: PlannedNotification): string {
  return `${notification.taskId}|${notification.kind}|${notification.fireAt}`;
}

export function diffSchedule(
  desired: PlannedNotification[],
  scheduled: { key: string; notificationId: string }[],
): { toAdd: PlannedNotification[]; toCancel: string[] } {
  const desiredKeys = new Set(desired.map(notificationKey));
  const scheduledKeys = new Set(scheduled.map(({ key }) => key));
  return {
    toAdd: desired.filter((item) => !scheduledKeys.has(notificationKey(item))),
    toCancel: scheduled
      .filter(({ key }) => !desiredKeys.has(key))
      .map(({ notificationId }) => notificationId),
  };
}
