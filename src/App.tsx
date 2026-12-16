import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { AppShell, type NavTab } from './components/layout/AppShell';
import {
  ONBOARDING_STORAGE_KEY,
  WelcomeSheet,
} from './components/layout/WelcomeSheet';
import { db } from './db/database';
import { getTodayDateString } from './engine/dates';
import { useSettings } from './hooks/useSettings';
import { useTheme } from './hooks/useTheme';
import { HistoryPage } from './pages/HistoryPage';
import { SettingsPage } from './pages/SettingsPage';
import { TodayPage } from './pages/TodayPage';
import { WeekPage } from './pages/WeekPage';

export function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('today');
  const [selectedDate, setSelectedDate] = useState(() => getTodayDateString());
  const [weekSignal, setWeekSignal] = useState<'habits' | 'tasks'>('habits');
  const [onboardingCompleted, setOnboardingCompleted] = useState(
    () =>
      typeof window !== 'undefined' &&
      localStorage.getItem(ONBOARDING_STORAGE_KEY) === 'true'
  );

  useTheme();
  useSettings();

  const habitsCount = useLiveQuery(() => db.habits.count(), []);

  const showWelcome = habitsCount === 0 && !onboardingCompleted;

  const handleOpenWeek = (signal: 'habits' | 'tasks') => {
    setWeekSignal(signal);
    setActiveTab('week');
  };

  const handleOpenDateOnToday = (date: string) => {
    setSelectedDate(date);
    setActiveTab('today');
  };

  return (
    <AppShell activeTab={activeTab} onSelectTab={setActiveTab}>
      {activeTab === 'today' && (
        <TodayPage
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
          onOpenWeek={handleOpenWeek}
        />
      )}
      {activeTab === 'week' && (
        <WeekPage
          signal={weekSignal}
          onSignalChange={setWeekSignal}
          onOpenDateOnToday={handleOpenDateOnToday}
        />
      )}
      {activeTab === 'history' && (
        <HistoryPage onOpenDateOnToday={handleOpenDateOnToday} />
      )}
      {activeTab === 'settings' && <SettingsPage />}

      {showWelcome && (
        <WelcomeSheet onComplete={() => setOnboardingCompleted(true)} />
      )}
    </AppShell>
  );
}

export default App;
