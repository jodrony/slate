import { useSettingsContext } from '../context/settingsStore';

export function useSettings() {
  const { settings, isNative, updateSettings } = useSettingsContext();
  return { settings, isNative, updateSettings };
}
