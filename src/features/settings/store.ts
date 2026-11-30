import { create } from 'zustand';
import { getThemeMode, setThemeMode as saveThemeMode, type ThemeMode } from '../../data/settings';
import type { Db } from '../../data/database';

type SettingsState = {
  themeMode: ThemeMode;
  load: (db: Db) => Promise<void>;
  setThemeMode: (db: Db, mode: ThemeMode) => Promise<void>;
};

export const useSettingsStore = create<SettingsState>((set) => ({
  themeMode: 'system',
  load: async (db) => set({ themeMode: await getThemeMode(db) }),
  setThemeMode: async (db, mode) => {
    await saveThemeMode(db, mode);
    set({ themeMode: mode });
  },
}));
