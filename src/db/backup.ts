import { getTodayDateString } from '../engine/dates';
import type { AppSettings, DailyTask, Habit, HabitLog } from '../types/models';
import { db, DEFAULT_SETTINGS } from './database';

export interface SlateBackupPayload {
  app: 'SLATE';
  schemaVersion: 1;
  exportedAt: string;
  habits: Habit[];
  habitLogs: HabitLog[];
  tasks: DailyTask[];
  settings: AppSettings[];
}

export interface ImportSummary {
  habitsCount: number;
  logsCount: number;
  tasksCount: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validateHabit(item: unknown): item is Habit {
  if (!isRecord(item)) return false;
  return (
    typeof item.id === 'string' &&
    typeof item.title === 'string' &&
    Array.isArray(item.schedules) &&
    typeof item.createdAt === 'string'
  );
}

function validateHabitLog(item: unknown): item is HabitLog {
  if (!isRecord(item)) return false;
  return (
    typeof item.id === 'string' &&
    typeof item.habitId === 'string' &&
    typeof item.date === 'string' &&
    typeof item.value === 'number' &&
    Number.isFinite(item.value) &&
    (item.note === undefined || typeof item.note === 'string')
  );
}

function validateTask(item: unknown): item is DailyTask {
  if (!isRecord(item)) return false;
  return (
    typeof item.id === 'string' &&
    typeof item.title === 'string' &&
    typeof item.date === 'string' &&
    (item.status === 'pending' ||
      item.status === 'completed' ||
      item.status === 'carried_over') &&
    typeof item.rootTaskId === 'string' &&
    typeof item.createdAt === 'string'
  );
}

export function validateBackupPayload(raw: unknown): SlateBackupPayload {
  if (!isRecord(raw)) {
    throw new Error('Backup file must be a JSON object.');
  }

  if (raw.app !== 'SLATE') {
    throw new Error('Invalid backup file: missing SLATE signature.');
  }

  if (raw.schemaVersion !== 1) {
    throw new Error('Unsupported backup schema version.');
  }

  if (
    !Array.isArray(raw.habits) ||
    !Array.isArray(raw.habitLogs) ||
    !Array.isArray(raw.tasks)
  ) {
    throw new Error('Backup is missing habits, habitLogs, or tasks arrays.');
  }

  if (!raw.habits.every(validateHabit)) {
    throw new Error('One or more habit records in backup are invalid.');
  }

  if (!raw.habitLogs.every(validateHabitLog)) {
    throw new Error('One or more habit log records in backup are invalid.');
  }

  if (!raw.tasks.every(validateTask)) {
    throw new Error('One or more task records in backup are invalid.');
  }

  const rawSettings = Array.isArray(raw.settings)
    ? raw.settings
    : isRecord(raw.settings)
      ? [raw.settings]
      : [DEFAULT_SETTINGS];

  const normalizedSettings: AppSettings[] = rawSettings
    .filter((s): s is Record<string, unknown> => isRecord(s))
    .map((s) => ({
      id: 'default',
      theme: s.theme === 'light' ? 'light' : 'dark',
      reminderEnabled: Boolean(s.reminderEnabled),
      reminderTime:
        typeof s.reminderTime === 'string' && /^\d{2}:\d{2}$/.test(s.reminderTime)
          ? s.reminderTime
          : '21:30',
      hapticsEnabled:
        typeof s.hapticsEnabled === 'boolean' ? s.hapticsEnabled : true,
      motionMode:
        s.motionMode === 'reduced' || s.motionMode === 'off'
          ? s.motionMode
          : 'fluid',
      autoSortCompleted:
        typeof s.autoSortCompleted === 'boolean' ? s.autoSortCompleted : true,
    }));

  return {
    app: 'SLATE',
    schemaVersion: 1,
    exportedAt:
      typeof raw.exportedAt === 'string'
        ? raw.exportedAt
        : new Date().toISOString(),
    habits: raw.habits,
    habitLogs: raw.habitLogs,
    tasks: raw.tasks,
    settings:
      normalizedSettings.length > 0
        ? [normalizedSettings[0]]
        : [DEFAULT_SETTINGS],
  };
}

export async function exportBackupPayload(): Promise<SlateBackupPayload> {
  return db.transaction(
    'r',
    db.habits,
    db.habitLogs,
    db.tasks,
    db.settings,
    async () => {
      const [habits, habitLogs, tasks, settings] = await Promise.all([
        db.habits.toArray(),
        db.habitLogs.toArray(),
        db.tasks.toArray(),
        db.settings.toArray(),
      ]);

      return {
        app: 'SLATE',
        schemaVersion: 1,
        exportedAt: new Date().toISOString(),
        habits,
        habitLogs,
        tasks,
        settings: settings.length > 0 ? settings : [DEFAULT_SETTINGS],
      };
    }
  );
}

export async function downloadBackupFile(): Promise<string> {
  const payload = await exportBackupPayload();
  const filename = `slate-backup-${getTodayDateString()}.json`;
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  return filename;
}

export async function importBackupPayload(
  raw: unknown
): Promise<ImportSummary> {
  const payload = validateBackupPayload(raw);

  await db.transaction(
    'rw',
    db.habits,
    db.habitLogs,
    db.tasks,
    db.settings,
    async () => {
      await Promise.all([
        db.habits.clear(),
        db.habitLogs.clear(),
        db.tasks.clear(),
        db.settings.clear(),
      ]);

      await Promise.all([
        payload.habits.length > 0 ? db.habits.bulkPut(payload.habits) : Promise.resolve(),
        payload.habitLogs.length > 0
          ? db.habitLogs.bulkPut(payload.habitLogs)
          : Promise.resolve(),
        payload.tasks.length > 0 ? db.tasks.bulkPut(payload.tasks) : Promise.resolve(),
        db.settings.bulkPut(payload.settings),
      ]);
    }
  );

  return {
    habitsCount: payload.habits.length,
    logsCount: payload.habitLogs.length,
    tasksCount: payload.tasks.length,
  };
}

export async function resetAllData(): Promise<void> {
  await db.transaction(
    'rw',
    db.habits,
    db.habitLogs,
    db.tasks,
    db.settings,
    async () => {
      await Promise.all([
        db.habits.clear(),
        db.habitLogs.clear(),
        db.tasks.clear(),
        db.settings.clear(),
      ]);
      await db.settings.put(DEFAULT_SETTINGS);
    }
  );
}
