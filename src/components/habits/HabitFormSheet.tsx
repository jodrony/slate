import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, X } from 'lucide-react';
import { getMondayOfWeek, getNextMonday } from '../../engine/dates';
import { resolveScheduleForDate } from '../../engine/schedules';
import type { HabitDraftInput } from '../../hooks/useTodayData';
import { useRegisterModal } from '../../hooks/useViewportAndModal';
import { HapticManager } from '../../services/haptics';
import type { Habit, ScheduleRule } from '../../types/models';
import { HoldToDeleteButton } from './HoldToDeleteButton';

interface HabitFormSheetProps {
  isOpen: boolean;
  habit: Habit | null;
  today: string;
  selectedDate: string;
  onClose: () => void;
  onSave: (input: HabitDraftInput, scheduleChanged: boolean) => Promise<void>;
  onArchive: (habitId: string) => Promise<void>;
}

const WEEKDAY_BUTTONS: { day: number; label: string }[] = [
  { day: 1, label: 'M' },
  { day: 2, label: 'T' },
  { day: 3, label: 'W' },
  { day: 4, label: 'T' },
  { day: 5, label: 'F' },
  { day: 6, label: 'S' },
  { day: 0, label: 'S' },
];

const HABIT_EMOJI_OPTIONS = ['💧', '🏃', '📖', '🧘', '💪', '🥗', '✍️', '🎯', '🛌', '🧠'];

const HABIT_COLOR_OPTIONS = [
  '#94CEBC',
  '#A3BCE6',
  '#C1B3E6',
  '#E8B8A2',
  '#E3AFC0',
  '#E4D19E',
];

function getInitialRule(habit: Habit | null, referenceDate: string): ScheduleRule {
  if (!habit) {
    return { effectiveFrom: referenceDate, type: 'daily' };
  }
  return (
    resolveScheduleForDate(habit, referenceDate) ??
    habit.schedules[habit.schedules.length - 1] ?? {
      effectiveFrom: referenceDate,
      type: 'daily',
    }
  );
}

export function HabitFormSheet({
  isOpen,
  habit,
  today,
  selectedDate,
  onClose,
  onSave,
  onArchive,
}: HabitFormSheetProps) {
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

  const isEditing = habit !== null;
  const initialRule = getInitialRule(habit, selectedDate);

  const [title, setTitle] = useState(habit?.title ?? '');
  const [scheduleType, setScheduleType] = useState<ScheduleRule['type']>(
    initialRule.type
  );
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>(
    initialRule.type === 'weekdays' ? initialRule.daysOfWeek : [1, 3, 5]
  );
  const [weeklyTarget, setWeeklyTarget] = useState<number>(
    initialRule.type === 'weekly_quota' ? initialRule.weeklyTarget : 4
  );
  const [applyQuotaThisWeek, setApplyQuotaThisWeek] = useState(false);

  const [customizeOpen, setCustomizeOpen] = useState(
    Boolean(habit?.target || habit?.icon || habit?.color)
  );
  const [hasTarget, setHasTarget] = useState(Boolean(habit?.target));
  const [targetValue, setTargetValue] = useState(
    habit?.target ? String(habit.target.targetValue) : '8'
  );
  const [unit, setUnit] = useState(habit?.target?.unit ?? 'glasses');
  const [step, setStep] = useState(
    habit?.target ? String(habit.target.step) : '1'
  );
  const [icon, setIcon] = useState(habit?.icon ?? '');
  const [color, setColor] = useState(habit?.color ?? '');
  const [saving, setSaving] = useState(false);

  const nextMonday = getNextMonday(today);
  const currentMonday = getMondayOfWeek(today);

  const scheduleChanged = (() => {
    if (!isEditing) return true;
    if (initialRule.type !== scheduleType) return true;
    if (scheduleType === 'weekdays' && initialRule.type === 'weekdays') {
      const a = [...initialRule.daysOfWeek].sort().join(',');
      const b = [...daysOfWeek].sort().join(',');
      return a !== b;
    }
    if (
      scheduleType === 'weekly_quota' &&
      initialRule.type === 'weekly_quota'
    ) {
      return initialRule.weeklyTarget !== weeklyTarget || applyQuotaThisWeek;
    }
    return false;
  })();

  const toggleDay = (day: number) => {
    void HapticManager.navTick();
    setDaysOfWeek((prev) => {
      if (prev.includes(day)) {
        return prev.length > 1 ? prev.filter((d) => d !== day) : prev;
      }
      return [...prev, day];
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed || saving) return;

    let effectiveFrom = today;
    if (!isEditing) {
      effectiveFrom =
        scheduleType === 'weekly_quota' ? currentMonday : selectedDate;
    } else if (scheduleType === 'weekly_quota') {
      effectiveFrom = applyQuotaThisWeek ? currentMonday : nextMonday;
    }

    let scheduleRule: ScheduleRule;
    if (scheduleType === 'daily') {
      scheduleRule = { effectiveFrom, type: 'daily' };
    } else if (scheduleType === 'weekdays') {
      scheduleRule = {
        effectiveFrom,
        type: 'weekdays',
        daysOfWeek: [...daysOfWeek].sort((a, b) => a - b),
      };
    } else {
      scheduleRule = {
        effectiveFrom,
        type: 'weekly_quota',
        weeklyTarget: Math.max(1, Math.min(14, weeklyTarget)),
      };
    }

    const parsedTarget = Math.max(1, Number(targetValue) || 1);
    const parsedStep = Math.max(0.5, Number(step) || 1);

    setSaving(true);
    try {
      await onSave(
        {
          title: trimmed,
          scheduleRule,
          ...(hasTarget
            ? {
                target: {
                  targetValue: parsedTarget,
                  unit: unit.trim() || 'units',
                  step: parsedStep,
                },
              }
            : {}),
          ...(icon ? { icon } : {}),
          ...(color ? { color } : {}),
        },
        scheduleChanged
      );
      void HapticManager.habitCheck();
      onClose();
    } finally {
      setSaving(false);
    }
  };

  if (typeof document === 'undefined' || !rendered) {
    return null;
  }

  return createPortal(
    <div
      className={`fixed inset-0 z-[100] flex items-end justify-center bg-black/50 backdrop-blur-sm ${
        visible
          ? 'opacity-100 transition-opacity duration-[260ms] ease-[cubic-bezier(0.22,1,0.36,1)]'
          : 'pointer-events-none opacity-0 transition-opacity duration-[190ms] ease-[cubic-bezier(0.4,0,1,1)]'
      }`}
      role="dialog"
      aria-modal="true"
      aria-label={isEditing ? 'Edit habit' : 'New habit'}
      onClick={onClose}
    >
      <div
        className={`glass-sheet flex max-h-[85dvh] w-full flex-col rounded-t-[32px] md:max-w-[430px] ${
          visible
            ? 'translate-y-0 transition-transform duration-[260ms] ease-[cubic-bezier(0.22,1,0.36,1)]'
            : 'translate-y-full transition-transform duration-[190ms] ease-[cubic-bezier(0.4,0,1,1)]'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Grab Handle & Header */}
        <div className="shrink-0 px-5 pt-3 pb-3">
          <div
            aria-hidden="true"
            className="mx-auto mb-3 h-1 w-9 rounded-full bg-[var(--text-muted)]/40"
          />

          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[19px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
              {isEditing ? 'Edit Habit' : 'New Habit'}
            </h2>
            <button
              type="button"
              onClick={() => {
                void HapticManager.navTick();
                onClose();
              }}
              aria-label="Close habit form"
              className="glass-pill flex h-[44px] w-[44px] cursor-pointer items-center justify-center rounded-full text-[var(--text-secondary)] transition-transform duration-100 active:scale-[0.96]"
            >
              <X className="h-5 w-5" strokeWidth={1.75} />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          {/* Internally Scrollable Sheet Body */}
          <div className="flex-1 space-y-5 overflow-y-auto overscroll-contain px-5 pb-4">
            <div>
              <label
                htmlFor="habit-title-input"
                className="block text-[12px] font-medium text-[var(--text-secondary)]"
              >
                Habit Name
              </label>
              <input
                id="habit-title-input"
                type="text"
                required
                autoFocus={!isEditing && isOpen}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Morning walk, Read 20 mins"
                className="glass-surface mt-1.5 min-h-[48px] w-full rounded-[18px] px-4 text-[15px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-habit)] focus:outline-none"
              />
            </div>

            <div>
              <p className="text-[12px] font-medium text-[var(--text-secondary)]">
                Schedule
              </p>
              <div className="glass-surface mt-1.5 grid grid-cols-3 gap-1 rounded-full p-1">
                {(
                  [
                    { id: 'daily', label: 'Every Day' },
                    { id: 'weekdays', label: 'Specific Days' },
                    { id: 'weekly_quota', label: 'Weekly Quota' },
                  ] as const
                ).map((option) => {
                  const active = scheduleType === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => {
                        void HapticManager.navTick();
                        setScheduleType(option.id);
                      }}
                      className={`min-h-[44px] min-w-0 cursor-pointer truncate rounded-full px-2 text-[12px] font-medium transition-all duration-150 active:scale-[0.96] ${
                        active
                          ? 'glass-pill text-[var(--accent-habit)]'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>

              {scheduleType === 'weekdays' && (
                <div className="mt-3 grid grid-cols-7 gap-1">
                  {WEEKDAY_BUTTONS.map(({ day, label }) => {
                    const active = daysOfWeek.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => toggleDay(day)}
                        aria-pressed={active}
                        className={`flex min-h-[44px] w-full min-w-0 cursor-pointer items-center justify-center rounded-full text-[13px] font-semibold transition-all duration-150 active:scale-[0.96] ${
                          active
                            ? 'bg-[var(--accent-habit)] text-[var(--accent-habit-on)]'
                            : 'glass-pill text-[var(--text-muted)]'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              )}

              {scheduleType === 'weekly_quota' && (
                <div className="glass-surface mt-3 space-y-2.5 rounded-[22px] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] text-[var(--text-secondary)]">
                      Sessions per Mon–Sun week
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          void HapticManager.stepDown();
                          setWeeklyTarget((v) => Math.max(1, v - 1));
                        }}
                        aria-label="Decrease weekly target"
                        className="glass-pill flex h-[44px] w-[44px] cursor-pointer items-center justify-center rounded-full font-mono text-base font-semibold text-[var(--text-primary)] active:scale-[0.96]"
                      >
                        −
                      </button>
                      <span className="min-w-[28px] text-center font-mono text-[15px] font-semibold text-[var(--text-primary)] tabular-nums">
                        {weeklyTarget}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          void HapticManager.stepUp();
                          setWeeklyTarget((v) => Math.min(14, v + 1));
                        }}
                        aria-label="Increase weekly target"
                        className="glass-pill flex h-[44px] w-[44px] cursor-pointer items-center justify-center rounded-full font-mono text-base font-semibold text-[var(--text-primary)] active:scale-[0.96]"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {isEditing && scheduleChanged && (
                    <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-2 border-t border-[var(--glass-divider)] pt-2 text-[12px] text-[var(--text-secondary)]">
                      <span>
                        {applyQuotaThisWeek
                          ? `Applies to current week (${currentMonday})`
                          : `Applies next Monday (${nextMonday})`}
                      </span>
                      <input
                        type="checkbox"
                        checked={applyQuotaThisWeek}
                        onChange={(e) => {
                          void HapticManager.navTick();
                          setApplyQuotaThisWeek(e.target.checked);
                        }}
                        className="h-4 w-4 accent-[var(--accent-sand)]"
                      />
                    </label>
                  )}
                </div>
              )}

              {isEditing && scheduleType !== 'weekly_quota' && scheduleChanged && (
                <p className="mt-2 text-[12px] text-[var(--text-muted)]">
                  Schedule update applies starting today ({today}), preserving past days.
                </p>
              )}
            </div>

            <div className="border-t border-[var(--glass-divider)] pt-2">
              <button
                type="button"
                onClick={() => {
                  void HapticManager.navTick();
                  setCustomizeOpen((prev) => !prev);
                }}
                aria-expanded={customizeOpen}
                className="flex min-h-[44px] w-full cursor-pointer items-center justify-between text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <span>Customize (Optional)</span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    customizeOpen ? 'rotate-180' : 'rotate-0'
                  }`}
                  strokeWidth={1.75}
                />
              </button>

              {/* Smooth CSS Grid Accordion */}
              <div
                className={`grid transition-[grid-template-rows,opacity] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  customizeOpen
                    ? 'grid-rows-[1fr] opacity-100'
                    : 'grid-rows-[0fr] opacity-0'
                }`}
              >
                <div className="min-h-0 overflow-hidden">
                  <div className="glass-surface mt-2 space-y-4 rounded-[24px] p-4">
                    <div>
                      <label className="flex min-h-[44px] cursor-pointer items-center justify-between text-[13px] font-medium text-[var(--text-primary)]">
                        <span>Numerical daily target</span>
                        <input
                          type="checkbox"
                          checked={hasTarget}
                          onChange={(e) => {
                            void (e.target.checked
                              ? HapticManager.habitCheck()
                              : HapticManager.uncheck());
                            setHasTarget(e.target.checked);
                          }}
                          className="h-4 w-4 accent-[var(--accent-habit)]"
                        />
                      </label>

                      {hasTarget && (
                        <div className="mt-2 grid grid-cols-3 gap-2">
                          <div>
                            <label
                              htmlFor="habit-target-val"
                              className="block text-[11px] text-[var(--text-muted)]"
                            >
                              Goal
                            </label>
                            <input
                              id="habit-target-val"
                              type="number"
                              inputMode="decimal"
                              min={1}
                              value={targetValue}
                              onChange={(e) => setTargetValue(e.target.value)}
                              className="glass-pill mt-1 min-h-[44px] w-full rounded-[14px] px-2.5 font-mono text-[13px] text-[var(--text-primary)] tabular-nums focus:border-[var(--accent-habit)] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor="habit-target-unit"
                              className="block text-[11px] text-[var(--text-muted)]"
                            >
                              Unit
                            </label>
                            <input
                              id="habit-target-unit"
                              type="text"
                              value={unit}
                              onChange={(e) => setUnit(e.target.value)}
                              placeholder="glasses"
                              className="glass-pill mt-1 min-h-[44px] w-full rounded-[14px] px-2.5 text-[13px] text-[var(--text-primary)] focus:border-[var(--accent-habit)] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor="habit-target-step"
                              className="block text-[11px] text-[var(--text-muted)]"
                            >
                              +Step
                            </label>
                            <input
                              id="habit-target-step"
                              type="number"
                              inputMode="decimal"
                              min={0.5}
                              step="any"
                              value={step}
                              onChange={(e) => setStep(e.target.value)}
                              className="glass-pill mt-1 min-h-[44px] w-full rounded-[14px] px-2.5 font-mono text-[13px] text-[var(--text-primary)] tabular-nums focus:border-[var(--accent-habit)] focus:outline-none"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-[12px] font-medium text-[var(--text-secondary)]">
                          Habit Icon (Optional)
                        </span>
                        {icon && (
                          <button
                            type="button"
                            onClick={() => setIcon('')}
                            className="min-h-[32px] cursor-pointer text-[11px] text-[var(--text-secondary)] underline"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                      <div className="mt-2 grid grid-cols-5 gap-2">
                        {HABIT_EMOJI_OPTIONS.map((emoji) => {
                          const active = icon === emoji;
                          return (
                            <button
                              key={emoji}
                              type="button"
                              onClick={() => {
                                void HapticManager.navTick();
                                setIcon(active ? '' : emoji);
                              }}
                              className={`flex min-h-[44px] w-full min-w-0 cursor-pointer items-center justify-center rounded-full text-lg transition-all duration-100 active:scale-[0.96] ${
                                active
                                  ? 'glass-pill ring-2 ring-[var(--accent-habit)]'
                                  : 'glass-surface'
                              }`}
                            >
                              {emoji}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-[12px] font-medium text-[var(--text-secondary)]">
                          Pastel Tint (Optional)
                        </span>
                        {color && (
                          <button
                            type="button"
                            onClick={() => setColor('')}
                            className="min-h-[32px] cursor-pointer text-[11px] text-[var(--text-secondary)] underline"
                          >
                            Default
                          </button>
                        )}
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        {HABIT_COLOR_OPTIONS.map((hex) => {
                          const active = color === hex;
                          return (
                            <button
                              key={hex}
                              type="button"
                              onClick={() => {
                                void HapticManager.navTick();
                                setColor(active ? '' : hex);
                              }}
                              aria-label={`Select pastel color ${hex}`}
                              className={`flex h-[44px] w-[44px] cursor-pointer items-center justify-center rounded-full transition-all duration-100 active:scale-[0.96] ${
                                active
                                  ? 'glass-pill ring-2 ring-[var(--accent-habit)]'
                                  : 'glass-surface'
                              }`}
                            >
                              <span
                                className="h-5 w-5 rounded-full"
                                style={{ backgroundColor: hex }}
                              />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {isEditing && habit && (
              <div className="pt-1">
                <HoldToDeleteButton
                  onConfirm={async () => {
                    await onArchive(habit.id);
                    onClose();
                  }}
                />
              </div>
            )}
          </div>

          {/* Sticky Footer Submit Action */}
          <div className="shrink-0 border-t border-[var(--glass-divider)] px-5 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))]">
            <button
              type="submit"
              disabled={!title.trim() || saving}
              className="min-h-[50px] w-full cursor-pointer rounded-full bg-[var(--accent-habit)] px-5 text-[15px] font-semibold text-[var(--accent-habit-on)] transition-transform duration-100 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving
                ? 'Saving...'
                : isEditing
                  ? 'Save Changes'
                  : 'Create Habit'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
