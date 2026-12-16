import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { AppShell, type NavTab } from './components/layout/AppShell';
import {
  ONBOARDING_STORAGE_KEY,
  WelcomeSheet,
} from './components/layout/WelcomeSheet';
import { SettingsProvider } from './context/SettingsContext';
import { db } from './db/database';
import { getTodayDateString } from './engine/dates';
import { HistoryPage } from './pages/HistoryPage';
import { SettingsPage } from './pages/SettingsPage';
import { TodayPage } from './pages/TodayPage';
import { WeekPage } from './pages/WeekPage';

const TAB_ORDER: NavTab[] = ['today', 'week', 'history', 'settings'];

function AppContent() {
  const [activeTab, setActiveTab] = useState<NavTab>('today');
  const [tabAnimClass, setTabAnimClass] = useState('');
  const [selectedDate, setSelectedDate] = useState(() => getTodayDateString());
  const [weekSignal, setWeekSignal] = useState<'habits' | 'tasks'>('habits');
  const [onboardingCompleted, setOnboardingCompleted] = useState(
    () =>
      typeof window !== 'undefined' &&
      localStorage.getItem(ONBOARDING_STORAGE_KEY) === 'true'
  );

  const habitsCount = useLiveQuery(() => db.habits.count(), []);

  const showWelcome = habitsCount === 0 && !onboardingCompleted;

  const navigateToTab = (nextTab: NavTab) => {
    if (nextTab === activeTab) return;
    const prevIdx = TAB_ORDER.indexOf(activeTab);
    const nextIdx = TAB_ORDER.indexOf(nextTab);
    setTabAnimClass(nextIdx > prevIdx ? 'animate-slide-right' : 'animate-slide-left');
    setActiveTab(nextTab);
  };

  const handleOpenWeek = (signal: 'habits' | 'tasks') => {
    setWeekSignal(signal);
    navigateToTab('week');
  };

  const handleOpenDateOnToday = (date: string) => {
    setSelectedDate(date);
    navigateToTab('today');
  };

  return (
    <AppShell
      activeTab={activeTab}
      tabAnimClass={tabAnimClass}
      onSelectTab={navigateToTab}
    >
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

      <WelcomeSheet
        isOpen={showWelcome}
        onComplete={() => setOnboardingCompleted(true)}
      />
    </AppShell>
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
