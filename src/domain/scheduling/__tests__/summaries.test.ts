import { describe, expect, it } from '@jest/globals';
import { DEFAULT_PREFERENCES } from '../../preferences';
import { localToInstant } from '../time';
import { planSummaries, summaryContent } from '../summaries';

const B = (date: string, time: string) => localToInstant(date, time, 'America/Bogota');

describe('resúmenes', () => {
  it('planea resúmenes dentro de la ventana', () => {
    const planned = planSummaries(
      DEFAULT_PREFERENCES.summaries,
      '2026-11-30',
      B('2026-11-30', '10:00'),
      'America/Bogota',
      14,
    );
    expect(planned).toHaveLength(16);
    expect(planned[0]).toEqual({
      kind: 'noche',
      fireAt: B('2026-11-30', '21:00'),
      date: '2026-11-30',
    });
    expect(planned.filter(({ kind }) => kind === 'semana').map(({ fireAt }) => fireAt)).toEqual([
      B('2026-12-06', '20:00'),
      B('2026-12-13', '20:00'),
    ]);
    expect(planned.some(({ kind }) => kind === 'manana')).toBe(false);
    const morning = {
      ...DEFAULT_PREFERENCES.summaries,
      night: { ...DEFAULT_PREFERENCES.summaries.night, enabled: false },
      weekly: { ...DEFAULT_PREFERENCES.summaries.weekly, enabled: false },
      morning: { enabled: true, time: '07:00' as const },
    };
    const mornings = planSummaries(
      morning,
      '2026-11-30',
      B('2026-11-30', '10:00'),
      'America/Bogota',
      14,
    );
    expect(mornings).toHaveLength(14);
    expect(mornings[0]!.fireAt).toBe(B('2026-12-01', '07:00'));
    expect(mornings.at(-1)!.fireAt).toBe(B('2026-12-14', '07:00'));
  });

  it('describe listas y carga semanal', () => {
    expect(
      summaryContent('noche', [
        { title: 'Daily', date: '2026-12-01', time: '10:00' },
        { title: 'Cita EPS', date: '2026-12-01', time: '15:20' },
        { title: 'Pagar luz', date: '2026-12-01', time: null },
        { title: 'Gimnasio', date: '2026-12-01', time: '18:00' },
      ]),
    ).toEqual({
      title: 'Mañana tienes 4 tareas',
      body: 'Pagar luz (todo el día), Daily a las 10:00 a. m. y 2 más',
    });
    expect(
      summaryContent('noche', [
        { title: 'Daily', date: '2026-12-01', time: '10:00' },
        { title: 'Cita EPS', date: '2026-12-01', time: '15:20' },
      ]),
    ).toEqual({
      title: 'Mañana tienes 2 tareas',
      body: 'Daily a las 10:00 a. m. y Cita EPS a las 3:20 p. m.',
    });
    expect(
      summaryContent('manana', [{ title: 'Daily', date: '2026-12-01', time: '10:00' }]),
    ).toEqual({ title: 'Hoy tienes 1 tarea', body: 'Daily a las 10:00 a. m.' });
    expect(summaryContent('noche', [])).toBeNull();
    expect(
      summaryContent('semana', [
        { title: 'A', date: '2026-12-07', time: '09:00' },
        { title: 'B', date: '2026-12-07', time: null },
        { title: 'C', date: '2026-12-09', time: '10:00' },
      ]),
    ).toEqual({
      title: 'Esta semana tienes 3 tareas',
      body: 'El día más cargado es el lunes 7 con 2 tareas.',
    });
  });
});
