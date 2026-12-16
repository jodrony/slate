import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check } from 'lucide-react';
import { db } from '../../db/database';
import { getMondayOfWeek, getTodayDateString } from '../../engine/dates';
import { useRegisterModal } from '../../hooks/useViewportAndModal';
import { HapticManager } from '../../services/haptics';
import type { Habit, NumericalTarget, ScheduleRule } from '../../types/models';

export const ONBOARDING_STORAGE_KEY = 'slate_onboarding_completed';

interface StarterPreset {
  id: string;
  label: string;
  title: string;
  scheduleType: ScheduleRule['type'];
  weeklyTarget?: number;
  target?: NumericalTarget;
}

const STARTER_PRESETS: StarterPreset[] = [
  {
    id: 'walk',
    label: 'Morning Walk',
    title: 'Morning Walk',
    scheduleType: 'daily',
  },
  {
    id: 'study',
    label: 'Study Session · 60 min',
    title: 'Study Session',
    scheduleType: 'daily',
    target: { targetValue: 60, unit: 'min', step: 15 },
  },
  {
    id: 'water',
    label: 'Drink Water · 8 glasses',
    title: 'Drink Water',
    scheduleType: 'daily',
    target: { targetValue: 8, unit: 'glasses', step: 1 },
  },
  {
    id: 'workout',
    label: 'Workout · 4x/week',
    title: 'Workout',
    scheduleType: 'weekly_quota',
    weeklyTarget: 4,
  },
  {
    id: 'read',
    label: 'Read · 20 pages',
    title: 'Read',
    scheduleType: 'daily',
    target: { targetValue: 20, unit: 'pages', step: 5 },
  },
];

interface WelcomeSheetProps {
  isOpen: boolean;
  onComplete: () => void;
}

export function WelcomeSheet({ isOpen, onComplete }: WelcomeSheetProps) {
  const [rendered, setRendered] = useState(isOpen);
  const [visible, setVisible] = useState(false);

  useRegisterModal(isOpen);

  useEffect(() => {
    let rafId = 0;
    let rafInner = 0;
    let timerId = 0;

    if (isOpen) {
      rafId = requestAnimationFrame(() => {
        setRendered(true);
        rafInner = requestAnimationFrame(() => {
          setVisible(true);
        });
      });
    } else {
      rafId = requestAnimationFrame(() => {
        setVisible(false);
        timerId = window.setTimeout(() => {
          setRendered(false);
        }, 195);
      });
    }

    return () => {
      cancelAnimationFrame(rafId);
      cancelAnimationFrame(rafInner);
      if (timerId) window.clearTimeout(timerId);
    };
  }, [isOpen]);

  const [selectedIds, setSelectedIds] = useState<string[]>([
    'walk',
    'water',
    'workout',
  ]);
  const [saving, setSaving] = useState(false);

  const togglePreset = (id: string) => {
    void HapticManager.navTick();
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const finishOnboarding = () => {
    localStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');
    onComplete();
  };

  const handleBegin = async () => {
    if (saving || selectedIds.length === 0) return;
    setSaving(true);
    try {
      const today = getTodayDateString();
      const weekStart = getMondayOfWeek(today);

      const newHabits: Habit[] = STARTER_PRESETS.filter((p) =>
        selectedIds.includes(p.id)
      ).map((preset) => ({
        id: crypto.randomUUID(),
        title: preset.title,
        schedules: [
          preset.scheduleType === 'weekly_quota'
            ? {
                effectiveFrom: weekStart,
                type: 'weekly_quota',
                weeklyTarget: preset.weeklyTarget ?? 4,
              }
            : { effectiveFrom: today, type: 'daily' },
        ],
        createdAt: today,
        ...(preset.target ? { target: preset.target } : {}),
      }));

      if (newHabits.length > 0) {
        await db.habits.bulkPut(newHabits);
      }
      void HapticManager.complete100();
      finishOnboarding();
    } finally {
      setSaving(false);
    }
  };

  if (typeof document === 'undefined' || !rendered) {
    return null;
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Welcome to SLATE"
      className={`fixed inset-0 z-[100] flex items-center justify-center bg-[var(--bg-canvas)]/75 p-4 backdrop-blur-xl ${
        visible
          ? 'opacity-100 transition-opacity duration-[260ms] ease-[cubic-bezier(0.22,1,0.36,1)]'
          : 'pointer-events-none opacity-0 transition-opacity duration-[190ms] ease-[cubic-bezier(0.4,0,1,1)]'
      }`}
    >
      <div
        className={`glass-surface max-h-[88dvh] w-full max-w-[398px] overflow-y-auto overscroll-contain rounded-[32px] p-6 ${
          visible
            ? 'translate-y-0 scale-100 opacity-100 transition-all duration-[260ms] ease-[cubic-bezier(0.22,1,0.36,1)]'
            : 'translate-y-6 scale-95 opacity-0 transition-all duration-[190ms] ease-[cubic-bezier(0.4,0,1,1)]'
        }`}
      >
        <div className="flex flex-col items-center text-center">
          <img
            src="/slate-icon.svg"
            alt="SLATE"
            className="h-14 w-14 rounded-[16px] shadow-lg"
          />
          <h1 className="mt-4 text-[26px] font-semibold tracking-[-0.025em] text-[var(--text-primary)]">
            SLATE
          </h1>
          <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
            Your daily rhythm, kept honest.
          </p>
        </div>

        <div className="mt-6 space-y-2.5">
          <p className="px-1 text-[12px] font-medium text-[var(--text-muted)]">
            Optional starters
          </p>
          <div className="flex flex-wrap gap-2">
            {STARTER_PRESETS.map((preset) => {
              const selected = selectedIds.includes(preset.id);
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => togglePreset(preset.id)}
                  aria-pressed={selected}
                  className={`inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-full px-3.5 text-[13px] font-medium transition-all duration-150 active:scale-[0.96] ${
                    selected
                      ? 'glass-pill text-[var(--accent-habit)] ring-1 ring-[var(--accent-habit)]/50'
                      : 'glass-surface text-[var(--text-secondary)]'
                  }`}
                >
                  {selected && (
                    <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2.5} />
                  )}
                  <span>{preset.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-7 flex items-center gap-2.5">
          <button
            type="button"
            disabled={saving}
            onClick={() => {
              void HapticManager.navTick();
              finishOnboarding();
            }}
            className="glass-surface min-h-[48px] flex-1 cursor-pointer rounded-full px-4 text-[14px] font-medium text-[var(--text-secondary)] transition-transform duration-100 active:scale-[0.97]"
          >
            Start Empty
          </button>
          <button
            type="button"
            disabled={saving || selectedIds.length === 0}
            onClick={() => void handleBegin()}
            className="min-h-[48px] flex-1 cursor-pointer rounded-full bg-[var(--accent-habit)] px-4 text-[14px] font-semibold text-[var(--accent-habit-on)] transition-transform duration-100 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45"
          >
            {saving ? 'Starting...' : `Begin (${selectedIds.length})`}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
