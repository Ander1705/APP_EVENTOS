import type { CalendarLink } from '../domain/calendar';
import type { TaskStatus } from '../domain/types';
import type { Db } from './database';

type LinkRow = {
  task_id: string;
  event_id: string;
  calendar_id: string;
  signature: string;
  status: TaskStatus | null;
};

/** Enlaces tarea ↔ evento con el estado actual de la tarea (null si ya no existe). */
export async function listCalendarLinks(db: Db): Promise<CalendarLink[]> {
  const rows = await db.getAllAsync<LinkRow>(
    `SELECT l.task_id, l.event_id, l.calendar_id, l.signature, t.status
     FROM calendar_links l LEFT JOIN tasks t ON t.id = l.task_id ORDER BY l.rowid`,
    [],
  );
  return rows.map((row) => ({
    taskId: row.task_id,
    eventId: row.event_id,
    calendarId: row.calendar_id,
    signature: row.signature,
    status: row.status,
  }));
}

export async function saveCalendarLink(db: Db, link: Omit<CalendarLink, 'status'>): Promise<void> {
  await db.runAsync(
    'INSERT OR REPLACE INTO calendar_links (task_id, event_id, calendar_id, signature) VALUES (?, ?, ?, ?)',
    [link.taskId, link.eventId, link.calendarId, link.signature],
  );
}

export async function deleteCalendarLink(db: Db, taskId: string): Promise<void> {
  await db.runAsync('DELETE FROM calendar_links WHERE task_id = ?', [taskId]);
}
