import { describe, expect, it } from '@jest/globals';
import { localToInstant } from '../time';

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
