import { create } from 'zustand';
import { getThemeMode, setThemeMode as saveThemeMode, type ThemeMode } from '../../data/settings';
import type { Db } from '../../data/database';
import {
  getNotificationPermission,
  openNotificationSettings,
  requestNotificationPermission,
} from '../../services/notifications';
import type { NotificationPermission } from '../../services/notifications';

type SettingsState = {
  themeMode: ThemeMode;
  notificationPermission: NotificationPermission | null;
  load: (db: Db) => Promise<void>;
  setThemeMode: (db: Db, mode: ThemeMode) => Promise<void>;
  loadNotificationPermission: () => Promise<void>;
  askNotificationPermission: () => Promise<void>;
  askIfUndetermined: () => Promise<void>;
};

export const useSettingsStore = create<SettingsState>((set) => ({
  themeMode: 'system',
  notificationPermission: null,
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
}));
