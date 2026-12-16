import Dexie, { type EntityTable } from 'dexie';
import type { AppSettings, DailyTask, Habit, HabitLog } from '../types/models';

export class SlateDatabase extends Dexie {
  habits!: EntityTable<Habit, 'id'>;
  habitLogs!: EntityTable<HabitLog, 'id'>;
  tasks!: EntityTable<DailyTask, 'id'>;
  settings!: EntityTable<AppSettings, 'id'>;

  constructor() {
    super('slate-db');
    this.version(1).stores({
      habits: 'id, archivedAt',
      habitLogs: 'id, habitId, date, [habitId+date]',
      tasks: 'id, date, status, rootTaskId',
      settings: 'id',
    });
    this.version(2).stores({
      habits: 'id, archivedAt',
      habitLogs: 'id, habitId, date, [habitId+date]',
      tasks: 'id, date, status, rootTaskId',
      settings: 'id',
    });
  }
}

export const db = new SlateDatabase();

export const DEFAULT_SETTINGS: AppSettings = {
  id: 'default',
  theme: 'dark',
  reminderEnabled: false,
  reminderTime: '21:30',
  autoSortCompleted: true,
};
