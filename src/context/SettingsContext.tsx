import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, DEFAULT_SETTINGS } from '../db/database';
import { configureStatusBar, HapticManager } from '../services/haptics';
import {
  isNativeNotificationSupported,
  syncEveningReminder,
} from '../services/notifications';
import {
  SettingsContext,
  type SettingsContextValue,
} from './settingsStore';
import type { AppSettings, MotionMode } from '../types/models';

const SETTINGS_CACHE_KEY = 'slate-settings-cache';

function buildDefaultSettings(isNative: boolean): AppSettings {
  return {
    ...DEFAULT_SETTINGS,
    reminderEnabled: isNative ? true : DEFAULT_SETTINGS.reminderEnabled,
    hapticsEnabled: true,
    motionMode: 'fluid',
  };
}

function normalizeSettings(
  raw: Partial<AppSettings> | null | undefined,
  isNative: boolean
): AppSettings {
  const base = buildDefaultSettings(isNative);
  if (!raw) return base;

  const motionMode: MotionMode =
    raw.motionMode === 'reduced' || raw.motionMode === 'off'
      ? raw.motionMode
      : 'fluid';

  return {
    id: 'default',
    theme: raw.theme === 'light' ? 'light' : 'dark',
    reminderEnabled:
      typeof raw.reminderEnabled === 'boolean'
        ? raw.reminderEnabled
        : base.reminderEnabled,
    reminderTime:
      typeof raw.reminderTime === 'string' && /^\d{2}:\d{2}$/.test(raw.reminderTime)
        ? raw.reminderTime
        : base.reminderTime,
    hapticsEnabled:
      typeof raw.hapticsEnabled === 'boolean' ? raw.hapticsEnabled : true,
    motionMode,
    autoSortCompleted:
      typeof raw.autoSortCompleted === 'boolean' ? raw.autoSortCompleted : true,
  };
}

function readCachedSettings(isNative: boolean): AppSettings {
  if (typeof window === 'undefined') {
    return buildDefaultSettings(isNative);
  }
  try {
    const raw = window.localStorage.getItem(SETTINGS_CACHE_KEY);
    if (!raw) return buildDefaultSettings(isNative);
    return normalizeSettings(JSON.parse(raw) as Partial<AppSettings>, isNative);
  } catch {
    return buildDefaultSettings(isNative);
  }
}

function writeCachedSettings(settings: AppSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SETTINGS_CACHE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota issues
  }
}

function areSettingsEqual(a: AppSettings, b: AppSettings): boolean {
  return (
    a.theme === b.theme &&
    a.reminderEnabled === b.reminderEnabled &&
    a.reminderTime === b.reminderTime &&
    (a.hapticsEnabled ?? true) === (b.hapticsEnabled ?? true) &&
    (a.motionMode ?? 'fluid') === (b.motionMode ?? 'fluid') &&
    (a.autoSortCompleted ?? true) === (b.autoSortCompleted ?? true)
  );
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const isNative = isNativeNotificationSupported();
  const [settings, setSettings] = useState<AppSettings>(() => {
    const initial = readCachedSettings(isNative);
    HapticManager.setEnabled(initial.hapticsEnabled ?? true);
    return initial;
  });

  const dbSettings = useLiveQuery(() => db.settings.get('default'), []);

  useEffect(() => {
    if (!dbSettings) return;
    const normalized = normalizeSettings(dbSettings, isNative);
    writeCachedSettings(normalized);
    HapticManager.setEnabled(normalized.hapticsEnabled ?? true);
    const rafId = requestAnimationFrame(() => {
      setSettings((prev) =>
        areSettingsEqual(prev, normalized) ? prev : normalized
      );
    });
    return () => cancelAnimationFrame(rafId);
  }, [dbSettings, isNative]);

  // Apply theme, motionMode, and statusBar to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.classList.remove('dark');
      root.classList.add('light');
    }

    root.setAttribute('data-motion', settings.motionMode ?? 'fluid');

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        settings.theme === 'dark' ? '#0b0d13' : '#eef3f9'
      );
    }

    void configureStatusBar(settings.theme);
  }, [settings.theme, settings.motionMode]);

  // Sync HapticManager & native evening reminder
  useEffect(() => {
    HapticManager.setEnabled(settings.hapticsEnabled ?? true);
  }, [settings.hapticsEnabled]);

  useEffect(() => {
    if (!isNative) return;
    void syncEveningReminder(settings.reminderEnabled, settings.reminderTime);
  }, [isNative, settings.reminderEnabled, settings.reminderTime]);

  const updateSettings = useCallback(
    async (patch: Partial<Omit<AppSettings, 'id'>>) => {
      const next = normalizeSettings({ ...settings, ...patch }, isNative);
      setSettings(next);
      writeCachedSettings(next);
      HapticManager.setEnabled(next.hapticsEnabled ?? true);
      await db.settings.put(next);
      return next;
    },
    [settings, isNative]
  );

  const setTheme = useCallback(
    async (nextTheme: AppSettings['theme']) => {
      await updateSettings({ theme: nextTheme });
    },
    [updateSettings]
  );

  const toggleTheme = useCallback(async () => {
    await updateSettings({
      theme: settings.theme === 'dark' ? 'light' : 'dark',
    });
  }, [settings.theme, updateSettings]);

  const value = useMemo<SettingsContextValue>(
    () => ({
      settings,
      isNative,
      updateSettings,
      theme: settings.theme,
      setTheme,
      toggleTheme,
    }),
    [settings, isNative, updateSettings, setTheme, toggleTheme]
  );

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
}
