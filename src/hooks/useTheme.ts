import { useSettingsContext } from '../context/settingsStore';

export function useTheme() {
  const { theme, setTheme, toggleTheme } = useSettingsContext();
  return { theme, setTheme, toggleTheme };
}
