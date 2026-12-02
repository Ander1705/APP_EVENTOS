/** @jest-environment node */
import { describe, expect, it } from '@jest/globals';
import { migrate } from '../../../data/database';
import { createSqlJsDb } from '../../../data/__tests__/sqljsDb';
import { listCalendarLinks } from '../../../data/calendarLinks';
import { setPreferences } from '../../../data/preferences';
import { cancelTask, createTask, deleteTask, updateTask } from '../../../data/tasks';
import type { EventDraft } from '../../../domain/calendar';
import { localToInstant } from '../../../domain/scheduling/time';
import { removeAllEvents, syncCalendar, type CalendarGateway } from '../sync';

function fakeCalendar() {
  const events = new Map<string, EventDraft & { calendarId: string }>();
  let next = 0;
  const gateway: CalendarGateway = {
    async create(calendarId, draft) {
      const id = `ev${++next}`;
      events.set(id, { ...draft, calendarId });
      return id;
    },
    async update(eventId, draft) {
      const current = events.get(eventId);
      if (!current) return false;
      events.set(eventId, { ...draft, calendarId: current.calendarId });
      return true;
    },
    async remove(eventId) {
      events.delete(eventId);
    },
  };
  return { gateway, events };
}

const now = localToInstant('2026-12-01', '08:00', 'America/Bogota');

describe('sincronización con el calendario', () => {
  it('crea, actualiza, recrea y borra eventos según las tareas', async () => {
    const db = await createSqlJsDb();
    await migrate(db);
    const { gateway, events } = fakeCalendar();
    await createTask(db, { title: 'Cita', date: '2026-12-02', time: '10:00' }, 1, () => 'a');
    await createTask(db, { title: 'Mercado', date: '2026-12-03' }, 1, () => 'b');
    await createTask(db, { title: 'Pasada', date: '2026-11-20' }, 1, () => 'c');

    // Apagada: no toca nada.
    expect(await syncCalendar(db, gateway, now)).toEqual({
      created: 0,
      updated: 0,
      removed: 0,
      failed: 0,
    });

    await setPreferences(db, { calendar: { enabled: true, calendarId: 'cal1' } });
    expect(await syncCalendar(db, gateway, now)).toMatchObject({
      created: 2,
      updated: 0,
      removed: 0,
    });
    expect(events.get('ev1')).toMatchObject({
      title: 'Cita',
      calendarId: 'cal1',
      startDate: Date.UTC(2026, 11, 2, 15, 0), // 10:00 en Bogotá
      endDate: Date.UTC(2026, 11, 2, 15, 30),
    });
    expect(events.get('ev2')).toMatchObject({ title: 'Mercado', allDay: true });

    // Sin cambios: no hace nada.
    expect(await syncCalendar(db, gateway, now)).toMatchObject({
      created: 0,
      updated: 0,
      removed: 0,
    });

    // Editar la tarea actualiza su evento.
    await updateTask(db, 'a', { title: 'Cita médica', time: '11:00' }, 2);
    expect(await syncCalendar(db, gateway, now)).toMatchObject({ updated: 1 });
    expect(events.get('ev1')).toMatchObject({
      title: 'Cita médica',
      startDate: Date.UTC(2026, 11, 2, 16, 0),
    });

    // Si borraste el evento en Google Calendar, se crea de nuevo al siguiente cambio.
    events.delete('ev1');
    await updateTask(db, 'a', { title: 'Cita con el médico' }, 3);
    await syncCalendar(db, gateway, now);
    expect(events.get('ev3')).toMatchObject({ title: 'Cita con el médico' });

    // Cancelar o eliminar la tarea borra su evento.
    await cancelTask(db, 'b', 4);
    await createTask(db, { title: 'Temporal', date: '2026-12-04' }, 5, () => 'd');
    await syncCalendar(db, gateway, now);
    await deleteTask(db, 'd');
    expect(await syncCalendar(db, gateway, now)).toMatchObject({ removed: 1 });
    expect([...events.keys()]).toEqual(['ev3']);
    expect((await listCalendarLinks(db)).map(({ taskId }) => taskId)).toEqual(['a']);

    // Apagar la sincronización borra lo que Faro creó.
    expect(await removeAllEvents(db, gateway)).toBe(1);
    expect(events.size).toBe(0);
    expect(await listCalendarLinks(db)).toEqual([]);
  });
});
