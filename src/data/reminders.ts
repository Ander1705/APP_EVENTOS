import { randomUUID } from 'expo-crypto';
import { ValidationError } from '../domain/validation';
import type { Db } from './database';

export async function listReminderOffsets(db: Db, taskId: string): Promise<number[]> {
  const rows = await db.getAllAsync<{ offset_minutes: number }>(
    'SELECT offset_minutes FROM reminders WHERE task_id = ? ORDER BY offset_minutes DESC',
    [taskId],
  );
  return rows.map(({ offset_minutes }) => offset_minutes);
}

export async function setReminderOffsets(
  db: Db,
  taskId: string,
  offsets: number[],
  newId = randomUUID,
): Promise<void> {
  if (offsets.some((offset) => !Number.isInteger(offset) || offset < 0))
    throw new ValidationError('Ese aviso no es válido.');
  const unique = [...new Set(offsets)];
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM reminders WHERE task_id = ?', [taskId]);
    for (const offset of unique)
      await db.runAsync('INSERT INTO reminders (id, task_id, offset_minutes) VALUES (?, ?, ?)', [
        newId(),
        taskId,
        offset,
      ]);
  });
}
