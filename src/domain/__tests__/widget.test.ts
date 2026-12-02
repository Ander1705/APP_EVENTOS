import { describe, expect, it } from '@jest/globals';
import type { Task } from '../types';
import { widgetTasks } from '../widget';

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

describe('widgetTasks', () => {
  it('ordena hoy (con hora primero) y luego mañana, sin hechas ni otros días', () => {
    const today = '2026-12-02';
    const result = widgetTasks(
      [
        makeTask('recibo', { title: 'Pagar recibo', date: today }),
        makeTask('clase', { title: 'Salir a clase', date: today, time: '10:00' }),
        makeTask('desayuno', { title: 'Desayuno', date: today, time: '07:30', alarmMode: true }),
        makeTask('gym', { title: 'Gimnasio', date: today, time: '06:00', status: 'hecha' }),
        makeTask('cita', { title: 'Cita', date: '2026-12-03', time: '15:00' }),
        makeTask('lejos', { title: 'Otra', date: '2026-12-04', time: '09:00' }),
      ],
      today,
    );
    expect(result).toEqual([
      { id: 'desayuno', title: 'Desayuno', date: today, time: '7:30 a. m.', alarm: true },
      { id: 'clase', title: 'Salir a clase', date: today, time: '10:00 a. m.', alarm: false },
      { id: 'recibo', title: 'Pagar recibo', date: today, time: null, alarm: false },
      { id: 'cita', title: 'Cita', date: '2026-12-03', time: '3:00 p. m.', alarm: false },
    ]);
  });

  it('sin tareas devuelve una lista vacía', () => {
    expect(widgetTasks([], '2026-12-02')).toEqual([]);
  });
});
