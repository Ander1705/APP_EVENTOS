import { describe, expect, test } from '@jest/globals';
import { countsByDate, dayDiscipline, monthCells, streaks } from '../discipline';

describe('disciplina e historial de días', () => {
  test('cuenta tareas planeadas y terminadas sin incluir canceladas', () => {
    expect(
      countsByDate([
        { date: '2026-12-01', status: 'hecha' },
        { date: '2026-12-01', status: 'pendiente' },
        { date: '2026-12-01', status: 'cancelada' },
        { date: '2026-12-02', status: 'hecha' },
      ]),
    ).toEqual({
      '2026-12-01': { planned: 2, done: 1 },
      '2026-12-02': { planned: 1, done: 1 },
    });
  });

  test('clasifica disciplina según meta y porcentaje', () => {
    expect(dayDiscipline({ planned: 4, done: 3 }, 3, 80)).toBe('parcial');
    expect(dayDiscipline({ planned: 5, done: 4 }, 3, 80)).toBe('cumplido');
    expect(dayDiscipline({ planned: 3, done: 3 }, 3, 80)).toBe('cumplido');
    expect(dayDiscipline({ planned: 2, done: 2 }, 3, 80)).toBe('parcial');
    expect(dayDiscipline({ planned: 0, done: 0 }, 3, 80)).toBe('vacio');
    expect(dayDiscipline({ planned: 6, done: 0 }, 3, 80)).toBe('vacio');
    expect(dayDiscipline(undefined, 3, 80)).toBe('vacio');
  });

  test('calcula rachas con días sin registro como vacíos', () => {
    const c = 'cumplido';
    const p = 'parcial';
    const v = 'vacio';
    const byDate = {
      '2026-12-01': c,
      '2026-12-02': c,
      '2026-12-03': p,
      '2026-12-04': c,
      '2026-12-05': c,
      '2026-12-06': v,
      '2026-12-07': c,
      '2026-12-08': c,
      '2026-12-09': c,
      '2026-12-10': c,
      '2026-12-11': c,
      '2026-12-12': c,
    } as const;
    expect(streaks(byDate, '2026-12-12')).toEqual({ current: 6, best: 6 });
    expect(streaks({ ...byDate, '2026-12-12': p }, '2026-12-12')).toEqual({ current: 5, best: 5 });
    expect(
      streaks(
        {
          '2026-12-01': c,
          '2026-12-02': c,
          '2026-12-03': c,
          '2026-12-05': c,
        },
        '2026-12-06',
      ),
    ).toEqual({ current: 1, best: 3 });
    expect(streaks({}, '2026-12-06')).toEqual({ current: 0, best: 0 });
  });

  test('genera cuadrículas mensuales que comienzan en lunes', () => {
    const december = monthCells(2026, 12);
    expect(december).toHaveLength(35);
    expect(december[0]).toBeNull();
    expect(december[1]).toBe('2026-12-01');
    expect(december[31]).toBe('2026-12-31');
    expect(december.slice(32)).toEqual([null, null, null]);

    const february = monthCells(2026, 2);
    expect(february).toHaveLength(35);
    expect(february[5]).toBeNull();
    expect(february[6]).toBe('2026-02-01');
    expect(february[33]).toBe('2026-02-28');
    expect(february[34]).toBeNull();
  });
});
