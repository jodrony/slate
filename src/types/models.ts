export type ScheduleRule =
  | { effectiveFrom: string; type: 'daily' }
  | { effectiveFrom: string; type: 'weekdays'; daysOfWeek: number[] } // 0=Sun..6=Sat
  | { effectiveFrom: string; type: 'weekly_quota'; weeklyTarget: number }; // Mon-Sun

export interface NumericalTarget {
  targetValue: number;
  unit: string;
  step: number;
}

export interface Habit {
  id: string;
  title: string;
  schedules: ScheduleRule[]; // Sorted ascending by effectiveFrom
  target?: NumericalTarget; // Omitted = binary checkbox
  icon?: string; // Optional user-selected emoji/icon
  color?: string; // Optional custom accent hex
  createdAt: string; // YYYY-MM-DD
  archivedAt?: string; // YYYY-MM-DD
}

export interface HabitLog {
  id: string; // `${habitId}_${date}`
  habitId: string;
  date: string; // YYYY-MM-DD
  value: number; // Binary: 0|1, Weekly Quota: session count (0,1,2..), Numerical: daily total
  note?: string;
}

export interface DailyTask {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  status: 'pending' | 'completed' | 'carried_over';
  rootTaskId: string; // Equals `id` on original task; points to first origin on copies
  target?: NumericalTarget;
  currentValue?: number; // Used only if `target` exists
  createdAt: string;
}

export type MotionMode = 'fluid' | 'reduced' | 'off';

export interface AppSettings {
  id: 'default';
  theme: 'dark' | 'light';
  reminderEnabled: boolean;
  reminderTime: string; // "HH:mm", default "21:30"
  hapticsEnabled?: boolean;
  motionMode?: MotionMode;
  autoSortCompleted?: boolean;
}
