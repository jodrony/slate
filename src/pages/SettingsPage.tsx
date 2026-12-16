import { useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowDownUp,
  Bell,
  Download,
  Moon,
  Sparkles,
  Sun,
  Upload,
  Vibrate,
} from 'lucide-react';
import { HoldToDeleteButton } from '../components/habits/HoldToDeleteButton';
import { ONBOARDING_STORAGE_KEY } from '../components/layout/WelcomeSheet';
import { useSettingsContext } from '../context/settingsStore';
import {
  downloadBackupFile,
  importBackupPayload,
  resetAllData,
} from '../db/backup';
import { db } from '../db/database';
import { seedDatabaseIfEmpty } from '../db/seed';
import { useFirstPaintReady } from '../hooks/useFirstPaintReady';
import { HapticManager } from '../services/haptics';
import { syncEveningReminder } from '../services/notifications';
import type { MotionMode } from '../types/models';

type FeedbackState =
  | { type: 'success' | 'error'; message: string }
  | null;

const MOTION_OPTIONS: { id: MotionMode; label: string }[] = [
  { id: 'fluid', label: 'Fluid' },
  { id: 'reduced', label: 'Reduced' },
  { id: 'off', label: 'Off' },
];

export function SettingsPage() {
  const { settings, isNative, updateSettings, theme, setTheme } =
    useSettingsContext();
  const transitionsReady = useFirstPaintReady();
  const habitsCount = useLiveQuery(() => db.habits.count(), [], 0);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [backupFeedback, setBackupFeedback] = useState<FeedbackState>(null);
  const [reminderStatusNote, setReminderStatusNote] = useState<string | null>(
    null
  );

  const hapticsEnabled = settings.hapticsEnabled ?? true;
  const motionMode: MotionMode = settings.motionMode ?? 'fluid';
  const motionIndex = Math.max(
    0,
    MOTION_OPTIONS.findIndex((m) => m.id === motionMode)
  );
  const autoSortCompleted = settings.autoSortCompleted ?? true;

  const handleToggleHaptics = async () => {
    const nextEnabled = !hapticsEnabled;
    HapticManager.setEnabled(nextEnabled);
    await updateSettings({ hapticsEnabled: nextEnabled });
    if (nextEnabled) {
      void HapticManager.habitCheck();
    }
  };

  const handleToggleAutoSort = async () => {
    const nextVal = !autoSortCompleted;
    void (nextVal ? HapticManager.habitCheck() : HapticManager.uncheck());
    await updateSettings({ autoSortCompleted: nextVal });
  };

  const handleToggleReminder = async () => {
    const nextEnabled = !settings.reminderEnabled;
    void (nextEnabled ? HapticManager.habitCheck() : HapticManager.uncheck());
    await updateSettings({ reminderEnabled: nextEnabled });
    const res = await syncEveningReminder(nextEnabled, settings.reminderTime);
    if (res.status === 'denied') {
      void HapticManager.reject();
      setReminderStatusNote('Notification permission denied in Android settings.');
    } else {
      setReminderStatusNote(null);
    }
  };

  const handleReminderTimeChange = async (nextTime: string) => {
    if (!nextTime) return;
    void HapticManager.navTick();
    await updateSettings({ reminderTime: nextTime });
    if (settings.reminderEnabled) {
      await syncEveningReminder(true, nextTime);
    }
  };

  const handleExport = async () => {
    try {
      const filename = await downloadBackupFile();
      void HapticManager.habitCheck();
      setBackupFeedback({
        type: 'success',
        message: `Exported ${filename}`,
      });
    } catch {
      void HapticManager.reject();
      setBackupFeedback({
        type: 'error',
        message: 'Could not export backup file.',
      });
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      const summary = await importBackupPayload(parsed);
      localStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');
      void HapticManager.complete100();
      setBackupFeedback({
        type: 'success',
        message: `Restored ${summary.habitsCount} habits · ${summary.tasksCount} tasks`,
      });
    } catch (err) {
      void HapticManager.reject();
      setBackupFeedback({
        type: 'error',
        message:
          err instanceof Error ? err.message : 'Invalid backup JSON file.',
      });
    }
  };

  const handleLoadSampleData = async () => {
    await seedDatabaseIfEmpty();
    localStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');
    void HapticManager.habitCheck();
    setBackupFeedback({
      type: 'success',
      message: 'Sample habits and tasks loaded.',
    });
  };

  const handleResetAll = async () => {
    await resetAllData();
    localStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');
    setBackupFeedback({
      type: 'success',
      message: 'All data cleared.',
    });
  };

  return (
    <div className="space-y-5 px-[clamp(12px,4vw,20px)] pt-2">
      <header>
        <h1 className="text-[clamp(1.5rem,6.5vw,1.75rem)] font-semibold leading-tight tracking-[-0.025em] text-[var(--text-primary)]">
          Settings
        </h1>
      </header>

      {/* Appearance, Motion & Haptics */}
      <section aria-label="Appearance" className="space-y-2">
        <h2 className="px-1 text-[14px] font-semibold text-[var(--text-secondary)]">
          Appearance
        </h2>
        <div className="glass-surface divide-y divide-[var(--glass-divider)] overflow-hidden rounded-[26px]">
          <div className="flex items-center justify-between gap-3 px-4 py-3">
            <span className="text-[15px] font-medium text-[var(--text-primary)]">
              Theme
            </span>

            <div
              role="tablist"
              aria-label="Color theme"
              className="glass-surface relative grid w-40 grid-cols-2 rounded-full p-1 sm:w-44"
            >
              <span
                aria-hidden="true"
                className={`glass-pill pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-full ${
                  transitionsReady
                    ? 'transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]'
                    : ''
                } ${theme === 'light' ? 'translate-x-full' : 'translate-x-0'}`}
              />
              <button
                type="button"
                role="tab"
                aria-selected={theme === 'dark'}
                onClick={() => {
                  if (theme !== 'dark') void HapticManager.navTick();
                  void setTheme('dark');
                }}
                className={`relative z-10 flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-full text-[12px] font-semibold transition-colors ${
                  theme === 'dark'
                    ? 'text-[var(--text-primary)]'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                <Moon className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Dark</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={theme === 'light'}
                onClick={() => {
                  if (theme !== 'light') void HapticManager.navTick();
                  void setTheme('light');
                }}
                className={`relative z-10 flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-full text-[12px] font-semibold transition-colors ${
                  theme === 'light'
                    ? 'text-[var(--text-primary)]'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                <Sun className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Light</span>
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 px-4 py-3">
            <span className="text-[15px] font-medium text-[var(--text-primary)]">
              Motion
            </span>

            <div
              role="tablist"
              aria-label="Motion mode"
              className="glass-surface relative grid w-48 grid-cols-3 rounded-full p-1 sm:w-52"
            >
              <span
                aria-hidden="true"
                className={`glass-pill pointer-events-none absolute top-1 bottom-1 left-1 w-[calc((100%-8px)/3)] rounded-full ${
                  transitionsReady
                    ? 'transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]'
                    : ''
                }`}
                style={{
                  transform: `translateX(${motionIndex * 100}%)`,
                }}
              />
              {MOTION_OPTIONS.map(({ id, label }) => {
                const active = motionMode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      if (!active) void HapticManager.navTick();
                      void updateSettings({ motionMode: id });
                    }}
                    className={`relative z-10 flex min-h-[40px] min-w-0 cursor-pointer items-center justify-center rounded-full px-1 text-[11px] font-semibold transition-colors ${
                      active
                        ? 'text-[var(--text-primary)]'
                        : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex min-h-[60px] items-center justify-between gap-3 px-4 py-2.5">
            <div className="flex items-center gap-2.5">
              <Vibrate
                className="h-4 w-4 text-[var(--accent-task)]"
                strokeWidth={1.75}
              />
              <span className="text-[15px] font-medium text-[var(--text-primary)]">
                Haptics
              </span>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={hapticsEnabled}
              aria-label="Toggle tactile haptics"
              onClick={() => void handleToggleHaptics()}
              className={`relative flex h-[32px] w-[54px] cursor-pointer items-center rounded-full p-1 ${
                transitionsReady ? 'transition-colors duration-200' : ''
              } ${
                hapticsEnabled
                  ? 'bg-[var(--accent-habit)]'
                  : 'bg-[var(--glass-track)]'
              }`}
            >
              <span
                className={`h-6 w-6 rounded-full bg-white shadow-sm ${
                  transitionsReady
                    ? 'transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]'
                    : ''
                } ${hapticsEnabled ? 'translate-x-[22px]' : 'translate-x-0'}`}
              />
            </button>
          </div>

          <div className="flex min-h-[60px] items-center justify-between gap-3 px-4 py-2.5">
            <div className="flex items-center gap-2.5">
              <ArrowDownUp
                className="h-4 w-4 text-[var(--accent-sand)]"
                strokeWidth={1.75}
              />
              <span className="text-[15px] font-medium text-[var(--text-primary)]">
                Auto-sort completed
              </span>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={autoSortCompleted}
              aria-label="Auto-sort completed habits and tasks to bottom"
              onClick={() => void handleToggleAutoSort()}
              className={`relative flex h-[32px] w-[54px] cursor-pointer items-center rounded-full p-1 ${
                transitionsReady ? 'transition-colors duration-200' : ''
              } ${
                autoSortCompleted
                  ? 'bg-[var(--accent-habit)]'
                  : 'bg-[var(--glass-track)]'
              }`}
            >
              <span
                className={`h-6 w-6 rounded-full bg-white shadow-sm ${
                  transitionsReady
                    ? 'transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]'
                    : ''
                } ${autoSortCompleted ? 'translate-x-[22px]' : 'translate-x-0'}`}
              />
            </button>
          </div>
        </div>
      </section>

      {/* Evening Reminder */}
      <section aria-label="Evening reminder" className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-[14px] font-semibold text-[var(--text-secondary)]">
            Evening Reminder
          </h2>
          {!isNative && (
            <span className="glass-pill rounded-full px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent-task)]">
              Active on Android APK
            </span>
          )}
        </div>

        <div className="glass-surface divide-y divide-[var(--glass-divider)] overflow-hidden rounded-[26px]">
          <div className="flex min-h-[60px] items-center justify-between gap-3 px-4 py-2.5">
            <div className="flex items-center gap-2.5">
              <Bell
                className="h-4 w-4 text-[var(--accent-habit)]"
                strokeWidth={1.75}
              />
              <span className="text-[15px] font-medium text-[var(--text-primary)]">
                Daily Check-In
              </span>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={settings.reminderEnabled}
              aria-label="Toggle evening reminder"
              onClick={() => void handleToggleReminder()}
              className={`relative flex h-[32px] w-[54px] cursor-pointer items-center rounded-full p-1 ${
                transitionsReady ? 'transition-colors duration-200' : ''
              } ${
                settings.reminderEnabled
                  ? 'bg-[var(--accent-habit)]'
                  : 'bg-[var(--glass-track)]'
              }`}
            >
              <span
                className={`h-6 w-6 rounded-full bg-white shadow-sm ${
                  transitionsReady
                    ? 'transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]'
                    : ''
                } ${
                  settings.reminderEnabled ? 'translate-x-[22px]' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="flex min-h-[60px] items-center justify-between gap-3 px-4 py-2.5">
            <label
              htmlFor="reminder-time-input"
              className="text-[15px] font-medium text-[var(--text-primary)]"
            >
              Reminder Time
            </label>
            <input
              id="reminder-time-input"
              type="time"
              value={settings.reminderTime}
              onChange={(e) => void handleReminderTimeChange(e.target.value)}
              className="glass-pill min-h-[44px] rounded-full px-3.5 font-mono text-[13px] font-medium text-[var(--text-primary)] tabular-nums focus:outline-none"
            />
          </div>
        </div>

        {reminderStatusNote && (
          <p className="px-1 text-[12px] text-[var(--status-danger)]">
            {reminderStatusNote}
          </p>
        )}
      </section>

      {/* Data & Backup */}
      <section aria-label="Data and backup" className="space-y-2">
        <h2 className="px-1 text-[14px] font-semibold text-[var(--text-secondary)]">
          Data & Backup
        </h2>

        <div className="glass-surface divide-y divide-[var(--glass-divider)] overflow-hidden rounded-[26px]">
          <button
            type="button"
            onClick={() => void handleExport()}
            className="flex min-h-[58px] w-full cursor-pointer items-center justify-between px-4 py-3 text-left transition-transform duration-100 active:scale-[0.98]"
          >
            <span className="text-[15px] font-medium text-[var(--text-primary)]">
              Export Backup
            </span>
            <span className="glass-pill flex h-[38px] w-[38px] items-center justify-center rounded-full text-[var(--accent-habit)]">
              <Upload className="h-4 w-4" strokeWidth={1.75} />
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              void HapticManager.navTick();
              fileInputRef.current?.click();
            }}
            className="flex min-h-[58px] w-full cursor-pointer items-center justify-between px-4 py-3 text-left transition-transform duration-100 active:scale-[0.98]"
          >
            <span className="text-[15px] font-medium text-[var(--text-primary)]">
              Import Backup
            </span>
            <span className="glass-pill flex h-[38px] w-[38px] items-center justify-center rounded-full text-[var(--accent-task)]">
              <Download className="h-4 w-4" strokeWidth={1.75} />
            </span>
          </button>

          {habitsCount === 0 && (
            <button
              type="button"
              onClick={() => void handleLoadSampleData()}
              className="flex min-h-[58px] w-full cursor-pointer items-center justify-between px-4 py-3 text-left transition-transform duration-100 active:scale-[0.98]"
            >
              <span className="text-[15px] font-medium text-[var(--text-primary)]">
                Load sample data
              </span>
              <span className="glass-pill flex h-[38px] w-[38px] items-center justify-center rounded-full text-[var(--accent-sand)]">
                <Sparkles className="h-4 w-4" strokeWidth={1.75} />
              </span>
            </button>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={(e) => void handleImportFile(e)}
            className="hidden"
          />
        </div>

        {backupFeedback && (
          <div
            role="status"
            className="glass-surface rounded-[18px] px-4 py-2.5 text-[13px] font-medium"
            style={{
              color:
                backupFeedback.type === 'success'
                  ? 'var(--accent-habit)'
                  : 'var(--status-danger)',
            }}
          >
            {backupFeedback.message}
          </div>
        )}

        <div className="pt-2">
          <HoldToDeleteButton
            label="Hold to reset all data"
            holdingLabel="Keep holding to reset..."
            onConfirm={() => void handleResetAll()}
          />
        </div>
      </section>
    </div>
  );
}
