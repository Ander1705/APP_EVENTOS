import { deleteCalendarLink, listCalendarLinks, saveCalendarLink } from '../../data/calendarLinks';
import type { Db } from '../../data/database';
import { getPreferences } from '../../data/preferences';
import { listTasksBetween } from '../../data/tasks';
import { planCalendarSync, type EventDraft } from '../../domain/calendar';
import { addDays, DEFAULT_TIMEZONE, toLocalParts } from '../../domain/day';

/** Lo que el sincronizador necesita del calendario del celular (en pruebas se usa uno falso). */
export type CalendarGateway = {
  create(calendarId: string, draft: EventDraft): Promise<string>;
  /** false si el evento ya no existe (por ejemplo, lo borraste en Google Calendar). */
  update(eventId: string, draft: EventDraft): Promise<boolean>;
  /** No falla si el evento ya no existe. */
  remove(eventId: string): Promise<void>;
};

export type CalendarSyncResult = {
  created: number;
  updated: number;
  removed: number;
  failed: number;
};

/**
 * Lleva las tareas al calendario elegido: crea, actualiza y borra eventos según el plan.
 * Un error en un evento no detiene los demás; se reintenta en la próxima sincronización.
 */
export async function syncCalendar(
  db: Db,
  gateway: CalendarGateway,
  now: number,
): Promise<CalendarSyncResult> {
  const result: CalendarSyncResult = { created: 0, updated: 0, removed: 0, failed: 0 };
  const { calendar } = await getPreferences(db);
  if (!calendar.enabled || !calendar.calendarId) return result;
  const calendarId = calendar.calendarId;
  const today = toLocalParts(now, DEFAULT_TIMEZONE).date;
  // Un mes hacia atrás para actualizar lo reciente; un año hacia adelante para lo que viene.
  const tasks = await listTasksBetween(db, addDays(today, -30), addDays(today, 365));
  const plan = planCalendarSync(tasks, await listCalendarLinks(db), calendarId, today);
  const attempt = async (work: () => Promise<void>, counter: 'created' | 'updated' | 'removed') => {
    try {
      await work();
      result[counter] += 1;
    } catch {
      result.failed += 1;
    }
  };
  for (const link of plan.remove)
    await attempt(async () => {
      await gateway.remove(link.eventId);
      await deleteCalendarLink(db, link.taskId);
    }, 'removed');
  for (const item of plan.update)
    await attempt(async () => {
      const exists = await gateway.update(item.eventId, item.draft);
      const eventId = exists ? item.eventId : await gateway.create(calendarId, item.draft);
      await saveCalendarLink(db, {
        taskId: item.task.id,
        eventId,
        calendarId,
        signature: item.signature,
      });
    }, 'updated');
  for (const item of plan.create)
    await attempt(async () => {
      const eventId = await gateway.create(calendarId, item.draft);
      await saveCalendarLink(db, {
        taskId: item.task.id,
        eventId,
        calendarId,
        signature: item.signature,
      });
    }, 'created');
  return result;
}

/** Al apagar la sincronización: borra todos los eventos que Faro creó. */
export async function removeAllEvents(db: Db, gateway: CalendarGateway): Promise<number> {
  let removed = 0;
  for (const link of await listCalendarLinks(db)) {
    try {
      await gateway.remove(link.eventId);
      await deleteCalendarLink(db, link.taskId);
      removed += 1;
    } catch {
      // Queda el enlace para intentarlo de nuevo la próxima vez.
    }
  }
  return removed;
}
