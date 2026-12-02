import { DEFAULT_PREFERENCES, validatePreferences } from '../domain/preferences';
import type { Preferences } from '../domain/preferences';
import type { Db } from './database';
import { getSetting, setSetting } from './settings';

const KEY = 'preferences';

export async function getPreferences(db: Db): Promise<Preferences> {
  const raw = await getSetting(db, KEY);
  if (!raw) return DEFAULT_PREFERENCES;
  try {
    const value = JSON.parse(raw) as Partial<Preferences>;
    return {
      ...DEFAULT_PREFERENCES,
      ...value,
      insistent: { ...DEFAULT_PREFERENCES.insistent, ...value.insistent },
      quietHours: { ...DEFAULT_PREFERENCES.quietHours, ...value.quietHours },
      summaries: {
        night: { ...DEFAULT_PREFERENCES.summaries.night, ...value.summaries?.night },
        morning: { ...DEFAULT_PREFERENCES.summaries.morning, ...value.summaries?.morning },
        weekly: { ...DEFAULT_PREFERENCES.summaries.weekly, ...value.summaries?.weekly },
      },
      discipline: { ...DEFAULT_PREFERENCES.discipline, ...value.discipline },
      manualChecks: { ...DEFAULT_PREFERENCES.manualChecks, ...value.manualChecks },
      calendar: { ...DEFAULT_PREFERENCES.calendar, ...value.calendar },
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export async function setPreferences(db: Db, patch: Partial<Preferences>): Promise<Preferences> {
  const current = await getPreferences(db);
  const next = { ...current, ...patch };
  validatePreferences(next);
  await setSetting(db, KEY, JSON.stringify(next));
  return next;
}
