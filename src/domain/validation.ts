import type { TaskPatch } from './types';

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

export function normalizeName(name: string): string {
  return name
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('es');
}

export function isValidLocalDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const year = Number(value.slice(0, 4));
  const month = Number(value.slice(5, 7));
  const day = Number(value.slice(8, 10));
  const days = [
    31,
    year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ];
  return month >= 1 && month <= 12 && day >= 1 && day <= days[month - 1]!;
}

export function isValidLocalTime(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function validateTaskFields(
  fields: TaskPatch & { title?: string },
): TaskPatch & { title?: string } {
  const normalized = { ...fields };
  if (fields.title !== undefined) {
    normalized.title = fields.title.trim();
    if (!normalized.title) throw new ValidationError('Escribe qué tienes que hacer.');
    if (normalized.title.length > 200)
      throw new ValidationError('El título es muy largo (máximo 200 caracteres).');
  }
  if (fields.description !== undefined) normalized.description = fields.description?.trim() || null;
  if (fields.date !== undefined && !isValidLocalDate(fields.date))
    throw new ValidationError('Esa fecha no existe.');
  if (fields.time != null && !isValidLocalTime(fields.time))
    throw new ValidationError('Esa hora no existe.');
  if (
    fields.estimatedMinutes != null &&
    (!Number.isInteger(fields.estimatedMinutes) || fields.estimatedMinutes <= 0)
  ) {
    throw new ValidationError('El tiempo estimado debe ser mayor que cero.');
  }
  return normalized;
}
