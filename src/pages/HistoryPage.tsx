import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  MonthlyHeatmap,
  type FilteredHabitDayCell,
} from '../components/charts/MonthlyHeatmap';
import { db } from '../db/database';
import {
  calculateDailyHabitConsistency,
  calculateDailyTaskExecution,
  calculateHabitStreakMetrics,
  getHabitDayProgress,
  getMonthCalendarGrid,
  type DailyHabitConsistency,
  type DailyTaskExecution,
} from '../engine/analytics';
import { getTodayDateString, parseLocalDate } from '../engine/dates';
import {
  isHabitActiveOnDate,
  isHabitScheduledOnDate,
  resolveScheduleForDate,
} from '../engine/schedules';
import { HapticManager } from '../services/haptics';
import type { DailyTask, Habit, HabitLog } from '../types/models';
import { useSlateMotion } from '../utils/motionPresets';

interface HistoryPageProps {
  activationCount?: number;
  onOpenDateOnToday: (date: string) => void;
}

function formatMonthYear(year: number, monthIndex0: number): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(year, monthIndex0, 1));
}

function formatFullDate(dateStr: string): string {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(parseLocalDate(dateStr));
}

export function HistoryPage({
  activationCount = 0,
  onOpenDateOnToday,
}: HistoryPageProps) {
  const { cardRevealTransition, tapProps, isOff } = useSlateMotion();
  const today = getTodayDateString();
  const todayDate = parseLocalDate(today);
  const currentYear = todayDate.getFullYear();
  const currentMonth = todayDate.getMonth();

  const [viewMonth, setViewMonth] = useState({
    year: currentYear,
    month: currentMonth,
  });
  const [selectedDate, setSelectedDate] = useState<string>(today);
  const [selectedHabitId, setSelectedHabitId] = useState<string | null>(null);
  const [slideAnim, setSlideAnim] = useState('');

  const habits = useLiveQuery(() => db.habits.toArray(), [], [] as Habit[]);
  const allLogs = useLiveQuery(
    () => db.habitLogs.toArray(),
    [],
    [] as HabitLog[]
  );
  const allTasks = useLiveQuery(
    () => db.tasks.toArray(),
    [],
    [] as DailyTask[]
  );

  const { monthDates, gridCells } = useMemo(
    () => getMonthCalendarGrid(viewMonth.year, viewMonth.month),
    [viewMonth.year, viewMonth.month]
  );

  const habitByDate = useMemo(() => {
    const map = new Map<string, DailyHabitConsistency>();
    for (const d of monthDates) {
      map.set(d, calculateDailyHabitConsistency(habits, allLogs, d));
    }
    return map;
  }, [monthDates, habits, allLogs]);

  const taskByDate = useMemo(() => {
    const map = new Map<string, DailyTaskExecution>();
    for (const d of monthDates) {
      map.set(d, calculateDailyTaskExecution(allTasks, d));
    }
    return map;
  }, [monthDates, allTasks]);

  const filteredHabit = useMemo(
    () => habits.find((h) => h.id === selectedHabitId) ?? null,
    [habits, selectedHabitId]
  );

  const filteredHabitByDate = useMemo(() => {
    if (!filteredHabit) return undefined;
    const logMap = new Map<string, number>();
    for (const log of allLogs) {
      if (log.habitId === filteredHabit.id) {
        logMap.set(log.date, log.value);
      }
    }

    const map = new Map<string, FilteredHabitDayCell>();
    for (const d of monthDates) {
      if (!isHabitActiveOnDate(filteredHabit, d)) {
        map.set(d, { percentage: 0, hasScheduled: false });
        continue;
      }
      const rule = resolveScheduleForDate(filteredHabit, d);
      if (rule?.type === 'weekly_quota') {
        const val = logMap.get(d) ?? 0;
        map.set(d, {
          percentage: val >= 1 ? 100 : 0,
          hasScheduled: val >= 1,
        });
        continue;
      }

      const scheduled = isHabitScheduledOnDate(filteredHabit, d);
      if (!scheduled) {
        map.set(d, { percentage: 0, hasScheduled: false });
        continue;
      }
      const val = logMap.get(d) ?? 0;
      const progress = getHabitDayProgress(filteredHabit, val);
      map.set(d, { percentage: progress.percentage, hasScheduled: true });
    }
    return map;
  }, [filteredHabit, allLogs, monthDates]);

  const activeSnapshotDate =
    selectedDate >= monthDates[0] &&
    selectedDate <= monthDates[monthDates.length - 1] &&
    selectedDate <= today
      ? selectedDate
      : monthDates[0] <= today
        ? monthDates.filter((d) => d <= today).slice(-1)[0] ?? today
        : today;

  const snapshotHabitStat = useMemo(
    () => calculateDailyHabitConsistency(habits, allLogs, activeSnapshotDate),
    [habits, allLogs, activeSnapshotDate]
  );

  const snapshotTaskStat = useMemo(
    () => calculateDailyTaskExecution(allTasks, activeSnapshotDate),
    [allTasks, activeSnapshotDate]
  );

  const snapshotItems = useMemo(() => {
    const logMap = new Map<string, HabitLog>();
    for (const log of allLogs) {
      if (log.date === activeSnapshotDate) {
        logMap.set(log.habitId, log);
      }
    }

    const fixedHabits = habits
      .filter((h) => isHabitScheduledOnDate(h, activeSnapshotDate))
      .map((habit) => {
        const log = logMap.get(habit.id);
        const value = log?.value ?? 0;
        const progress = getHabitDayProgress(habit, value);
        return {
          habit,
          value,
          note: log?.note,
          isComplete: progress.isComplete,
        };
      });

    const quotaLogs = habits
      .filter((h) => {
        if (!isHabitActiveOnDate(h, activeSnapshotDate)) return false;
        const rule = resolveScheduleForDate(h, activeSnapshotDate);
        return (
          rule?.type === 'weekly_quota' &&
          ((logMap.get(h.id)?.value ?? 0) > 0 || Boolean(logMap.get(h.id)?.note))
        );
      })
      .map((habit) => {
        const log = logMap.get(habit.id);
        return {
          habit,
          value: log?.value ?? 0,
          note: log?.note,
        };
      });

    const tasks = allTasks.filter((t) => t.date === activeSnapshotDate);

    return { fixedHabits, quotaLogs, tasks };
  }, [habits, allLogs, allTasks, activeSnapshotDate]);

  const streakRows = useMemo(() => {
    return habits
      .filter((h) => !h.archivedAt || h.archivedAt > today)
      .map((habit) => ({
        habit,
        metrics: calculateHabitStreakMetrics(habit, allLogs, today),
      }));
  }, [habits, allLogs, today]);

  const isCurrentMonth =
    viewMonth.year === currentYear && viewMonth.month === currentMonth;

  const shiftMonth = (delta: number) => {
    void HapticManager.navTick();
    setSlideAnim(delta < 0 ? 'animate-slide-left' : 'animate-slide-right');
    setViewMonth((prev) => {
      const nextDate = new Date(prev.year, prev.month + delta, 1);
      return { year: nextDate.getFullYear(), month: nextDate.getMonth() };
    });
  };

  return (
    <div className="space-y-5 px-[clamp(12px,4vw,20px)] pt-2">
      {/* Month Navigation Header */}
      <header className="flex items-center justify-between gap-2">
        <h1 className="truncate text-[clamp(1.2rem,5.2vw,1.375rem)] font-semibold leading-[30px] tracking-[-0.02em] text-[var(--text-primary)]">
          {formatMonthYear(viewMonth.year, viewMonth.month)}
        </h1>

        <div className="flex shrink-0 items-center gap-2">
          {!isCurrentMonth && (
            <motion.button
              type="button"
              whileTap={tapProps.whileTap}
              transition={tapProps.transition}
              onClick={() => {
                void HapticManager.navTick();
                setSlideAnim('animate-slide-right');
                setViewMonth({ year: currentYear, month: currentMonth });
                setSelectedDate(today);
              }}
              className="glass-lens min-h-[44px] cursor-pointer rounded-full px-3.5 text-[12px] font-medium text-[var(--accent-habit)]"
            >
              This Month
            </motion.button>
          )}

          <motion.button
            type="button"
            whileTap={tapProps.whileTap}
            transition={tapProps.transition}
            onClick={() => shiftMonth(-1)}
            aria-label="Previous month"
            className="glass-lens flex h-[44px] w-[44px] cursor-pointer items-center justify-center rounded-full text-[var(--text-primary)]"
          >
            <ChevronLeft className="h-5 w-5" strokeWidth={1.75} />
          </motion.button>

          <motion.button
            type="button"
            disabled={isCurrentMonth}
            whileTap={!isCurrentMonth ? tapProps.whileTap : undefined}
            transition={tapProps.transition}
            onClick={() => shiftMonth(1)}
            aria-label="Next month"
            className="glass-lens flex h-[44px] w-[44px] cursor-pointer items-center justify-center rounded-full text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronRight className="h-5 w-5" strokeWidth={1.75} />
          </motion.button>
        </div>
      </header>

      <motion.div
        key={`${activationCount}-${viewMonth.year}-${viewMonth.month}`}
        initial={isOff || activationCount === 0 ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={cardRevealTransition}
        className={`space-y-5 ${slideAnim}`}
      >
        {/* Monthly Heatmap */}
        <MonthlyHeatmap
          gridCells={gridCells}
          habitByDate={habitByDate}
          taskByDate={taskByDate}
          filteredHabit={filteredHabit}
          filteredHabitByDate={filteredHabitByDate}
          onClearFilter={() => setSelectedHabitId(null)}
          selectedDate={activeSnapshotDate}
          today={today}
          onSelectDate={setSelectedDate}
        />

        {/* Selected Day Snapshot */}
        <section
          aria-label="Selected day snapshot"
          className="glass-surface overflow-hidden rounded-[26px] p-4"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeSnapshotDate}
              initial={isOff ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={isOff ? { opacity: 0 } : { opacity: 0, y: -4 }}
              transition={cardRevealTransition}
              className="space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="truncate text-[15px] font-semibold text-[var(--text-primary)]">
                  {formatFullDate(activeSnapshotDate)}
                </h2>

                <motion.button
                  type="button"
                  whileTap={tapProps.whileTap}
                  transition={tapProps.transition}
                  onClick={() => {
                    void HapticManager.navTick();
                    onOpenDateOnToday(activeSnapshotDate);
                  }}
                  className="glass-pill inline-flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1 rounded-full px-3 text-[11px] font-semibold text-[var(--text-primary)]"
                >
                  <span>Open</span>
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} />
                </motion.button>
              </div>

          <div className="flex items-center gap-1.5 font-mono text-[11px] font-medium tabular-nums">
            <span className="rounded-full bg-[var(--accent-habit-muted)] px-2.5 py-0.5 text-[var(--accent-habit)]">
              Habits{' '}
              {snapshotHabitStat.hasScheduledHabits
                ? `${snapshotHabitStat.percentage}%`
                : '—'}
            </span>
            <span className="rounded-full bg-[var(--accent-task-muted)] px-2.5 py-0.5 text-[var(--accent-task)]">
              Tasks{' '}
              {snapshotTaskStat.hasTasks
                ? `${snapshotTaskStat.percentage}%`
                : '—'}
            </span>
          </div>

          {snapshotItems.fixedHabits.length === 0 &&
          snapshotItems.quotaLogs.length === 0 &&
          snapshotItems.tasks.length === 0 ? (
            <p className="text-[13px] text-[var(--text-muted)]">
              No scheduled habits or tasks recorded on this date.
            </p>
          ) : (
            <div className="space-y-2 border-t border-[var(--glass-divider)] pt-2.5 text-[13px]">
              {snapshotItems.fixedHabits.map(({ habit, value, note, isComplete }) => (
                <div
                  key={habit.id}
                  className="flex items-start justify-between gap-2"
                >
                  <div className="min-w-0 flex-1">
                    <span
                      className={`block truncate ${
                        isComplete
                          ? 'text-[var(--text-primary)]'
                          : 'text-[var(--text-muted)] opacity-75'
                      }`}
                    >
                      {habit.icon ? `${habit.icon} ` : ''}
                      {habit.title}
                    </span>
                    {note && (
                      <p className="mt-0.5 truncate text-[11px] text-[var(--text-muted)]">
                        {note}
                      </p>
                    )}
                  </div>
                  <span className="mt-0.5 flex shrink-0 items-center gap-1 font-mono text-[12px] tabular-nums">
                    {habit.target ? (
                      <span
                        className={
                          isComplete
                            ? 'text-[var(--accent-habit)]'
                            : 'text-[var(--text-muted)] opacity-75'
                        }
                      >
                        {value}/{habit.target.targetValue}
                      </span>
                    ) : isComplete ? (
                      <Check
                        className="h-4 w-4 text-[var(--accent-habit)]"
                        strokeWidth={2.25}
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 rounded-full border border-[var(--text-muted)]/45"
                      />
                    )}
                  </span>
                </div>
              ))}

              {snapshotItems.quotaLogs.map(({ habit, value, note }) => (
                <div
                  key={habit.id}
                  className="flex items-start justify-between gap-2"
                >
                  <div className="min-w-0 flex-1">
                    <span className="block truncate text-[var(--text-primary)]">
                      {habit.icon ? `${habit.icon} ` : ''}
                      {habit.title}
                    </span>
                    {note && (
                      <p className="mt-0.5 truncate text-[11px] text-[var(--text-muted)]">
                        {note}
                      </p>
                    )}
                  </div>
                  <span className="mt-0.5 shrink-0 font-mono text-[12px] text-[var(--accent-sand)] tabular-nums">
                    +{value}
                  </span>
                </div>
              ))}

              {snapshotItems.tasks.map((task) => {
                const isDone = task.status === 'completed';
                const isMoved = task.status === 'carried_over';
                return (
                  <div
                    key={task.id}
                    className="flex items-center justify-between gap-2"
                  >
                    <span
                      className={`truncate ${
                        isDone
                          ? 'text-[var(--text-primary)]'
                          : 'text-[var(--text-muted)] opacity-75'
                      }`}
                    >
                      {task.title}
                    </span>
                    <span className="flex shrink-0 items-center gap-1 font-mono text-[11px] tabular-nums">
                      {isDone ? (
                        <Check
                          className="h-4 w-4 text-[var(--accent-task)]"
                          strokeWidth={2.25}
                        />
                      ) : isMoved ? (
                        <span className="text-[var(--accent-sand)]">Moved</span>
                      ) : (
                        <span
                          aria-hidden="true"
                          className="h-2 w-2 rounded-full border border-[var(--text-muted)]/45"
                        />
                      )}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
            </motion.div>
          </AnimatePresence>
        </section>
      </motion.div>

      {/* Interactive Streaks -> Tap to filter heatmap */}
      <section aria-label="Streaks" className="space-y-2.5">
        <h2 className="px-1 text-[16px] font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
          Streaks
        </h2>

        {streakRows.length > 0 ? (
          <div className="glass-surface divide-y divide-[var(--glass-divider)] overflow-hidden rounded-[26px]">
            {streakRows.map(({ habit, metrics }) => {
              const unit = metrics.kind === 'weekly_quota' ? 'w' : 'd';
              const accent =
                habit.color ??
                (metrics.kind === 'weekly_quota'
                  ? 'var(--accent-sand)'
                  : 'var(--accent-habit)');
              const isFiltered = selectedHabitId === habit.id;

              return (
                <button
                  key={habit.id}
                  type="button"
                  onClick={() => {
                    void HapticManager.navTick();
                    setSelectedHabitId((prev) =>
                      prev === habit.id ? null : habit.id
                    );
                  }}
                  aria-pressed={isFiltered}
                  className={`flex min-h-[64px] w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left transition-all duration-150 active:scale-[0.98] ${
                    isFiltered
                      ? 'bg-[var(--accent-habit-muted)]/45 ring-1 ring-inset ring-[var(--accent-habit)]'
                      : 'hover:bg-[var(--glass-track)]/25'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      {habit.icon ? (
                        <span
                          className="shrink-0 text-sm leading-none"
                          aria-hidden="true"
                        >
                          {habit.icon}
                        </span>
                      ) : (
                        <span
                          aria-hidden="true"
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: accent }}
                        />
                      )}
                      <p className="truncate text-[15px] font-medium text-[var(--text-primary)]">
                        {habit.title}
                      </p>
                    </div>
                    <p className="mt-0.5 font-mono text-[12px] text-[var(--text-muted)] tabular-nums">
                      Best {metrics.bestStreak}
                      {unit} ·{' '}
                      {metrics.has30DayData
                        ? `${metrics.consistency30Days}%`
                        : '—'}
                    </p>
                  </div>

                  <div className="glass-pill flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-[12px] font-semibold text-[var(--text-primary)] tabular-nums">
                    <Flame
                      className="h-3.5 w-3.5"
                      style={{ color: accent }}
                      strokeWidth={2}
                    />
                    <span>
                      {metrics.currentStreak}
                      {unit}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="glass-surface rounded-[26px] px-4 py-5 text-[13px] text-[var(--text-muted)]">
            Create habits to start tracking streaks.
          </div>
        )}
      </section>
    </div>
  );
}
