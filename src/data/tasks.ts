import { DEFAULT_TIMEZONE } from '../domain/day';
import { randomUUID } from 'expo-crypto';
import type {
  LocalDate,
  LocalTime,
  NewTaskInput,
  Task,
  TaskPatch,
  TaskStatus,
} from '../domain/types';
import { ValidationError, validateTaskFields } from '../domain/validation';
import type { RecurrenceRule } from '../domain/recurrence/recurrence';
import type { Db } from './database';
import { addSubtask, listSubtasks } from './subtasks';
import { listReminderOffsets } from './reminders';
import { DEFAULT_REMINDER_OFFSETS } from '../domain/scheduling/reminders';

export type TaskRow = {
  id: string;
  title: string;
  description: string | null;
  date: LocalDate;
  time: LocalTime | null;
  timezone: string;
  category_id: string | null;
  priority: Task['priority'];
  status: TaskStatus;
  estimated_minutes: number | null;
  alarm_mode: number;
  completed_at: number | null;
  cancelled_at: number | null;
  created_at: number;
  updated_at: number;
  snoozed_until: number | null;
  recurrence: string | null;
  series_id: string | null;
};

function parseRecurrence(raw: string | null): RecurrenceRule | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && 'type' in parsed
      ? (parsed as RecurrenceRule)
      : null;
  } catch {
    return null;
  }
}

export const mapTask = (row: TaskRow): Task => ({
  id: row.id,
  title: row.title,
  description: row.description,
  date: row.date,
  time: row.time,
  timezone: row.timezone,
  categoryId: row.category_id,
  priority: row.priority,
  status: row.status,
  estimatedMinutes: row.estimated_minutes,
  alarmMode: row.alarm_mode === 1,
  completedAt: row.completed_at,
  cancelledAt: row.cancelled_at,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
  snoozedUntil: row.snoozed_until,
  recurrence: parseRecurrence(row.recurrence),
  seriesId: row.series_id,
});
const selectTask = 'SELECT * FROM tasks';
async function requireTask(db: Db, id: string): Promise<TaskRow> {
  const row = await db.getFirstAsync<TaskRow>(`${selectTask} WHERE id = ?`, [id]);
  if (!row) throw new Error('No encontré esa tarea.');
  return row;
}

export async function insertTask(
  db: Db,
  input: NewTaskInput,
  now: number,
  newId: () => string,
  timezone = DEFAULT_TIMEZONE,
): Promise<Task> {
  const fields = validateTaskFields(input);
  const task: Task = {
    id: newId(),
    title: fields.title!,
    description: fields.description ?? null,
    date: fields.date!,
    time: fields.time ?? null,
    timezone,
    categoryId: fields.categoryId ?? null,
    priority: fields.priority ?? 'media',
    status: 'pendiente',
    estimatedMinutes: fields.estimatedMinutes ?? null,
    alarmMode: fields.alarmMode ?? false,
    completedAt: null,
    cancelledAt: null,
    createdAt: now,
    updatedAt: now,
    snoozedUntil: null,
    recurrence: input.recurrence ?? null,
    seriesId: input.seriesId ?? null,
  };
  const reminderOffsets = input.reminderOffsets ?? DEFAULT_REMINDER_OFFSETS;
  if (reminderOffsets.some((offset) => !Number.isInteger(offset) || offset < 0))
    throw new ValidationError('Ese aviso no es válido.');
  await db.runAsync(
    'INSERT INTO tasks (id,title,description,date,time,timezone,category_id,priority,status,estimated_minutes,alarm_mode,completed_at,cancelled_at,created_at,updated_at,recurrence,series_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
    [
      task.id,
      task.title,
      task.description,
      task.date,
      task.time,
      task.timezone,
      task.categoryId,
      task.priority,
      task.status,
      task.estimatedMinutes,
      task.alarmMode ? 1 : 0,
      null,
      null,
      now,
      now,
      task.recurrence ? JSON.stringify(task.recurrence) : null,
      task.seriesId,
    ],
  );
  for (const offset of new Set(reminderOffsets))
    await db.runAsync('INSERT INTO reminders (id, task_id, offset_minutes) VALUES (?, ?, ?)', [
      `${task.id}-${offset}`,
      task.id,
      offset,
    ]);
  return task;
}

export async function createTask(
  db: Db,
  input: NewTaskInput,
  now = Date.now(),
  newId = randomUUID,
): Promise<Task> {
  let task: Task | undefined;
  await db.withTransactionAsync(async () => {
    task = await insertTask(db, input, now, newId);
  });
  return task!;
}

export async function getTask(db: Db, id: string): Promise<Task | null> {
  const row = await db.getFirstAsync<TaskRow>(`${selectTask} WHERE id = ?`, [id]);
  return row ? mapTask(row) : null;
}

export async function duplicateTask(
  db: Db,
  id: string,
  now = Date.now(),
  newId = randomUUID,
): Promise<Task> {
  let duplicate: Task | undefined;
  await db.withTransactionAsync(async () => {
    const source = await getTask(db, id);
    if (!source) throw new Error('No encontré esa tarea.');
    duplicate = await insertTask(
      db,
      {
        title: source.title,
        description: source.description,
        date: source.date,
        time: source.time,
        categoryId: source.categoryId,
        priority: source.priority,
        estimatedMinutes: source.estimatedMinutes,
        alarmMode: source.alarmMode,
        reminderOffsets: await listReminderOffsets(db, id),
      },
      now,
      newId,
    );
    for (const subtask of await listSubtasks(db, id))
      await addSubtask(db, duplicate.id, subtask.title, newId);
  });
  return duplicate!;
}

export async function updateTask(
  db: Db,
  id: string,
  patch: TaskPatch,
  now = Date.now(),
): Promise<Task> {
  const current = await requireTask(db, id);
  const fields = validateTaskFields(patch);
  const values = {
    title: fields.title ?? current.title,
    description: fields.description !== undefined ? fields.description : current.description,
    date: fields.date ?? current.date,
    time: fields.time !== undefined ? fields.time : current.time,
    categoryId: fields.categoryId !== undefined ? fields.categoryId : current.category_id,
    priority: fields.priority ?? current.priority,
    estimatedMinutes:
      fields.estimatedMinutes !== undefined ? fields.estimatedMinutes : current.estimated_minutes,
    alarmMode: fields.alarmMode ?? current.alarm_mode === 1,
  };
  await db.runAsync(
    'UPDATE tasks SET title=?,description=?,date=?,time=?,category_id=?,priority=?,estimated_minutes=?,alarm_mode=?,snoozed_until=?,updated_at=? WHERE id=?',
    [
      values.title,
      values.description,
      values.date,
      values.time,
      values.categoryId,
      values.priority,
      values.estimatedMinutes,
      values.alarmMode ? 1 : 0,
      'date' in fields || 'time' in fields ? null : current.snoozed_until,
      now,
      id,
    ],
  );
  return (await getTask(db, id))!;
}

export async function snoozeTask(
  db: Db,
  id: string,
  until: number,
  now = Date.now(),
): Promise<void> {
  await db.runAsync(
    "UPDATE tasks SET snoozed_until=?,updated_at=? WHERE id=? AND status='pendiente'",
    [until, now, id],
  );
}

async function setStatus(db: Db, id: string, status: TaskStatus, now: number): Promise<Task> {
  await requireTask(db, id);
  const completedAt = status === 'hecha' ? now : null;
  const cancelledAt = status === 'cancelada' ? now : null;
  await db.runAsync(
    'UPDATE tasks SET status=?,completed_at=?,cancelled_at=?,updated_at=? WHERE id=?',
    [status, completedAt, cancelledAt, now, id],
  );
  return (await getTask(db, id))!;
}

export const completeTask = (db: Db, id: string, now = Date.now()) =>
  setStatus(db, id, 'hecha', now);
export const cancelTask = (db: Db, id: string, now = Date.now()) =>
  setStatus(db, id, 'cancelada', now);
export const restoreTask = (db: Db, id: string, now = Date.now()) =>
  setStatus(db, id, 'pendiente', now);

export async function rescheduleTask(
  db: Db,
  id: string,
  date: LocalDate,
  time: LocalTime | null,
  now = Date.now(),
): Promise<Task> {
  return updateTask(db, id, { date, time }, now);
}

export async function listTasksForDate(db: Db, date: LocalDate): Promise<Task[]> {
  return (
    await db.getAllAsync<TaskRow>(
      `${selectTask} WHERE date = ? ORDER BY time IS NOT NULL, time, created_at`,
      [date],
    )
  ).map(mapTask);
}

export async function listOverdue(db: Db, today: LocalDate): Promise<Task[]> {
  return (
    await db.getAllAsync<TaskRow>(
      `${selectTask} WHERE status = 'pendiente' AND date < ? ORDER BY date, time IS NOT NULL, time, created_at`,
      [today],
    )
  ).map(mapTask);
}

export async function listPendingBetween(db: Db, from: LocalDate, to: LocalDate): Promise<Task[]> {
  return (
    await db.getAllAsync<TaskRow>(
      `${selectTask} WHERE status = 'pendiente' AND date >= ? AND date <= ? ORDER BY date, time IS NOT NULL, time, created_at`,
      [from, to],
    )
  ).map(mapTask);
}

// shortcut: se lee todo el historial; con miles de tareas conviene una consulta agregada.
export async function listTasksBetween(db: Db, from: LocalDate, to: LocalDate): Promise<Task[]> {
  return (
    await db.getAllAsync<TaskRow>(
      `${selectTask} WHERE date >= ? AND date <= ? ORDER BY date, time IS NOT NULL, time, created_at`,
      [from, to],
    )
  ).map(mapTask);
}

export async function listFinished(
  db: Db,
  status: 'hecha' | 'cancelada',
  limit = 300,
): Promise<Task[]> {
  const completedAt = status === 'hecha' ? 'completed_at' : 'cancelled_at';
  return (
    await db.getAllAsync<TaskRow>(
      `${selectTask} WHERE status = ? ORDER BY ${completedAt} DESC LIMIT ?`,
      [status, limit],
    )
  ).map(mapTask);
}

export async function countFinished(db: Db, status: 'hecha' | 'cancelada'): Promise<number> {
  const row = await db.getFirstAsync<{ total: number }>(
    'SELECT count(*) AS total FROM tasks WHERE status = ?',
    [status],
  );
  return row?.total ?? 0;
}

export async function listCompletedBetween(db: Db, from: number, to: number): Promise<Task[]> {
  return (
    await db.getAllAsync<TaskRow>(
      `${selectTask} WHERE status = 'hecha' AND completed_at >= ? AND completed_at < ? ORDER BY completed_at DESC`,
      [from, to],
    )
  ).map(mapTask);
}

export async function deleteTask(db: Db, id: string): Promise<void> {
  await db.runAsync('DELETE FROM tasks WHERE id = ?', [id]);
}

export async function deleteFinished(db: Db, status: 'hecha' | 'cancelada'): Promise<number> {
  const result = await db.runAsync('DELETE FROM tasks WHERE status = ?', [status]);
  return result.changes;
}
