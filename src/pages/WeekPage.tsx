import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { motion } from 'motion/react';
import { AnimatedNumber } from '../components/charts/AnimatedNumber';
import { ProgressRing } from '../components/charts/ProgressRing';
import { WeeklyBarChart } from '../components/charts/WeeklyBarChart';
import { db } from '../db/database';
import {
  calculateWeeklyHabitsBreakdown,
  calculateWeeklySummary,
} from '../engine/analytics';
import {
  addDays,
  getMondayOfWeek,
  getTodayDateString,
  getWeekDates,
  parseLocalDate,
} from '../engine/dates';
import { HapticManager } from '../services/haptics';
import type { DailyTask, Habit, HabitLog } from '../types/models';
import { useSlateMotion } from '../utils/motionPresets';

interface WeekPageProps {
  activationCount?: number;
  signal: 'habits' | 'tasks';
  onSignalChange: (signal: 'habits' | 'tasks') => void;
  onOpenDateOnToday: (date: string) => void;
}

const WEEKDAY_SHORT = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

function formatWeekRange(weekDates: string[]): string {
  const start = parseLocalDate(weekDates[0]);
  const end = parseLocalDate(weekDates[6]);
  const startStr = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(start);
  const endStr = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(end);
  return `${startStr} – ${endStr}`;
}

export function WeekPage({
  activationCount = 0,
  signal,
  onSignalChange,
  onOpenDateOnToday,
}: WeekPageProps) {
  const { isOff, isFluid, cardRevealTransition, tapProps } = useSlateMotion();
  const today = getTodayDateString();
  const currentWeekMonday = getMondayOfWeek(today);
  const [weekMonday, setWeekMonday] = useState(currentWeekMonday);
  const [slideAnim, setSlideAnim] = useState('');

  const weekDates = useMemo(() => getWeekDates(weekMonday), [weekMonday]);

  const habits = useLiveQuery(() => db.habits.toArray(), [], [] as Habit[]);
  const weekLogs = useLiveQuery(
    () => db.habitLogs.where('date').anyOf(weekDates).toArray(),
    [weekDates],
    [] as HabitLog[]
  );
  const weekTasks = useLiveQuery(
    () => db.tasks.where('date').anyOf(weekDates).toArray(),
    [weekDates],
    [] as DailyTask[]
  );

  const summary = useMemo(
    () => calculateWeeklySummary(habits, weekLogs, weekTasks, weekMonday),
    [habits, weekLogs, weekTasks, weekMonday]
  );

  const habitBreakdown = useMemo(
    () => calculateWeeklyHabitsBreakdown(habits, weekLogs, weekMonday),
    [habits, weekLogs, weekMonday]
  );

  const isCurrentWeek = weekMonday === currentWeekMonday;
  const reentryKey = `${activationCount}-${weekMonday}`;
  const chartReentryKey = `${activationCount}-${signal}-${weekMonday}`;

  const stepWeek = (deltaDays: number) => {
    void HapticManager.navTick();
    setSlideAnim(deltaDays < 0 ? 'animate-slide-left' : 'animate-slide-right');
    setWeekMonday((m) => addDays(m, deltaDays));
  };

  return (
    <div className="space-y-4 px-[clamp(12px,4vw,20px)] pt-2">
      {/* Week Navigation Header */}
      <header className="flex items-center justify-between gap-2">
        <h1 className="truncate font-mono text-[clamp(1.125rem,5vw,1.375rem)] font-semibold leading-[30px] tracking-[-0.02em] text-[var(--text-primary)] tabular-nums">
          {formatWeekRange(weekDates)}
        </h1>

        <div className="flex shrink-0 items-center gap-2">
          {!isCurrentWeek && (
            <motion.button
              type="button"
              whileTap={tapProps.whileTap}
              transition={tapProps.transition}
              onClick={() => {
                void HapticManager.navTick();
                setSlideAnim(
                  weekMonday < currentWeekMonday
                    ? 'animate-slide-right'
                    : 'animate-slide-left'
                );
                setWeekMonday(currentWeekMonday);
              }}
              className="glass-lens min-h-[44px] cursor-pointer rounded-full px-3.5 text-[12px] font-medium text-[var(--accent-habit)]"
            >
              This Week
            </motion.button>
          )}

          <motion.button
            type="button"
            whileTap={tapProps.whileTap}
            transition={tapProps.transition}
            onClick={() => stepWeek(-7)}
            aria-label="Previous week"
            className="glass-lens flex h-[44px] w-[44px] cursor-pointer items-center justify-center rounded-full text-[var(--text-primary)]"
          >
            <ChevronLeft className="h-5 w-5" strokeWidth={1.75} />
          </motion.button>

          <motion.button
            type="button"
            whileTap={tapProps.whileTap}
            transition={tapProps.transition}
            onClick={() => stepWeek(7)}
            aria-label="Next week"
            className="glass-lens flex h-[44px] w-[44px] cursor-pointer items-center justify-center rounded-full text-[var(--text-primary)]"
          >
            <ChevronRight className="h-5 w-5" strokeWidth={1.75} />
          </motion.button>
        </div>
      </header>

      <div key={weekMonday} className={`space-y-4 ${slideAnim}`}>
        {/* Separated Weekly Summary Tiles */}
        <section
          aria-label="Weekly summary"
          className="grid grid-cols-2 gap-2.5 sm:gap-3"
        >
          <div className="glass-surface flex min-w-0 items-center gap-2.5 rounded-[26px] p-3.5 sm:gap-3 sm:p-4">
            <ProgressRing
              size={48}
              strokeWidth={5}
              percentage={summary.habitPercentage}
              strokeColor="var(--accent-habit)"
              hasData={summary.hasScheduledHabits}
              resetTrigger={reentryKey}
            />
            <div className="min-w-0">
              <p className="truncate text-[12px] font-medium text-[var(--text-secondary)]">
                Weekly Habits
              </p>
              <p className="font-mono text-[clamp(1.125rem,5vw,1.375rem)] font-semibold leading-tight text-[var(--text-primary)] tabular-nums">
                {summary.hasScheduledHabits ? (
                  <AnimatedNumber
                    value={summary.habitPercentage}
                    suffix="%"
                    durationMs={260}
                    resetTrigger={reentryKey}
                  />
                ) : (
                  '—'
                )}
              </p>
              <p className="mt-0.5 truncate font-mono text-[11px] text-[var(--text-muted)] tabular-nums sm:text-[12px]">
                {summary.hasScheduledHabits
                  ? `${summary.habitCompletedCount}/${summary.habitScheduledCount} due`
                  : 'None due'}
              </p>
            </div>
          </div>

          <div className="glass-surface flex min-w-0 items-center gap-2.5 rounded-[26px] p-3.5 sm:gap-3 sm:p-4">
            <ProgressRing
              size={48}
              strokeWidth={5}
              percentage={summary.taskPercentage}
              strokeColor="var(--accent-task)"
              hasData={summary.hasTasks}
              resetTrigger={reentryKey}
            />
            <div className="min-w-0">
              <p className="truncate text-[12px] font-medium text-[var(--text-secondary)]">
                Weekly Tasks
              </p>
              <p className="font-mono text-[clamp(1.125rem,5vw,1.375rem)] font-semibold leading-tight text-[var(--text-primary)] tabular-nums">
                {summary.hasTasks ? (
                  <AnimatedNumber
                    value={summary.taskPercentage}
                    suffix="%"
                    durationMs={260}
                    resetTrigger={reentryKey}
                  />
                ) : (
                  '—'
                )}
              </p>
              <p className="mt-0.5 truncate font-mono text-[11px] text-[var(--text-muted)] tabular-nums sm:text-[12px]">
                {summary.hasTasks
                  ? `${summary.taskCompletedCount}/${summary.taskTotalCount} done`
                  : 'No tasks'}
              </p>
            </div>
          </div>
        </section>

        {/* Mon–Sun Bar Chart Card */}
        <WeeklyBarChart
          weekDates={weekDates}
          dailyHabits={summary.dailyHabits}
          dailyTasks={summary.dailyTasks}
          today={today}
          reentryKey={chartReentryKey}
          signal={signal}
          onSignalChange={onSignalChange}
          onOpenDate={onOpenDateOnToday}
        />

        {/* Per-Habit Weekly Consistency List */}
        <motion.section
          key={reentryKey}
          initial={isOff ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={
            isOff
              ? { duration: 0 }
              : {
                  ...cardRevealTransition,
                  delay: isFluid ? 0.04 : 0,
                }
          }
          aria-label="Per-habit weekly consistency"
          className="space-y-2.5"
        >
          <h2 className="px-1 text-[16px] font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
            Habit Breakdown
          </h2>

          {habitBreakdown.length > 0 ? (
            <div className="glass-surface divide-y divide-[var(--glass-divider)] overflow-hidden rounded-[26px]">
              {habitBreakdown.map((item) => {
                const accent =
                  item.habit.color ??
                  (item.kind === 'weekly_quota'
                    ? 'var(--accent-sand)'
                    : 'var(--accent-habit)');

                const tallyLabel =
                  item.kind === 'weekly_quota'
                    ? `${item.completedCount}/${item.targetCount} this wk`
                    : `${item.completedCount}/${item.targetCount} days`;

                return (
                  <div key={item.habit.id} className="space-y-2.5 px-4 py-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        {item.habit.icon ? (
                          <span
                            className="shrink-0 text-sm leading-none"
                            aria-hidden="true"
                          >
                            {item.habit.icon}
                          </span>
                        ) : (
                          <span
                            aria-hidden="true"
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: accent }}
                          />
                        )}
                        <p className="truncate text-[14px] font-medium text-[var(--text-primary)]">
                          {item.habit.title}
                        </p>
                      </div>

                      <span className="shrink-0 font-mono text-[12px] font-medium text-[var(--text-secondary)] tabular-nums">
                        {tallyLabel}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-1.5">
                        {item.days.map((day, idx) => {
                          const isDone = day.status === 'completed';
                          const isPartial = day.status === 'partial';
                          const isMissed = day.status === 'missed';

                          return (
                            <div
                              key={day.date}
                              title={`${day.date}: ${day.status}`}
                              className="flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-semibold"
                              style={
                                isDone
                                  ? {
                                      backgroundColor: accent,
                                      color: item.habit.color
                                        ? '#0f1418'
                                        : item.kind === 'weekly_quota'
                                          ? 'var(--accent-sand-on)'
                                          : 'var(--accent-habit-on)',
                                    }
                                  : isPartial
                                    ? {
                                        backgroundColor: 'var(--glass-track)',
                                        border: `1.5px solid ${accent}`,
                                        color: 'var(--text-primary)',
                                      }
                                    : isMissed
                                      ? {
                                          backgroundColor: 'var(--glass-track)',
                                          color: 'var(--text-secondary)',
                                        }
                                      : {
                                          backgroundColor: 'transparent',
                                          color: 'var(--text-muted)',
                                          opacity: 0.45,
                                        }
                              }
                            >
                              {WEEKDAY_SHORT[idx]}
                            </div>
                          );
                        })}
                      </div>

                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--glass-track)]">
                        <div
                          className="h-full rounded-full transition-[width] duration-200"
                          style={{
                            width: `${item.percentage}%`,
                            backgroundColor: accent,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="glass-surface rounded-[26px] px-4 py-5 text-[13px] text-[var(--text-muted)]">
              No active habits recorded during this week.
            </div>
          )}
        </motion.section>
      </div>
    </div>
  );
}
