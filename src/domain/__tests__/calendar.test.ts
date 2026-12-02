import { describe, expect, test } from '@jest/globals';
import { draftSignature, eventDraft, planCalendarSync, type CalendarLink } from '../calendar';
import type { Task } from '../types';

function makeTask(id: string, overrides: Partial<Task> & Pick<Task, 'title' | 'date'>): Task {
  return {
    id,
    description: null,
    time: null,
    timezone: 'America/Bogota',
    categoryId: null,
    priority: 'media',
    status: 'pendiente',
    estimatedMinutes: null,
    alarmMode: false,
    completedAt: null,
    cancelledAt: null,
    createdAt: 0,
    updatedAt: 0,
    snoozedUntil: null,
    recurrence: null,
    seriesId: null,
    ...overrides,
  };
}

const link = (task: Task, overrides: Partial<CalendarLink> = {}): CalendarLink => ({
  taskId: task.id,
  eventId: `ev-${task.id}`,
  calendarId: 'cal1',
  signature: draftSignature(eventDraft(task)),
  status: task.status,
  ...overrides,
});

describe('calendario', () => {
  test('tarea con hora: viernes 4 de diciembre a las 3:00 p. m. en Bogotá (UTC-5)', () => {
    const task = makeTask('a', {
      title: 'Pagar recibo',
      date: '2026-12-04',
      time: '15:00',
      estimatedMinutes: 45,
      description: 'Llevar la factura',
    });
    expect(eventDraft(task)).toEqual({
      title: 'Pagar recibo',
      notes: 'Llevar la factura',
      allDay: false,
      startDate: Date.UTC(2026, 11, 4, 20, 0), // 15:00 en Bogotá = 20:00 UTC
      endDate: Date.UTC(2026, 11, 4, 20, 45),
      timeZone: 'America/Bogota',
    });
    // Sin tiempo estimado dura 30 minutos.
    expect(eventDraft({ ...task, estimatedMinutes: null }).endDate).toBe(
      Date.UTC(2026, 11, 4, 20, 30),
    );
  });

  test('todo el día: medianoche UTC a medianoche UTC del día siguiente, también a fin de año', () => {
    const draft = eventDraft(makeTask('b', { title: 'Cierre', date: '2026-12-31' }));
    expect(draft).toMatchObject({
      allDay: true,
      startDate: Date.UTC(2026, 11, 31),
      endDate: Date.UTC(2027, 0, 1),
      timeZone: 'UTC',
      notes: '',
    });
  });

  test('plan: crea lo nuevo de hoy en adelante, actualiza lo que cambió y borra lo cancelado o eliminado', () => {
    const today = '2026-12-01';
    const pasada = makeTask('p', { title: 'Ayer', date: '2026-11-30' });
    const nueva = makeTask('n', { title: 'Nueva', date: '2026-12-02', time: '09:00' });
    const igual = makeTask('i', { title: 'Igual', date: '2026-12-03' });
    const cambiada = makeTask('c', { title: 'Nuevo título', date: '2026-12-03' });
    const hecha = makeTask('h', { title: 'Hecha', date: '2026-12-01', status: 'hecha' });
    const cancelada = makeTask('x', {
      title: 'Cancelada',
      date: '2026-12-05',
      status: 'cancelada',
    });
    const links = [
      link(igual),
      link(cambiada, { signature: 'vieja' }),
      link(hecha),
      link(cancelada),
      { ...link(makeTask('borrada', { title: 'B', date: '2026-12-06' })), status: null },
    ];
    const plan = planCalendarSync(
      [pasada, nueva, igual, cambiada, hecha, cancelada],
      links,
      'cal1',
      today,
    );
    expect(plan.create.map(({ task }) => task.id)).toEqual(['n']);
    expect(plan.update.map(({ task, eventId }) => [task.id, eventId])).toEqual([['c', 'ev-c']]);
    expect(plan.remove.map(({ taskId }) => taskId)).toEqual(['x', 'borrada']);
  });

  test('plan: al cambiar de calendario borra en el viejo y crea en el nuevo', () => {
    const task = makeTask('a', { title: 'Cita', date: '2026-12-02', time: '10:00' });
    const plan = planCalendarSync(
      [task],
      [link(task, { calendarId: 'viejo' })],
      'nuevo',
      '2026-12-01',
    );
    expect(plan.remove.map(({ eventId }) => eventId)).toEqual(['ev-a']);
    expect(plan.create.map(({ task: item }) => item.id)).toEqual(['a']);
    expect(plan.update).toEqual([]);
  });
});
