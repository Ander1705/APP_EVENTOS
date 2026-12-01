import type { RecurrenceRule } from './recurrence';

const WEEKDAY_NAMES = [
  'lunes',
  'martes',
  'miércoles',
  'jueves',
  'viernes',
  'sábado',
  'domingo',
] as const;

const UNIT_LABELS = {
  day: ['día', 'días'],
  week: ['semana', 'semanas'],
  month: ['mes', 'meses'],
} as const;

function formatEvery(every: number, unit: 'day' | 'week' | 'month'): string {
  const [singular, plural] = UNIT_LABELS[unit];
  return every === 1 ? `Se repite cada ${singular}` : `Se repite cada ${every} ${plural}`;
}

export function describeRule(rule: RecurrenceRule): string {
  if (rule.type === 'daily') return formatEvery(rule.interval ?? 1, 'day');
  if (rule.type === 'custom') return formatEvery(rule.every, rule.unit);
  if (rule.type === 'monthly') {
    const suffix = rule.day >= 29 ? ' (o el último día)' : '';
    return `Se repite el ${rule.day} de cada mes${suffix}`;
  }
  const names = [...new Set(rule.days)]
    .sort((a, b) => a - b)
    .map((day) => WEEKDAY_NAMES[day - 1])
    .filter((name): name is (typeof WEEKDAY_NAMES)[number] => Boolean(name));
  if (names.length === 0) return 'Se repite cada semana';
  if (names.length === 1) return `Se repite cada ${names[0]}`;
  return `Se repite cada ${names.slice(0, -1).join(', ')} y ${names.at(-1)}`;
}
