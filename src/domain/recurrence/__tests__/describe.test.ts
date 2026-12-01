import { describe, expect, it } from '@jest/globals';
import { describeRule } from '../describe';
import type { RecurrenceRule } from '../recurrence';

describe('describeRule', () => {
  it.each<[RecurrenceRule, string]>([
    [{ type: 'daily' }, 'Se repite cada día'],
    [{ type: 'daily', interval: 2 }, 'Se repite cada 2 días'],
    [{ type: 'weekly', days: [1, 4] }, 'Se repite cada lunes y jueves'],
    [{ type: 'weekly', days: [6, 7] }, 'Se repite cada sábado y domingo'],
    [{ type: 'weekly', days: [3] }, 'Se repite cada miércoles'],
    [{ type: 'weekly', days: [3, 1, 2] }, 'Se repite cada lunes, martes y miércoles'],
    [{ type: 'monthly', day: 5 }, 'Se repite el 5 de cada mes'],
    [{ type: 'monthly', day: 29 }, 'Se repite el 29 de cada mes (o el último día)'],
    [{ type: 'monthly', day: 30 }, 'Se repite el 30 de cada mes (o el último día)'],
    [{ type: 'monthly', day: 31 }, 'Se repite el 31 de cada mes (o el último día)'],
    [{ type: 'custom', every: 2, unit: 'week' }, 'Se repite cada 2 semanas'],
    [{ type: 'custom', every: 3, unit: 'month' }, 'Se repite cada 3 meses'],
    [{ type: 'custom', every: 1, unit: 'day' }, 'Se repite cada día'],
    [{ type: 'custom', every: 1, unit: 'week' }, 'Se repite cada semana'],
    [{ type: 'custom', every: 1, unit: 'month' }, 'Se repite cada mes'],
  ])('describe %o', (rule, expected) => {
    expect(describeRule(rule)).toBe(expected);
  });
});
