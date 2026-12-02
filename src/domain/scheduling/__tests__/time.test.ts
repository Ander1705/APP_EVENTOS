import { describe, expect, it } from '@jest/globals';
import { clockAlarmFor, localToInstant } from '../time';

describe('localToInstant', () => {
  it.each([
    ['2026-12-04', '08:50', 'America/Bogota', Date.UTC(2026, 11, 4, 13, 50)],
    ['2026-03-08', '03:30', 'America/New_York', Date.UTC(2026, 2, 8, 7, 30)],
    ['2026-03-08', '01:30', 'America/New_York', Date.UTC(2026, 2, 8, 6, 30)],
    ['2026-03-08', '02:30', 'America/New_York', Date.UTC(2026, 2, 8, 7, 30)],
    ['2026-11-01', '01:30', 'America/New_York', Date.UTC(2026, 10, 1, 5, 30)],
  ])('convierte %s %s en %s', (date, time, zone, expected) => {
    expect(localToInstant(date, time, zone)).toBe(expected);
  });
});

describe('clockAlarmFor', () => {
  // Martes 1 de diciembre de 2026, 8:00 a. m. en Bogotá.
  const now = Date.UTC(2026, 11, 1, 13, 0);
  const task = (date: string, time: string | null) => ({
    date,
    time,
    timezone: 'America/Bogota',
  });
  it.each([
    ['hoy 3:00 p. m.', task('2026-12-01', '15:00'), { hour: 15, minutes: 0 }],
    ['mañana 7:30 a. m. (en 23,5 h)', task('2026-12-02', '07:30'), { hour: 7, minutes: 30 }],
    ['mañana 8:00 a. m. (justo 24 h)', task('2026-12-02', '08:00'), { hour: 8, minutes: 0 }],
    ['mañana 8:01 a. m. (más de 24 h)', task('2026-12-02', '08:01'), null],
    ['hoy 7:00 a. m. (ya pasó)', task('2026-12-01', '07:00'), null],
    ['hoy 8:00 a. m. (es ahora)', task('2026-12-01', '08:00'), null],
    ['todo el día', task('2026-12-01', null), null],
  ])('%s', (_label, value, expected) => {
    expect(clockAlarmFor(value, now)).toEqual(expected);
  });
});
