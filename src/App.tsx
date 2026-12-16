import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { MotionConfig } from 'motion/react';
import { AppShell, type NavTab } from './components/layout/AppShell';
import {
  ONBOARDING_STORAGE_KEY,
  WelcomeSheet,
} from './components/layout/WelcomeSheet';
import { SettingsProvider } from './context/SettingsContext';
import { useSettingsContext } from './context/settingsStore';
import { db } from './db/database';
import { getTodayDateString } from './engine/dates';
import { HistoryPage } from './pages/HistoryPage';
import { SettingsPage } from './pages/SettingsPage';
import { TodayPage } from './pages/TodayPage';
import { WeekPage } from './pages/WeekPage';

function AppContent() {
  const { settings } = useSettingsContext();
  const [activeTab, setActiveTab] = useState<NavTab>('today');
  const [selectedDate, setSelectedDate] = useState(() => getTodayDateString());
  const [weekSignal, setWeekSignal] = useState<'habits' | 'tasks'>('habits');
  const [onboardingCompleted, setOnboardingCompleted] = useState(
    () =>
      typeof window !== 'undefined' &&
      localStorage.getItem(ONBOARDING_STORAGE_KEY) === 'true'
  );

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

  const tabs = useMemo(
    () => ({
      today: (
        <TodayPage
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
          onOpenWeek={handleOpenWeek}
        />
      ),
      week: (
        <WeekPage
          signal={weekSignal}
          onSignalChange={setWeekSignal}
          onOpenDateOnToday={handleOpenDateOnToday}
        />
      ),
      history: <HistoryPage onOpenDateOnToday={handleOpenDateOnToday} />,
      settings: <SettingsPage />,
    }),
    [selectedDate, weekSignal]
  );

  const motionMode = settings.motionMode ?? 'fluid';

  return (
    <MotionConfig reducedMotion={motionMode === 'off' ? 'always' : 'user'}>
      <AppShell
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        tabs={tabs}
        overlay={
          <WelcomeSheet
            isOpen={showWelcome}
            onComplete={() => setOnboardingCompleted(true)}
          />
        }
      />
    </MotionConfig>
  );
}

export function App() {
  return (
    <SettingsProvider>
      <AppContent />
    </SettingsProvider>
  );
}

export default App;
