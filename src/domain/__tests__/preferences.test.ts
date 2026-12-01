import { describe, expect, it } from '@jest/globals';
import { DEFAULT_PREFERENCES, toReminderSettings, validatePreferences } from '../preferences';
import { DEFAULT_REMINDER_SETTINGS } from '../scheduling/reminders';

describe('preferencias', () => {
  it('convierte preferencias en configuración de avisos', () => {
    expect(toReminderSettings(DEFAULT_PREFERENCES)).toEqual(DEFAULT_REMINDER_SETTINGS);
    expect(
      toReminderSettings({
        ...DEFAULT_PREFERENCES,
        quietHours: { ...DEFAULT_PREFERENCES.quietHours, enabled: false },
      }).quietHours,
    ).toBeNull();
    expect(
      toReminderSettings({
        ...DEFAULT_PREFERENCES,
        insistent: { ...DEFAULT_PREFERENCES.insistent, enabled: false },
      }).insistent.enabled,
    ).toBe(false);
  });

  it('valida la meta y el horario silencioso', () => {
    expect(() => validatePreferences(DEFAULT_PREFERENCES)).not.toThrow();
    for (const goal of [0, 11]) {
      expect(() =>
        validatePreferences({ ...DEFAULT_PREFERENCES, discipline: { goal, percent: 80 } }),
      ).toThrow('La meta debe estar entre 1 y 10.');
    }
    expect(() =>
      validatePreferences({
        ...DEFAULT_PREFERENCES,
        quietHours: { enabled: true, start: '22:00', end: '22:00' },
      }),
    ).toThrow('El horario silencioso debe tener inicio y fin distintos.');
  });
});
