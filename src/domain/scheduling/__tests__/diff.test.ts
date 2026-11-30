import { expect, it } from '@jest/globals';
import { diffSchedule, notificationKey } from '../diff';
import type { PlannedNotification } from '../reminders';

it('calcula altas y cancelaciones por clave', () => {
  const a: PlannedNotification = {
    taskId: 't1',
    kind: 'aviso',
    fireAt: 1000,
    offsetMinutes: 10,
    movedByQuietHours: false,
  };
  const b: PlannedNotification = { ...a, fireAt: 2000 };
  expect(
    diffSchedule(
      [a, b],
      [
        { key: notificationKey(b), notificationId: 'n2' },
        { key: 't2|aviso|3000', notificationId: 'n3' },
      ],
    ),
  ).toEqual({ toAdd: [a], toCancel: ['n3'] });
});
