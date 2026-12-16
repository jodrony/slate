import type { DailyTask, Habit, HabitLog } from '../types/models';
import {
  addDays,
  formatLocalDate,
  getDayOfWeek,
  getMondayOfWeek,
  getWeekDates,
} from './dates';
import {
  isHabitActiveOnDate,
  isHabitScheduledOnDate,
  resolveScheduleForDate,
} from './schedules';

export interface DailyHabitConsistency {
  date: string;
  percentage: number; // 0..100
  completedCount: number;
  scheduledCount: number;
  hasScheduledHabits: boolean;
}

export interface DailyTaskExecution {
  date: string;
  percentage: number; // 0..100
  completedCount: number;
  pendingCount: number;
  carriedOverCount: number;
  totalCount: number;
  hasTasks: boolean;
}

export interface WeeklyQuotaProgress {
  habitId: string;
  weekDates: string[]; // Mon..Sun
  totalLogged: number;
  weeklyTarget: number;
  percentage: number; // Capped at 100
  isComplete: boolean;
}

/**
 * Computes capped progress ratio (0..1) and percentage (0..100) for a numerical target.
 */
export function calculateNumericalProgress(
  currentValue: number,
  targetValue: number
): { ratio: number; percentage: number; isComplete: boolean } {
  if (targetValue <= 0) {
    const complete = currentValue > 0;
    return {
      ratio: complete ? 1 : 0,
      percentage: complete ? 100 : 0,
      isComplete: complete,
    };
  }

  const safeValue = Math.max(0, currentValue);
  const ratio = Math.min(1, safeValue / targetValue);
  const percentage = Math.min(100, Math.round(ratio * 100));

  return {
    ratio,
    percentage,
    isComplete: safeValue >= targetValue,
  };
}

/**
 * Computes completion ratio (0..1) for a single fixed-day habit on a specific date.
 */
export function getHabitDayProgress(
  habit: Habit,
  value: number
): { ratio: number; percentage: number; isComplete: boolean } {
  if (habit.target) {
    return calculateNumericalProgress(value, habit.target.targetValue);
  }

  const isComplete = value >= 1;
  return {
    ratio: isComplete ? 1 : 0,
    percentage: isComplete ? 100 : 0,
    isComplete,
  };
}

/**
 * Computes Daily Habit Consistency % strictly from fixed-day habits (`daily` / `weekdays`)
 * scheduled on `date`. Weekly quota habits and tasks are excluded.
 */
export function calculateDailyHabitConsistency(
  habits: Habit[],
  logs: HabitLog[],
  date: string
): DailyHabitConsistency {
  const scheduledHabits = habits.filter((habit) =>
    isHabitScheduledOnDate(habit, date)
  );

  if (scheduledHabits.length === 0) {
    return {
      date,
      percentage: 0,
      completedCount: 0,
      scheduledCount: 0,
      hasScheduledHabits: false,
    };
  }

  const logByHabitId = new Map<string, number>();
  for (const log of logs) {
    if (log.date === date) {
      logByHabitId.set(log.habitId, log.value);
    }
  }

  let ratioSum = 0;
  let completedCount = 0;

  for (const habit of scheduledHabits) {
    const value = logByHabitId.get(habit.id) ?? 0;
    const progress = getHabitDayProgress(habit, value);
    ratioSum += progress.ratio;
    if (progress.isComplete) {
      completedCount += 1;
    }
  }

  const percentage = Math.min(
    100,
    Math.round((ratioSum / scheduledHabits.length) * 100)
  );

  return {
    date,
    percentage,
    completedCount,
    scheduledCount: scheduledHabits.length,
    hasScheduledHabits: true,
  };
}

/**
 * Computes Daily Task Execution % separately from habits.
 * Tasks marked `carried_over` remain in `totalCount` to preserve the day's denominator.
 */
export function calculateDailyTaskExecution(
  tasks: DailyTask[],
  date: string
): DailyTaskExecution {
  const dayTasks = tasks.filter((task) => task.date === date);

  if (dayTasks.length === 0) {
    return {
      date,
      percentage: 0,
      completedCount: 0,
      pendingCount: 0,
      carriedOverCount: 0,
      totalCount: 0,
      hasTasks: false,
    };
  }

  let completedCount = 0;
  let pendingCount = 0;
  let carriedOverCount = 0;
  let ratioSum = 0;

  for (const task of dayTasks) {
    if (task.status === 'completed') {
      completedCount += 1;
      ratioSum += 1;
    } else if (task.status === 'carried_over') {
      carriedOverCount += 1;
    } else {
      pendingCount += 1;
      if (task.target) {
        const progress = calculateNumericalProgress(
          task.currentValue ?? 0,
          task.target.targetValue
        );
        ratioSum += progress.ratio;
      }
    }
  }

  const percentage = Math.min(
    100,
    Math.round((ratioSum / dayTasks.length) * 100)
  );

  return {
    date,
    percentage,
    completedCount,
    pendingCount,
    carriedOverCount,
    totalCount: dayTasks.length,
    hasTasks: true,
  };
}

/**
 * Computes Mon–Sun weekly quota progress for a `weekly_quota` habit, capped at 100%.
 * Resets cleanly every Monday with zero debt rollover.
 */
export function calculateWeeklyQuotaProgress(
  habit: Habit,
  logs: HabitLog[],
  referenceDate: string
): WeeklyQuotaProgress | null {
  const weekDates = getWeekDates(referenceDate);
  const weekEnd = weekDates[6];

  // Resolve the active rule for this calendar week (prefer referenceDate, fallback to weekEnd for mid-week creation)
  const rule =
    resolveScheduleForDate(habit, referenceDate) ??
    resolveScheduleForDate(habit, weekEnd);

  if (!rule || rule.type !== 'weekly_quota') {
    return null;
  }

  // Ensure the habit was active for at least part of this week
  const hasActiveDayInWeek = weekDates.some((d) => isHabitActiveOnDate(habit, d));
  if (!hasActiveDayInWeek) {
    return null;
  }

  const weekSet = new Set(weekDates);
  let totalLogged = 0;

  for (const log of logs) {
    if (log.habitId === habit.id && weekSet.has(log.date)) {
      totalLogged += Math.max(0, log.value);
    }
  }

  const progress = calculateNumericalProgress(totalLogged, rule.weeklyTarget);

  return {
    habitId: habit.id,
    weekDates,
    totalLogged,
    weeklyTarget: rule.weeklyTarget,
    percentage: progress.percentage,
    isComplete: totalLogged >= rule.weeklyTarget,
  };
}

export interface WeeklySummaryStats {
  weekDates: string[];
  dailyHabits: DailyHabitConsistency[];
  dailyTasks: DailyTaskExecution[];
  habitCompletedCount: number;
  habitScheduledCount: number;
  habitPercentage: number;
  hasScheduledHabits: boolean;
  taskCompletedCount: number;
  taskTotalCount: number;
  taskPercentage: number;
  hasTasks: boolean;
}

/**
 * Computes separated Weekly Habit Consistency and Weekly Task Execution across a Mon–Sun week.
 */
export function calculateWeeklySummary(
  habits: Habit[],
  logs: HabitLog[],
  tasks: DailyTask[],
  referenceDate: string
): WeeklySummaryStats {
  const weekDates = getWeekDates(referenceDate);
  const dailyHabits = weekDates.map((date) =>
    calculateDailyHabitConsistency(habits, logs, date)
  );
  const dailyTasks = weekDates.map((date) =>
    calculateDailyTaskExecution(tasks, date)
  );

  const logMap = new Map<string, number>();
  for (const log of logs) {
    logMap.set(`${log.habitId}_${log.date}`, log.value);
  }

  let habitCompletedCount = 0;
  let habitScheduledCount = 0;
  let habitRatioSum = 0;

  for (const date of weekDates) {
    for (const habit of habits) {
      if (!isHabitScheduledOnDate(habit, date)) continue;
      habitScheduledCount += 1;
      const val = logMap.get(`${habit.id}_${date}`) ?? 0;
      const prog = getHabitDayProgress(habit, val);
      habitRatioSum += prog.ratio;
      if (prog.isComplete) {
        habitCompletedCount += 1;
      }
    }
  }

  const habitPercentage =
    habitScheduledCount > 0
      ? Math.min(100, Math.round((habitRatioSum / habitScheduledCount) * 100))
      : 0;

  const weekSet = new Set(weekDates);
  let taskCompletedCount = 0;
  let taskTotalCount = 0;
  let taskRatioSum = 0;

  for (const task of tasks) {
    if (!weekSet.has(task.date)) continue;
    taskTotalCount += 1;
    if (task.status === 'completed') {
      taskCompletedCount += 1;
      taskRatioSum += 1;
    } else if (task.status === 'pending' && task.target) {
      taskRatioSum += calculateNumericalProgress(
        task.currentValue ?? 0,
        task.target.targetValue
      ).ratio;
    }
  }

  const taskPercentage =
    taskTotalCount > 0
      ? Math.min(100, Math.round((taskRatioSum / taskTotalCount) * 100))
      : 0;

  return {
    weekDates,
    dailyHabits,
    dailyTasks,
    habitCompletedCount,
    habitScheduledCount,
    habitPercentage,
    hasScheduledHabits: habitScheduledCount > 0,
    taskCompletedCount,
    taskTotalCount,
    taskPercentage,
    hasTasks: taskTotalCount > 0,
  };
}

export type WeeklyDayCellStatus =
  | 'completed'
  | 'partial'
  | 'missed'
  | 'rest'
  | 'inactive';

export interface PerHabitWeeklyDay {
  date: string;
  status: WeeklyDayCellStatus;
  value: number;
}

export interface PerHabitWeeklyItem {
  habit: Habit;
  kind: 'fixed' | 'weekly_quota';
  days: PerHabitWeeklyDay[];
  completedCount: number;
  targetCount: number;
  percentage: number; // Capped at 100
}

/**
 * Computes per-habit Mon–Sun consistency breakdown for every habit active in the reference week.
 */
export function calculateWeeklyHabitsBreakdown(
  habits: Habit[],
  logs: HabitLog[],
  referenceDate: string
): PerHabitWeeklyItem[] {
  const weekDates = getWeekDates(referenceDate);
  const logMap = new Map<string, number>();
  for (const log of logs) {
    logMap.set(`${log.habitId}_${log.date}`, log.value);
  }

  const results: PerHabitWeeklyItem[] = [];

  for (const habit of habits) {
    const activeAnyDay = weekDates.some((d) => isHabitActiveOnDate(habit, d));
    if (!activeAnyDay) continue;

    const quotaProgress = calculateWeeklyQuotaProgress(
      habit,
      logs,
      referenceDate
    );

    if (quotaProgress) {
      const days: PerHabitWeeklyDay[] = weekDates.map((date) => {
        if (!isHabitActiveOnDate(habit, date)) {
          return { date, status: 'inactive', value: 0 };
        }
        const value = logMap.get(`${habit.id}_${date}`) ?? 0;
        return {
          date,
          status: value >= 1 ? 'completed' : 'rest',
          value,
        };
      });

      results.push({
        habit,
        kind: 'weekly_quota',
        days,
        completedCount: quotaProgress.totalLogged,
        targetCount: quotaProgress.weeklyTarget,
        percentage: quotaProgress.percentage,
      });
      continue;
    }

    let scheduledDays = 0;
    let completedDays = 0;
    let ratioSum = 0;

    const days: PerHabitWeeklyDay[] = weekDates.map((date) => {
      if (!isHabitActiveOnDate(habit, date)) {
        return { date, status: 'inactive', value: 0 };
      }
      if (!isHabitScheduledOnDate(habit, date)) {
        return { date, status: 'rest', value: 0 };
      }
      scheduledDays += 1;
      const value = logMap.get(`${habit.id}_${date}`) ?? 0;
      const progress = getHabitDayProgress(habit, value);
      ratioSum += progress.ratio;

      if (progress.isComplete) {
        completedDays += 1;
        return { date, status: 'completed', value };
      }
      if (value > 0) {
        return { date, status: 'partial', value };
      }
      return { date, status: 'missed', value };
    });

    if (scheduledDays === 0) continue;

    results.push({
      habit,
      kind: 'fixed',
      days,
      completedCount: completedDays,
      targetCount: scheduledDays,
      percentage: Math.min(100, Math.round((ratioSum / scheduledDays) * 100)),
    });
  }

  return results;
}

export interface MonthCalendarGrid {
  monthDates: string[];
  gridCells: (string | null)[];
}

/**
 * Generates local "YYYY-MM-DD" dates and Mon–Sun padded 7-column cells for a month (`monthIndex0`: 0..11).
 */
export function getMonthCalendarGrid(
  year: number,
  monthIndex0: number
): MonthCalendarGrid {
  const daysInMonth = new Date(year, monthIndex0 + 1, 0).getDate();
  const monthDates: string[] = [];

  for (let day = 1; day <= daysInMonth; day += 1) {
    monthDates.push(formatLocalDate(new Date(year, monthIndex0, day)));
  }

  const firstDayOfWeek = getDayOfWeek(monthDates[0]); // 0=Sun..6=Sat
  const leadingEmpty = firstDayOfWeek === 0 ? 6 : firstDayOfWeek - 1;
  const gridCells: (string | null)[] = [
    ...Array.from({ length: leadingEmpty }, () => null),
    ...monthDates,
  ];

  while (gridCells.length % 7 !== 0) {
    gridCells.push(null);
  }

  return { monthDates, gridCells };
}

export interface HabitStreakMetrics {
  habitId: string;
  kind: 'fixed' | 'weekly_quota';
  currentStreak: number; // Days for fixed; consecutive Mon–Sun weeks for weekly_quota
  bestStreak: number;
  consistency30Days: number; // 0..100
  has30DayData: boolean;
}

/**
 * Computes current streak, best streak, and 30-day consistency % for a habit up to `today`.
 * - Fixed-day habits strictly skip unscheduled rest days so rest days never break streaks.
 * - Weekly quota habits count consecutive Mon–Sun weeks meeting >= 100% of that week's target.
 */
export function calculateHabitStreakMetrics(
  habit: Habit,
  logs: HabitLog[],
  today: string
): HabitStreakMetrics {
  const endDate =
    habit.archivedAt && habit.archivedAt <= today
      ? addDays(habit.archivedAt, -1)
      : today;

  const currentRule =
    resolveScheduleForDate(habit, endDate) ??
    habit.schedules[habit.schedules.length - 1];
  const isQuota = currentRule?.type === 'weekly_quota';

  const logMap = new Map<string, number>();
  for (const log of logs) {
    if (log.habitId === habit.id) {
      logMap.set(log.date, log.value);
    }
  }

  const windowStart = addDays(today, -29);

  if (isQuota) {
    let currentStreak = 0;
    let bestStreak = 0;
    let runningWeeks = 0;

    if (habit.createdAt <= endDate) {
      const startMonday = getMondayOfWeek(habit.createdAt);
      const endMonday = getMondayOfWeek(endDate);
      const currentCalendarMonday = getMondayOfWeek(today);

      let cursor = startMonday;
      while (cursor <= endMonday) {
        const progress = calculateWeeklyQuotaProgress(habit, logs, cursor);
        if (progress) {
          if (progress.isComplete) {
            runningWeeks += 1;
            bestStreak = Math.max(bestStreak, runningWeeks);
          } else if (cursor < currentCalendarMonday) {
            runningWeeks = 0;
          }
        }
        cursor = addDays(cursor, 7);
      }
      currentStreak = runningWeeks;
    }

    // 30-day consistency across Mon–Sun weeks overlapping [windowStart..today]
    const firstWindowMonday = getMondayOfWeek(windowStart);
    const lastWindowMonday = getMondayOfWeek(today);
    let weekRatioSum = 0;
    let weekCount = 0;
    let cursor = firstWindowMonday;

    while (cursor <= lastWindowMonday) {
      const progress = calculateWeeklyQuotaProgress(habit, logs, cursor);
      if (progress) {
        weekRatioSum += Math.min(
          1,
          progress.weeklyTarget > 0
            ? progress.totalLogged / progress.weeklyTarget
            : 0
        );
        weekCount += 1;
      }
      cursor = addDays(cursor, 7);
    }

    return {
      habitId: habit.id,
      kind: 'weekly_quota',
      currentStreak,
      bestStreak,
      consistency30Days:
        weekCount > 0
          ? Math.min(100, Math.round((weekRatioSum / weekCount) * 100))
          : 0,
      has30DayData: weekCount > 0,
    };
  }

  // Fixed-day habit streak (skip unscheduled rest days)
  let runningStreak = 0;
  let bestStreak = 0;

  if (habit.createdAt <= endDate) {
    let cursor = habit.createdAt;
    while (cursor <= endDate) {
      if (isHabitScheduledOnDate(habit, cursor)) {
        const value = logMap.get(cursor) ?? 0;
        const { isComplete } = getHabitDayProgress(habit, value);
        if (isComplete) {
          runningStreak += 1;
          bestStreak = Math.max(bestStreak, runningStreak);
        } else if (cursor < today) {
          runningStreak = 0;
        }
      }
      cursor = addDays(cursor, 1);
    }
  }

  let windowScheduled = 0;
  let windowRatioSum = 0;
  let windowCursor = windowStart;
  while (windowCursor <= today) {
    if (isHabitScheduledOnDate(habit, windowCursor)) {
      windowScheduled += 1;
      const value = logMap.get(windowCursor) ?? 0;
      windowRatioSum += getHabitDayProgress(habit, value).ratio;
    }
    windowCursor = addDays(windowCursor, 1);
  }

  return {
    habitId: habit.id,
    kind: 'fixed',
    currentStreak: runningStreak,
    bestStreak,
    consistency30Days:
      windowScheduled > 0
        ? Math.min(100, Math.round((windowRatioSum / windowScheduled) * 100))
        : 0,
    has30DayData: windowScheduled > 0,
  };
}
