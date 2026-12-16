import { useCallback, useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, DEFAULT_SETTINGS } from '../db/database';
import {
  isNativeNotificationSupported,
  syncEveningReminder,
} from '../services/notifications';
import type { AppSettings } from '../types/models';

export function useSettings() {
  const stored = useLiveQuery(() => db.settings.get('default'), []);
  const isNative = isNativeNotificationSupported();

  const settings: AppSettings = stored ?? {
    ...DEFAULT_SETTINGS,
    reminderEnabled: isNative ? true : DEFAULT_SETTINGS.reminderEnabled,
  };

  useEffect(() => {
    if (!isNative) return;
    void syncEveningReminder(settings.reminderEnabled, settings.reminderTime);
  }, [isNative, settings.reminderEnabled, settings.reminderTime]);

  const updateSettings = useCallback(
    async (patch: Partial<Omit<AppSettings, 'id'>>) => {
      const existing = await db.settings.get('default');
      const next: AppSettings = {
        ...(existing ?? {
          ...DEFAULT_SETTINGS,
          reminderEnabled: isNative ? true : DEFAULT_SETTINGS.reminderEnabled,
        }),
        ...patch,
        id: 'default',
      };
      await db.settings.put(next);
      return next;
    },
    [isNative]
  );

  return {
    settings,
    isNative,
    updateSettings,
  };
}
