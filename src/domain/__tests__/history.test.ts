import { describe, expect, test } from '@jest/globals';
import { groupByDay } from '../history';
import type { Task } from '../types';
import { localToInstant } from '../scheduling/time';

const B = (date: string, time: string) => localToInstant(date, time, 'America/Bogota');

function task(id: string, completedAt: number | null): Task {
  return {
    id,
    title: id,
    description: null,
    date: '2026-12-12',
    time: null,
    timezone: 'America/Bogota',
    categoryId: null,
    priority: 'media',
    status: 'hecha',
    estimatedMinutes: null,
    alarmMode: false,
    completedAt,
    cancelledAt: null,
    createdAt: 0,
    updatedAt: 0,
    snoozedUntil: null,
    recurrence: null,
    seriesId: null,
  };
}

describe('historial agrupado por día local', () => {
  test('agrupa según la fecha local y etiqueta los grupos en español', () => {
    const tasks = [
      task('hoy', B('2026-12-12', '09:00')),
      task('ayer', B('2026-12-11', '15:00')),
      task('lunes', B('2026-12-07', '18:00')),
      task('sin fecha', null),
    ];
    const groups = groupByDay(tasks, (item) => item.completedAt, '2026-12-12', 'America/Bogota');
    expect(groups.map(({ label }) => label)).toEqual(['Hoy', 'Ayer', 'Lunes 7 de diciembre']);
    expect(groups.map(({ tasks: grouped }) => grouped.map(({ id }) => id))).toEqual([
      ['hoy'],
      ['ayer'],
      ['lunes'],
    ]);
  });
});
