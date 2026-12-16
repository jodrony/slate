import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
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
import { TodayPage, type TodaySegmentRequest } from './pages/TodayPage';
import { WeekPage } from './pages/WeekPage';

interface ParsedShortcutParams {
  tab?: NavTab;
  segment?: 'habits' | 'todo';
  focusTaskInput?: boolean;
}

function parseShortcutUrl(rawUrl: string): ParsedShortcutParams | null {
  try {
    const url = new URL(rawUrl);
    const params = url.searchParams;
    const tabParam = params.get('tab');
    const segParam = params.get('segment');
    const actionParam = params.get('action');

    const validTabs: NavTab[] = ['today', 'week', 'history', 'settings'];
    const tab = validTabs.includes(tabParam as NavTab)
      ? (tabParam as NavTab)
      : undefined;
    const segment =
      segParam === 'todo' || segParam === 'habits' ? segParam : undefined;
    const focusTaskInput = actionParam === 'new-task';

    if (!tab && !segment && !focusTaskInput) return null;
    return { tab, segment, focusTaskInput };
  } catch {
    return null;
  }
}

function AppContent() {
  const { settings } = useSettingsContext();
  const [activeTab, setActiveTab] = useState<NavTab>('today');
  const [activationCounts, setActivationCounts] = useState<
    Record<NavTab, number>
  >({
    today: 0,
    week: 0,
    history: 0,
    settings: 0,
  });
  const [selectedDate, setSelectedDate] = useState(() => getTodayDateString());
  const [weekSignal, setWeekSignal] = useState<'habits' | 'tasks'>('habits');
  const [segmentRequest, setSegmentRequest] =
    useState<TodaySegmentRequest | null>(null);
  const nonceRef = useRef(1);
  const [onboardingCompleted, setOnboardingCompleted] = useState(
    () =>
      typeof window !== 'undefined' &&
      localStorage.getItem(ONBOARDING_STORAGE_KEY) === 'true'
  );

  const habitsCount = useLiveQuery(() => db.habits.count(), []);

  const showWelcome = habitsCount === 0 && !onboardingCompleted;

  const selectTab = useCallback(
    (nextTab: NavTab) => {
      if (nextTab === activeTab) return;
      setActiveTab(nextTab);
      setActivationCounts((counts) => ({
        ...counts,
        [nextTab]: counts[nextTab] + 1,
      }));
    },
    [activeTab]
  );

  const applyShortcutUrl = useCallback(
    (rawUrl: string) => {
      const parsed = parseShortcutUrl(rawUrl);
      if (!parsed) return;

      const targetTab = parsed.tab ?? 'today';
      if (targetTab === 'today') {
        setSelectedDate(getTodayDateString());
      }
      selectTab(targetTab);

      if (parsed.segment || parsed.focusTaskInput) {
        nonceRef.current += 1;
        setSegmentRequest({
          segment: parsed.focusTaskInput
            ? 'todo'
            : (parsed.segment ?? 'habits'),
          nonce: nonceRef.current,
          focusTaskInput: parsed.focusTaskInput,
        });
      }
    },
    [selectTab]
  );

  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.search) {
      const rafId = requestAnimationFrame(() => {
        applyShortcutUrl(window.location.href);
      });
      return () => cancelAnimationFrame(rafId);
    }
    return undefined;
  }, [applyShortcutUrl]);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return undefined;

    let active = true;
    void CapacitorApp.getLaunchUrl().then((result) => {
      if (active && result?.url) {
        applyShortcutUrl(result.url);
      }
    });

    const listenerPromise = CapacitorApp.addListener('appUrlOpen', (event) => {
      if (event.url) {
        applyShortcutUrl(event.url);
      }
    });

    return () => {
      active = false;
      void listenerPromise.then((handle) => handle.remove());
    };
  }, [applyShortcutUrl]);

  const handleOpenWeek = useCallback(
    (signal: 'habits' | 'tasks') => {
      setWeekSignal(signal);
      selectTab('week');
    },
    [selectTab]
  );

  const handleOpenDateOnToday = useCallback(
    (date: string) => {
      setSelectedDate(date);
      selectTab('today');
    },
    [selectTab]
  );

  const tabs = useMemo(
    () => ({
      today: (
        <TodayPage
          activationCount={activationCounts.today}
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
          onOpenWeek={handleOpenWeek}
          segmentRequest={segmentRequest}
        />
      ),
      week: (
        <WeekPage
          activationCount={activationCounts.week}
          signal={weekSignal}
          onSignalChange={setWeekSignal}
          onOpenDateOnToday={handleOpenDateOnToday}
        />
      ),
      history: (
        <HistoryPage
          activationCount={activationCounts.history}
          onOpenDateOnToday={handleOpenDateOnToday}
        />
      ),
      settings: <SettingsPage />,
    }),
    [
      activationCounts.today,
      activationCounts.week,
      activationCounts.history,
      selectedDate,
      weekSignal,
      segmentRequest,
      handleOpenWeek,
      handleOpenDateOnToday,
    ]
  );

  const motionMode = settings.motionMode ?? 'fluid';

  return (
    <MotionConfig reducedMotion={motionMode === 'off' ? 'always' : 'user'}>
      <AppShell
        activeTab={activeTab}
        onSelectTab={selectTab}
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
