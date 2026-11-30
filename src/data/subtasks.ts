import { randomUUID } from 'expo-crypto';
import type { Subtask } from '../domain/types';
import { ValidationError } from '../domain/validation';
import type { Db } from './database';

type SubtaskRow = { id: string; task_id: string; title: string; done: number; position: number };
const mapSubtask = (row: SubtaskRow): Subtask => ({
  id: row.id,
  taskId: row.task_id,
  title: row.title,
  done: row.done === 1,
  position: row.position,
});
async function requireSubtask(db: Db, id: string): Promise<SubtaskRow> {
  const row = await db.getFirstAsync<SubtaskRow>('SELECT * FROM subtasks WHERE id = ?', [id]);
  if (!row) throw new Error('No encontré esa subtarea.');
  return row;
}

export async function listSubtasks(db: Db, taskId: string): Promise<Subtask[]> {
  return (
    await db.getAllAsync<SubtaskRow>('SELECT * FROM subtasks WHERE task_id = ? ORDER BY position', [
      taskId,
    ])
  ).map(mapSubtask);
}

export async function subtaskProgress(
  db: Db,
  taskIds: string[],
): Promise<Map<string, { done: number; total: number }>> {
  if (taskIds.length === 0) return new Map();
  const rows = await db.getAllAsync<{
    task_id: string;
    done: number;
    total: number;
  }>(
    `SELECT task_id, SUM(done) AS done, COUNT(*) AS total FROM subtasks WHERE task_id IN (${taskIds.map(() => '?').join(', ')}) GROUP BY task_id`,
    taskIds,
  );
  return new Map(rows.map(({ task_id, done, total }) => [task_id, { done, total }]));
}

export async function addSubtask(
  db: Db,
  taskId: string,
  inputTitle: string,
  newId = randomUUID,
): Promise<Subtask> {
  const title = inputTitle.trim();
  if (!title) throw new ValidationError('Escribe el paso.');
  const position = (
    await db.getFirstAsync<{ value: number | null }>(
      'SELECT max(position) AS value FROM subtasks WHERE task_id = ?',
      [taskId],
    )
  )?.value;
  const subtask = { id: newId(), taskId, title, done: false, position: (position ?? -1) + 1 };
  await db.runAsync(
    'INSERT INTO subtasks (id, task_id, title, done, position) VALUES (?, ?, ?, 0, ?)',
    [subtask.id, taskId, title, subtask.position],
  );
  return subtask;
}

export async function toggleSubtask(db: Db, id: string): Promise<Subtask> {
  const current = await requireSubtask(db, id);
  await db.runAsync('UPDATE subtasks SET done = ? WHERE id = ?', [current.done === 1 ? 0 : 1, id]);
  return mapSubtask({ ...current, done: current.done === 1 ? 0 : 1 });
}

export async function renameSubtask(db: Db, id: string, inputTitle: string): Promise<Subtask> {
  const current = await requireSubtask(db, id);
  const title = inputTitle.trim();
  if (!title) throw new ValidationError('Escribe el paso.');
  await db.runAsync('UPDATE subtasks SET title = ? WHERE id = ?', [title, id]);
  return mapSubtask({ ...current, title });
}

export async function removeSubtask(db: Db, id: string): Promise<void> {
  const result = await db.runAsync('DELETE FROM subtasks WHERE id = ?', [id]);
  if (!result.changes) throw new Error('No encontré esa subtarea.');
}
