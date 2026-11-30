/** @jest-environment node */
import { isValidLocalDate, isValidLocalTime, normalizeName } from '../validation';
import { describe, expect, test } from '@jest/globals';

describe('validación de fechas y horas locales', () => {
  test('normaliza nombres sin tildes y espacios exteriores', () => {
    expect(normalizeName('  TRÁMITES ')).toBe('tramites');
    expect(normalizeName('Estudio')).toBe('estudio');
  });
  test.each([
    ['2026-12-04', true],
    ['2024-02-29', true],
    ['2026-02-29', false],
    ['2026-13-01', false],
    ['2026-1-01', false],
  ])('fecha %s', (value, expected) => {
    expect(isValidLocalDate(value)).toBe(expected);
  });
  test.each([
    ['00:00', true],
    ['23:59', true],
    ['24:00', false],
    ['7:00', false],
    ['12:60', false],
  ])('hora %s', (value, expected) => {
    expect(isValidLocalTime(value)).toBe(expected);
  });
});
