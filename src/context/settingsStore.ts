import { createContext, useContext } from 'react';
import type { AppSettings } from '../types/models';

export interface SettingsContextValue {
  settings: AppSettings;
  isNative: boolean;
  updateSettings: (
    patch: Partial<Omit<AppSettings, 'id'>>
  ) => Promise<AppSettings>;
  theme: AppSettings['theme'];
  setTheme: (theme: AppSettings['theme']) => Promise<void>;
  toggleTheme: () => Promise<void>;
}

export const SettingsContext = createContext<SettingsContextValue | null>(null);

export function useSettingsContext(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error('useSettingsContext must be used inside SettingsProvider');
  }
  return ctx;
}
