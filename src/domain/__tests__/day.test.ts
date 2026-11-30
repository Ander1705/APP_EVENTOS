import { describe, expect, it } from '@jest/globals';
import {
  addDays,
  assignTurns,
  dayLoad,
  formatDayTitle,
  formatDuration,
  formatTime12,
  getNextTask,
  getTaskMoment,
  relativeLabel,
  timeToMinutes,
  toLocalParts,
} from '../day';
import type { Task, TaskStatus } from '../types';

function task(
  id: string,
  time: string | null,
  status: TaskStatus = 'pendiente',
  date = '2026-12-04',
  estimatedMinutes: number | null = null,
): Task {
  return {
    id,
    title: id,
    description: null,
    date,
    time,
    timezone: 'America/Bogota',
    categoryId: null,
    priority: 'media',
    status,
    estimatedMinutes,
    alarmMode: false,
    completedAt: null,
    cancelledAt: null,
    createdAt: 0,
    updatedAt: 0,
  };
}

describe('lógica del día', () => {
  it('convierte instantes a fecha y minutos locales', () => {
    expect(toLocalParts(Date.UTC(2026, 11, 4, 20, 30), 'America/Bogota')).toEqual({
      date: '2026-12-04',
      minutes: 930,
    });
    expect(toLocalParts(Date.UTC(2026, 11, 5, 3, 0), 'America/Bogota')).toEqual({
      date: '2026-12-04',
      minutes: 1320,
    });
    expect(toLocalParts(Date.UTC(2026, 11, 5, 5, 0), 'America/Bogota')).toEqual({
      date: '2026-12-05',
      minutes: 0,
    });
  });

  it('convierte y suma fechas de calendario', () => {
    expect(timeToMinutes('15:30')).toBe(930);
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2024-02-28', 1)).toBe('2024-02-29');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('selecciona la siguiente tarea y asigna turnos estables', () => {
    const tasks = [
      task('B', null),
      task('C', '08:30', 'hecha'),
      task('E', '08:30'),
      task('A', '15:00'),
    ];
    expect(getNextTask(tasks)?.id).toBe('E');
    expect([...assignTurns(tasks)]).toEqual([
      ['B', 1],
      ['C', 2],
      ['E', 3],
      ['A', 4],
    ]);
    expect(
      getNextTask([tasks[0]!, tasks[1]!, task('E', '08:30', 'hecha'), task('A', '15:00', 'hecha')])
        ?.id,
    ).toBe('B');
    expect(
      getNextTask([task('done', null, 'hecha'), task('cancel', '10:00', 'cancelada')]),
    ).toBeNull();
  });

  it('determina el estado visible de cada tarea', () => {
    expect(getTaskMoment(task('done', null, 'hecha'), '2026-12-04', null)).toBe('hecha');
    expect(getTaskMoment(task('cancel', null, 'cancelada'), '2026-12-04', null)).toBe('cancelada');
    expect(getTaskMoment(task('old', null, 'pendiente', '2026-12-03'), '2026-12-04', null)).toBe(
      'vencida',
    );
    expect(getTaskMoment(task('next', null), '2026-12-04', 'next')).toBe('ahora');
    expect(getTaskMoment(task('other', null), '2026-12-04', 'next')).toBe('pendiente');
  });

  it('formatea duraciones relativas', () => {
    expect(relativeLabel(930, 905)).toBe('en 25 min');
    expect(relativeLabel(930, 930)).toBe('ahora');
    expect(relativeLabel(930, 950)).toBe('hace 20 min');
    expect(relativeLabel(1100, 925)).toBe('en 2 h 55 min');
    expect(relativeLabel(600, 480)).toBe('en 2 h');
    expect(relativeLabel(480, 600)).toBe('hace 2 h');
    expect(formatDuration(15)).toBe('15 min');
    expect(formatDuration(60)).toBe('1 h');
    expect(formatDuration(260)).toBe('4 h 20 min');
    expect(formatDuration(0)).toBe('0 min');
  });

  it('calcula carga del día excluyendo canceladas', () => {
    expect(
      dayLoad([
        task('p1', null, 'pendiente', undefined, 60),
        task('done', null, 'hecha', undefined, 30),
        task('cancel', null, 'cancelada', undefined, 120),
        task('p2', null),
      ]),
    ).toEqual({ count: 3, minutes: 90, overloaded: false });
    expect(
      dayLoad([
        task('a', null, 'pendiente', undefined, 300),
        task('b', null, 'pendiente', undefined, 200),
      ]),
    ).toEqual({ count: 2, minutes: 500, overloaded: true });
    expect(dayLoad([task('a', null, 'pendiente', undefined, 480)]).overloaded).toBe(false);
  });

  it('formatea hora y título en español', () => {
    expect(formatTime12('15:20')).toBe('3:20 p. m.');
    expect(formatTime12('00:05')).toBe('12:05 a. m.');
    expect(formatTime12('12:00')).toBe('12:00 p. m.');
    expect(formatTime12('09:00')).toBe('9:00 a. m.');
    expect(formatDayTitle('2026-11-30')).toBe('Lunes 30 de noviembre');
    expect(formatDayTitle('2026-12-04')).toBe('Viernes 4 de diciembre');
    expect(formatDayTitle('2027-01-01')).toBe('Viernes 1 de enero');
    expect(formatDayTitle('2026-12-06')).toBe('Domingo 6 de diciembre');
  });
});
