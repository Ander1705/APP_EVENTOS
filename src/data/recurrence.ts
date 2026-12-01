import { randomUUID } from 'expo-crypto';
import { addDays } from '../domain/day';
import { nextOccurrenceAfter, type RecurrenceRule } from '../domain/recurrence/recurrence';
import type { LocalDate } from '../domain/types';
import type { Db } from './database';
import { listReminderOffsets } from './reminders';
import { addSubtask, listSubtasks } from './subtasks';
import { insertTask, mapTask, type TaskRow } from './tasks';

export async function setRecurrence(
  db: Db,
  id: string,
  rule: RecurrenceRule | null,
  now = Date.now(),
): Promise<void> {
  const result = rule
    ? await db.runAsync(
        'UPDATE tasks SET recurrence = ?, series_id = COALESCE(series_id, ?), updated_at = ? WHERE id = ?',
        [JSON.stringify(rule), id, now, id],
      )
    : await db.runAsync('UPDATE tasks SET recurrence = NULL, updated_at = ? WHERE id = ?', [
        now,
        id,
      ]);
  if (!result.changes) throw new Error('No encontré esa tarea.');
}

export async function ensureUpcomingInstances(
  db: Db,
  today: LocalDate,
  now = Date.now(),
  newId = randomUUID,
): Promise<number> {
  const seriesRows = await db.getAllAsync<{ series_id: string }>(
    'SELECT DISTINCT series_id FROM tasks WHERE series_id IS NOT NULL',
    [],
  );
  let created = 0;
  const yesterday = addDays(today, -1);
  for (const { series_id } of seriesRows) {
    const rows = await db.getAllAsync<TaskRow>(
      'SELECT * FROM tasks WHERE series_id = ? ORDER BY date DESC, created_at DESC',
      [series_id],
    );
    if (rows.length === 0) continue;
    const tasks = rows.map(mapTask);
    const latest = tasks[0]!;
    if (!latest.recurrence) continue;
    if (tasks.some((task) => task.status === 'pendiente' && task.date >= today)) continue;
    const anchor = tasks.reduce(
      (minDate, task) => (task.date < minDate ? task.date : minDate),
      latest.date,
    );
    const after = latest.date > yesterday ? latest.date : yesterday;
    const next = nextOccurrenceAfter(latest.recurrence, anchor, after);
    if (!next) continue;
    await db.withTransactionAsync(async () => {
      const [offsets, subtasks] = await Promise.all([
        listReminderOffsets(db, latest.id),
        listSubtasks(db, latest.id),
      ]);
      const createdTask = await insertTask(
        db,
        {
          title: latest.title,
          description: latest.description,
          date: next,
          time: latest.time,
          categoryId: latest.categoryId,
          priority: latest.priority,
          estimatedMinutes: latest.estimatedMinutes,
          alarmMode: latest.alarmMode,
          reminderOffsets: offsets,
          recurrence: latest.recurrence,
          seriesId: latest.seriesId,
        },
        now,
        newId,
        latest.timezone,
      );
      for (const subtask of subtasks) {
        await addSubtask(db, createdTask.id, subtask.title, newId);
      }
    });
    created += 1;
  }
  return created;
}
