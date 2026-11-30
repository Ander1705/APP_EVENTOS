import type { Db } from './database';

export type ThemeMode = 'system' | 'light' | 'dark';

export async function getSetting(db: Db, key: string): Promise<string | null> {
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM settings WHERE key = ?',
    [key],
  );
  return row?.value ?? null;
}

export async function setSetting(db: Db, key: string, value: string): Promise<void> {
  await db.runAsync(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    [key, value],
  );
}

export async function getThemeMode(db: Db): Promise<ThemeMode> {
  const value = await getSetting(db, 'theme');
  return value === 'light' || value === 'dark' || value === 'system' ? value : 'system';
}

export const setThemeMode = (db: Db, mode: ThemeMode) => setSetting(db, 'theme', mode);
