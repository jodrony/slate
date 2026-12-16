import { useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, DEFAULT_SETTINGS } from '../db/database';
import { configureStatusBar } from '../services/haptics';
import type { AppSettings } from '../types/models';

export function useTheme() {
  const settings = useLiveQuery(() => db.settings.get('default'), []);
  const theme: AppSettings['theme'] = settings?.theme ?? 'dark';

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.classList.remove('dark');
      root.classList.add('light');
    }

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        theme === 'dark' ? '#0b0d13' : '#eef3f9'
      );
    }

    void configureStatusBar(theme);
  }, [theme]);

  const setTheme = async (nextTheme: AppSettings['theme']) => {
    const existing = await db.settings.get('default');
    await db.settings.put({
      ...(existing ?? DEFAULT_SETTINGS),
      id: 'default',
      theme: nextTheme,
    });
  };

  const toggleTheme = async () => {
    await setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  return { theme, setTheme, toggleTheme };
}
