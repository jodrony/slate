import type { Habit, ScheduleRule } from '../types/models';
import { getDayOfWeek, getNextMonday } from './dates';

/**
 * Returns true if the habit existed on `date` and had not yet been archived on or before `date`.
 */
export function isHabitActiveOnDate(habit: Habit, date: string): boolean {
  if (date < habit.createdAt) {
    return false;
  }
  if (habit.archivedAt && date >= habit.archivedAt) {
    return false;
  }
  return true;
}

/**
 * Resolves the active ScheduleRule for `date` by selecting the rule
 * with the latest `effectiveFrom <= date`.
 */
export function resolveScheduleForDate(
  habit: Habit,
  date: string
): ScheduleRule | null {
  let activeRule: ScheduleRule | null = null;

  for (const rule of habit.schedules) {
    if (rule.effectiveFrom <= date) {
      if (!activeRule || rule.effectiveFrom >= activeRule.effectiveFrom) {
        activeRule = rule;
      }
    }
  }

  return activeRule;
}

/**
 * Returns true if a fixed-day habit (`daily` or `weekdays`) is scheduled on `date`.
 * Weekly quota habits return false here so they never penalize rest days in daily consistency.
 */
export function isHabitScheduledOnDate(habit: Habit, date: string): boolean {
  if (!isHabitActiveOnDate(habit, date)) {
    return false;
  }

  const rule = resolveScheduleForDate(habit, date);
  if (!rule) {
    return false;
  }

  if (rule.type === 'daily') {
    return true;
  }

  if (rule.type === 'weekdays') {
    return rule.daysOfWeek.includes(getDayOfWeek(date));
  }

  return false;
}

/**
 * Returns true if the habit can be logged on `date` (either scheduled fixed-day or active weekly quota).
 */
export function isHabitLoggableOnDate(habit: Habit, date: string): boolean {
  if (!isHabitActiveOnDate(habit, date)) {
    return false;
  }

  const rule = resolveScheduleForDate(habit, date);
  if (!rule) {
    return false;
  }

  if (rule.type === 'weekly_quota') {
    return true;
  }

  return isHabitScheduledOnDate(habit, date);
}

/**
 * Returns the default `effectiveFrom` date when editing a habit's schedule:
 * - `daily` / `weekdays`: today
 * - `weekly_quota`: next Monday
 */
export function getDefaultEffectiveFrom(
  scheduleType: ScheduleRule['type'],
  today: string
): string {
  return scheduleType === 'weekly_quota' ? getNextMonday(today) : today;
}

/**
 * Inserts or replaces a ScheduleRule for its `effectiveFrom` date and returns
 * a new array sorted ascending by `effectiveFrom`.
 * Preserves earlier rules so historical calculations remain accurate.
 */
export function upsertScheduleRule(
  existing: ScheduleRule[],
  nextRule: ScheduleRule
): ScheduleRule[] {
  const filtered = existing.filter(
    (rule) => rule.effectiveFrom !== nextRule.effectiveFrom
  );
  return [...filtered, nextRule].sort((a, b) =>
    a.effectiveFrom.localeCompare(b.effectiveFrom)
  );
}
