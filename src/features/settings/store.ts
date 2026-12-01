import { create } from 'zustand';
import { getThemeMode, setThemeMode as saveThemeMode, type ThemeMode } from '../../data/settings';
import type { Db } from '../../data/database';
import {
  getNotificationPermission,
  openNotificationSettings,
  requestNotificationPermission,
} from '../../services/notifications';
import type { NotificationPermission } from '../../services/notifications';
import { DEFAULT_PREFERENCES } from '../../domain/preferences';
import type { Preferences } from '../../domain/preferences';
import { getPreferences, setPreferences } from '../../data/preferences';
import { ValidationError } from '../../domain/validation';
import { requestReminderSync } from '../reminders';
import { alarmHealth } from '../../domain/health';
import type { HealthInput } from '../../domain/health';
import { readHealthInput } from '../../services/alarmHealth';

type SettingsState = {
  themeMode: ThemeMode;
  notificationPermission: NotificationPermission | null;
  load: (db: Db) => Promise<void>;
  setThemeMode: (db: Db, mode: ThemeMode) => Promise<void>;
  loadNotificationPermission: () => Promise<void>;
  askNotificationPermission: () => Promise<void>;
  askIfUndetermined: () => Promise<void>;
  preferences: Preferences;
  preferencesError: string | null;
  loadPreferences: (db: Db) => Promise<void>;
  updatePreferences: (db: Db, patch: Partial<Preferences>) => Promise<void>;
  clearPreferencesError: () => void;
  health: ReturnType<typeof alarmHealth> | null;
  healthInput: HealthInput | null;
  refreshHealth: () => Promise<void>;
};

export const useSettingsStore = create<SettingsState>((set) => ({
  themeMode: 'system',
  notificationPermission: null,
  preferences: DEFAULT_PREFERENCES,
  preferencesError: null,
  health: null,
  healthInput: null,
  load: async (db) => set({ themeMode: await getThemeMode(db) }),
  loadNotificationPermission: async () => {
    set({ notificationPermission: await getNotificationPermission() });
  },
  askNotificationPermission: async () => {
    const current = await getNotificationPermission();
    if (current === 'undetermined' || current === 'denied') await requestNotificationPermission();
    else if (current === 'blocked') await openNotificationSettings();
    set({ notificationPermission: await getNotificationPermission() });
  },
  askIfUndetermined: async () => {
    const current = await getNotificationPermission();
    if (current === 'undetermined') await requestNotificationPermission();
    set({ notificationPermission: await getNotificationPermission() });
  },
  setThemeMode: async (db, mode) => {
    await saveThemeMode(db, mode);
    set({ themeMode: mode });
  },
  loadPreferences: async (db) => set({ preferences: await getPreferences(db) }),
  updatePreferences: async (db, patch) => {
    try {
      const preferences = await setPreferences(db, patch);
      set({ preferences, preferencesError: null });
      await requestReminderSync(db);
    } catch (error) {
      if (error instanceof ValidationError) set({ preferencesError: error.message });
      else throw error;
    }
  },
  clearPreferencesError: () => set({ preferencesError: null }),
  refreshHealth: async () => {
    const manual = useSettingsStore.getState().preferences.manualChecks;
    const healthInput = await readHealthInput(manual);
    set({ healthInput, health: alarmHealth(healthInput) });
  },
}));
