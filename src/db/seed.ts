import { getMondayOfWeek, getTodayDateString } from '../engine/dates';
import type { DailyTask, Habit, HabitLog } from '../types/models';
import { db, DEFAULT_SETTINGS } from './database';

let activeSeedPromise: Promise<void> | null = null;

/**
 * Populates initial sample data into `slate-db` only when the database is completely empty.
 * Guarded against concurrent invocations for React StrictMode safety.
 */
export function seedDatabaseIfEmpty(): Promise<void> {
  if (!activeSeedPromise) {
    activeSeedPromise = runSeed().finally(() => {
      activeSeedPromise = null;
    });
  }
  return activeSeedPromise;
}

async function runSeed(): Promise<void> {
  await db.transaction(
    'rw',
    db.habits,
    db.habitLogs,
    db.tasks,
    db.settings,
    async () => {
      const [habitCount, logCount, taskCount, settingsCount] = await Promise.all([
        db.habits.count(),
        db.habitLogs.count(),
        db.tasks.count(),
        db.settings.count(),
      ]);

      if (settingsCount === 0) {
        await db.settings.put(DEFAULT_SETTINGS);
      }

      if (habitCount > 0 || logCount > 0 || taskCount > 0) {
        return;
      }

      const today = getTodayDateString();
      const weekStart = getMondayOfWeek(today);

      const sampleHabits: Habit[] = [
        {
          id: 'habit-seed-1',
          title: 'Morning Sunlight & Walk',
          schedules: [{ effectiveFrom: weekStart, type: 'daily' }],
          createdAt: weekStart,
        },
        {
          id: 'habit-seed-2',
          title: 'Read 20 Minutes',
          schedules: [{ effectiveFrom: weekStart, type: 'daily' }],
          createdAt: weekStart,
        },
        {
          id: 'habit-seed-3',
          title: 'Hydration',
          schedules: [{ effectiveFrom: weekStart, type: 'daily' }],
          target: {
            targetValue: 8,
            unit: 'glasses',
            step: 1,
          },
          createdAt: weekStart,
        },
        {
          id: 'habit-seed-4',
          title: 'Strength Training',
          schedules: [
            { effectiveFrom: weekStart, type: 'weekly_quota', weeklyTarget: 4 },
          ],
          createdAt: weekStart,
        },
      ];

      const sampleLogs: HabitLog[] = [
        {
          id: `habit-seed-1_${today}`,
          habitId: 'habit-seed-1',
          date: today,
          value: 1,
        },
        {
          id: `habit-seed-3_${today}`,
          habitId: 'habit-seed-3',
          date: today,
          value: 4,
        },
        {
          id: `habit-seed-4_${today}`,
          habitId: 'habit-seed-4',
          date: today,
          value: 1,
        },
      ];

      const sampleTasks: DailyTask[] = [
        {
          id: 'task-seed-1',
          title: 'Review weekly priorities',
          date: today,
          status: 'completed',
          rootTaskId: 'task-seed-1',
          createdAt: today,
        },
        {
          id: 'task-seed-2',
          title: 'Clear inbox to zero',
          date: today,
          status: 'pending',
          rootTaskId: 'task-seed-2',
          createdAt: today,
        },
        {
          id: 'task-seed-3',
          title: 'Prepare tomorrow’s workspace',
          date: today,
          status: 'pending',
          rootTaskId: 'task-seed-3',
          createdAt: today,
        },
      ];

      await db.habits.bulkPut(sampleHabits);
      await db.habitLogs.bulkPut(sampleLogs);
      await db.tasks.bulkPut(sampleTasks);
    }
  );
}
