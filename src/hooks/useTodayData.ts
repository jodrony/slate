import { useCallback, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/database';
import {
  calculateDailyHabitConsistency,
  calculateDailyTaskExecution,
  calculateWeeklyQuotaProgress,
  getHabitDayProgress,
  type WeeklyQuotaProgress,
} from '../engine/analytics';
import { carryTaskForward, getCarryForwardCandidates } from '../engine/carryForward';
import { addDays, getWeekDates, getYesterday } from '../engine/dates';
import {
  isHabitActiveOnDate,
  isHabitScheduledOnDate,
  resolveScheduleForDate,
  upsertScheduleRule,
} from '../engine/schedules';
import { HapticManager } from '../services/haptics';
import type {
  DailyTask,
  Habit,
  HabitLog,
  NumericalTarget,
  ScheduleRule,
} from '../types/models';

export interface DailyHabitItem {
  habit: Habit;
  value: number;
  note?: string;
  ratio: number;
  percentage: number;
  isComplete: boolean;
}

export interface WeeklyQuotaItem {
  habit: Habit;
  todayValue: number;
  todayNote?: string;
  progress: WeeklyQuotaProgress;
}

export interface WeekStripDaySummary {
  date: string;
  habitConsistency: ReturnType<typeof calculateDailyHabitConsistency>;
  taskExecution: ReturnType<typeof calculateDailyTaskExecution>;
}

export interface HabitDraftInput {
  title: string;
  scheduleRule: ScheduleRule;
  target?: NumericalTarget;
  icon?: string;
  color?: string;
}

export function useTodayData(
  selectedDate: string,
  today: string,
  autoSortCompleted = true
) {
  const [dismissedCarryIds, setDismissedCarryIds] = useState<string[]>([]);

  const weekDates = useMemo(() => getWeekDates(selectedDate), [selectedDate]);
  const yesterday = useMemo(() => getYesterday(today), [today]);

  const relevantTaskDates = useMemo(
    () => Array.from(new Set([...weekDates, yesterday])),
    [weekDates, yesterday]
  );

  const habits = useLiveQuery(() => db.habits.toArray(), [], [] as Habit[]);
  const weekLogs = useLiveQuery(
    () => db.habitLogs.where('date').anyOf(weekDates).toArray(),
    [weekDates],
    []
  );
  const relevantTasks = useLiveQuery(
    () => db.tasks.where('date').anyOf(relevantTaskDates).toArray(),
    [relevantTaskDates],
    [] as DailyTask[]
  );

  const selectedLogMap = useMemo(() => {
    const map = new Map<string, HabitLog>();
    for (const log of weekLogs) {
      if (log.date === selectedDate) {
        map.set(log.habitId, log);
      }
    }
    return map;
  }, [weekLogs, selectedDate]);

  const dailyHabits = useMemo<DailyHabitItem[]>(() => {
    const items = habits
      .filter((habit) => isHabitScheduledOnDate(habit, selectedDate))
      .map((habit) => {
        const log = selectedLogMap.get(habit.id);
        const value = log?.value ?? 0;
        const progress = getHabitDayProgress(habit, value);
        return {
          habit,
          value,
          ...(log?.note ? { note: log.note } : {}),
          ratio: progress.ratio,
          percentage: progress.percentage,
          isComplete: progress.isComplete,
        };
      });

    if (!autoSortCompleted) return items;
    return [...items].sort((a, b) => Number(a.isComplete) - Number(b.isComplete));
  }, [habits, selectedDate, selectedLogMap, autoSortCompleted]);

  const weeklyQuotaHabits = useMemo<WeeklyQuotaItem[]>(() => {
    const items: WeeklyQuotaItem[] = [];
    for (const habit of habits) {
      if (!isHabitActiveOnDate(habit, selectedDate)) continue;
      const activeRule = resolveScheduleForDate(habit, selectedDate);
      if (!activeRule || activeRule.type !== 'weekly_quota') continue;
      const progress = calculateWeeklyQuotaProgress(habit, weekLogs, selectedDate);
      if (!progress) continue;
      const log = selectedLogMap.get(habit.id);
      items.push({
        habit,
        todayValue: log?.value ?? 0,
        ...(log?.note ? { todayNote: log.note } : {}),
        progress,
      });
    }
    return items;
  }, [habits, weekLogs, selectedDate, selectedLogMap]);

  const dayTasks = useMemo(() => {
    const statusOrder: Record<DailyTask['status'], number> = {
      pending: 0,
      completed: 1,
      carried_over: 2,
    };

    return relevantTasks
      .filter((task) => task.date === selectedDate)
      .sort((a, b) => {
        if (autoSortCompleted && a.status !== b.status) {
          return statusOrder[a.status] - statusOrder[b.status];
        }
        return a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id);
      });
  }, [relevantTasks, selectedDate, autoSortCompleted]);

  const habitConsistency = useMemo(
    () => calculateDailyHabitConsistency(habits, weekLogs, selectedDate),
    [habits, weekLogs, selectedDate]
  );

  const taskExecution = useMemo(
    () => calculateDailyTaskExecution(relevantTasks, selectedDate),
    [relevantTasks, selectedDate]
  );

  const weekStripDays = useMemo<WeekStripDaySummary[]>(() => {
    return weekDates.map((date) => ({
      date,
      habitConsistency: calculateDailyHabitConsistency(habits, weekLogs, date),
      taskExecution: calculateDailyTaskExecution(relevantTasks, date),
    }));
  }, [weekDates, habits, weekLogs, relevantTasks]);

  const carryForwardCandidates = useMemo(() => {
    if (selectedDate !== today) return [];
    const dismissedSet = new Set(dismissedCarryIds);
    return getCarryForwardCandidates(relevantTasks, yesterday).filter(
      (task) => !dismissedSet.has(task.id)
    );
  }, [selectedDate, today, yesterday, relevantTasks, dismissedCarryIds]);

  const setHabitLogValue = useCallback(
    async (
      habitId: string,
      date: string,
      value: number,
      hapticEvent:
        | 'habitCheck'
        | 'uncheck'
        | 'stepUp'
        | 'stepDown'
        | 'quotaAdd'
        | 'none' = 'stepUp'
    ) => {
      const clamped = Math.max(0, Number.isFinite(value) ? value : 0);
      const logId = `${habitId}_${date}`;
      const existingNote = weekLogs.find((l) => l.id === logId)?.note;
      const nextLog: HabitLog = {
        id: logId,
        habitId,
        date,
        value: clamped,
        ...(existingNote ? { note: existingNote } : {}),
      };
      await db.habitLogs.put(nextLog);

      const simulatedLogs = [
        ...weekLogs.filter((l) => l.id !== logId),
        nextLog,
      ];
      const nextConsistency = calculateDailyHabitConsistency(
        habits,
        simulatedLogs,
        date
      );
      if (
        nextConsistency.hasScheduledHabits &&
        nextConsistency.percentage === 100 &&
        habitConsistency.percentage < 100
      ) {
        void HapticManager.complete100();
        return;
      }

      const targetHabit = habits.find((h) => h.id === habitId);
      if (targetHabit) {
        const prevQuota = calculateWeeklyQuotaProgress(
          targetHabit,
          weekLogs,
          date
        );
        const nextQuota = calculateWeeklyQuotaProgress(
          targetHabit,
          simulatedLogs,
          date
        );
        if (prevQuota && nextQuota && !prevQuota.isComplete && nextQuota.isComplete) {
          void HapticManager.complete100();
          return;
        }
      }

      if (hapticEvent !== 'none') {
        void HapticManager[hapticEvent]();
      }
    },
    [habits, weekLogs, habitConsistency.percentage]
  );

  const setHabitLogNote = useCallback(
    async (habitId: string, date: string, note: string) => {
      const logId = `${habitId}_${date}`;
      const trimmed = note.trim().slice(0, 80);
      const existing =
        weekLogs.find((l) => l.id === logId) ?? (await db.habitLogs.get(logId));

      await db.habitLogs.put({
        id: logId,
        habitId,
        date,
        value: existing?.value ?? 0,
        ...(trimmed ? { note: trimmed } : {}),
      });
      void HapticManager.navTick();
    },
    [weekLogs]
  );

  const toggleBinaryHabit = useCallback(
    async (habitId: string, date: string, currentValue: number) => {
      const nextValue = currentValue >= 1 ? 0 : 1;
      await setHabitLogValue(
        habitId,
        date,
        nextValue,
        nextValue >= 1 ? 'habitCheck' : 'uncheck'
      );
    },
    [setHabitLogValue]
  );

  const incrementHabitLog = useCallback(
    async (
      habitId: string,
      date: string,
      delta: number,
      currentValue: number
    ) => {
      const next = Math.max(0, Math.round((currentValue + delta) * 1000) / 1000);
      const targetHabit = habits.find((h) => h.id === habitId);
      const isQuota =
        targetHabit &&
        resolveScheduleForDate(targetHabit, date)?.type === 'weekly_quota';

      const hapticEvent =
        delta > 0
          ? isQuota
            ? 'quotaAdd'
            : 'stepUp'
          : 'stepDown';

      await setHabitLogValue(habitId, date, next, hapticEvent);
    },
    [habits, setHabitLogValue]
  );

  const createHabit = useCallback(
    async (input: HabitDraftInput, createdAt: string) => {
      const id = crypto.randomUUID();
      const newHabit: Habit = {
        id,
        title: input.title.trim(),
        schedules: [input.scheduleRule],
        createdAt,
        ...(input.target ? { target: input.target } : {}),
        ...(input.icon ? { icon: input.icon } : {}),
        ...(input.color ? { color: input.color } : {}),
      };
      await db.habits.put(newHabit);
      return newHabit;
    },
    []
  );

  const createHabitsBatch = useCallback(
    async (inputs: HabitDraftInput[], createdAt: string) => {
      const newHabits: Habit[] = inputs
        .map((input) => ({
          ...input,
          title: input.title.trim(),
        }))
        .filter((input) => input.title.length > 0)
        .map((input) => ({
          id: crypto.randomUUID(),
          title: input.title,
          schedules: [input.scheduleRule],
          createdAt,
          ...(input.target ? { target: input.target } : {}),
          ...(input.icon ? { icon: input.icon } : {}),
          ...(input.color ? { color: input.color } : {}),
        }));
      if (newHabits.length === 0) return [];
      await db.habits.bulkPut(newHabits);
      return newHabits;
    },
    []
  );

  const updateHabit = useCallback(
    async (
      existing: Habit,
      input: HabitDraftInput,
      scheduleChanged: boolean
    ) => {
      const nextSchedules = scheduleChanged
        ? upsertScheduleRule(existing.schedules, input.scheduleRule)
        : existing.schedules;

      const updated: Habit = {
        id: existing.id,
        title: input.title.trim(),
        schedules: nextSchedules,
        createdAt: existing.createdAt,
        ...(existing.archivedAt ? { archivedAt: existing.archivedAt } : {}),
        ...(input.target ? { target: input.target } : {}),
        ...(input.icon ? { icon: input.icon } : {}),
        ...(input.color ? { color: input.color } : {}),
      };
      await db.habits.put(updated);
      return updated;
    },
    []
  );

  const archiveHabit = useCallback(async (habitId: string, archiveDate: string) => {
    await db.habits.update(habitId, { archivedAt: archiveDate });
  }, []);

  const addTask = useCallback(
    async (title: string, date: string, target?: NumericalTarget) => {
      const trimmed = title.trim();
      if (!trimmed) return;
      const id = crypto.randomUUID();
      const task: DailyTask = {
        id,
        title: trimmed,
        date,
        status: 'pending',
        rootTaskId: id,
        createdAt: date,
        ...(target ? { target, currentValue: 0 } : {}),
      };
      await db.tasks.put(task);
    },
    []
  );

  const addTasksBatch = useCallback(
    async (titles: string[], date: string) => {
      const cleaned = titles.map((t) => t.trim()).filter((t) => t.length > 0);
      if (cleaned.length === 0) return;
      const batch: DailyTask[] = cleaned.map((title) => {
        const id = crypto.randomUUID();
        return {
          id,
          title,
          date,
          status: 'pending',
          rootTaskId: id,
          createdAt: date,
        };
      });
      await db.tasks.bulkPut(batch);
    },
    []
  );

  const toggleTask = useCallback(
    async (task: DailyTask) => {
      if (task.status === 'carried_over') return;

      let nextStatus: DailyTask['status'];
      let nextValue = task.currentValue;

      if (task.target) {
        const nextCompleted = task.status !== 'completed';
        nextStatus = nextCompleted ? 'completed' : 'pending';
        nextValue = nextCompleted ? task.target.targetValue : 0;
        await db.tasks.update(task.id, {
          status: nextStatus,
          currentValue: nextValue,
        });
      } else {
        nextStatus = task.status === 'completed' ? 'pending' : 'completed';
        await db.tasks.update(task.id, {
          status: nextStatus,
        });
      }

      const simulatedTasks = relevantTasks.map((t) =>
        t.id === task.id
          ? { ...t, status: nextStatus, currentValue: nextValue }
          : t
      );
      const nextExec = calculateDailyTaskExecution(simulatedTasks, task.date);
      if (
        nextExec.hasTasks &&
        nextExec.percentage === 100 &&
        taskExecution.percentage < 100
      ) {
        void HapticManager.complete100();
      } else if (nextStatus === 'completed') {
        void HapticManager.taskDone();
      } else {
        void HapticManager.uncheck();
      }
    },
    [relevantTasks, taskExecution.percentage]
  );

  const setTaskValue = useCallback(
    async (
      task: DailyTask,
      value: number,
      hapticEvent: 'stepUp' | 'stepDown' | 'none' = 'stepUp'
    ) => {
      if (task.status === 'carried_over' || !task.target) return;
      const clamped = Math.max(0, Number.isFinite(value) ? value : 0);
      const nextStatus: DailyTask['status'] =
        clamped >= task.target.targetValue ? 'completed' : 'pending';
      await db.tasks.update(task.id, {
        currentValue: clamped,
        status: nextStatus,
      });

      const simulatedTasks = relevantTasks.map((t) =>
        t.id === task.id
          ? { ...t, status: nextStatus, currentValue: clamped }
          : t
      );
      const nextExec = calculateDailyTaskExecution(simulatedTasks, task.date);
      if (
        nextExec.hasTasks &&
        nextExec.percentage === 100 &&
        taskExecution.percentage < 100
      ) {
        void HapticManager.complete100();
      } else if (hapticEvent !== 'none') {
        void HapticManager[hapticEvent]();
      }
    },
    [relevantTasks, taskExecution.percentage]
  );

  const incrementTaskValue = useCallback(
    async (task: DailyTask, delta: number) => {
      if (task.status === 'carried_over' || !task.target) return;
      const current = task.currentValue ?? 0;
      const next = Math.max(0, Math.round((current + delta) * 1000) / 1000);
      await setTaskValue(task, next, delta >= 0 ? 'stepUp' : 'stepDown');
    },
    [setTaskValue]
  );

  const deleteTask = useCallback(async (taskId: string) => {
    void HapticManager.reject();
    await db.tasks.delete(taskId);
  }, []);

  const restoreTask = useCallback(async (task: DailyTask) => {
    void HapticManager.taskDone();
    await db.tasks.put(task);
  }, []);

  const moveTaskToToday = useCallback(
    async (task: DailyTask) => {
      void HapticManager.confirmHeavy();
      const { updatedOriginal, newTask } = carryTaskForward(task, today);
      await db.transaction('rw', db.tasks, async () => {
        await db.tasks.put(updatedOriginal);
        await db.tasks.put(newTask);
      });
    },
    [today]
  );

  const moveTaskToTomorrow = useCallback(async (task: DailyTask) => {
    void HapticManager.navTick();
    const tomorrow = addDays(task.date, 1);
    const { updatedOriginal, newTask } = carryTaskForward(task, tomorrow);
    await db.transaction('rw', db.tasks, async () => {
      await db.tasks.put(updatedOriginal);
      await db.tasks.put(newTask);
    });
  }, []);

  const duplicateTask = useCallback(async (task: DailyTask) => {
    void HapticManager.stepUp();
    const id = crypto.randomUUID();
    const copy: DailyTask = {
      id,
      title: task.title,
      date: task.date,
      status: 'pending',
      rootTaskId: id,
      createdAt: task.date,
      ...(task.target ? { target: { ...task.target }, currentValue: 0 } : {}),
    };
    await db.tasks.put(copy);
  }, []);

  const dismissCarryForwardTask = useCallback((taskId: string) => {
    setDismissedCarryIds((prev) =>
      prev.includes(taskId) ? prev : [...prev, taskId]
    );
  }, []);

  return {
    dailyHabits,
    weeklyQuotaHabits,
    dayTasks,
    habitConsistency,
    taskExecution,
    weekStripDays,
    carryForwardCandidates,
    toggleBinaryHabit,
    setHabitLogValue,
    setHabitLogNote,
    incrementHabitLog,
    createHabit,
    createHabitsBatch,
    updateHabit,
    archiveHabit,
    addTask,
    addTasksBatch,
    toggleTask,
    setTaskValue,
    incrementTaskValue,
    deleteTask,
    restoreTask,
    moveTaskToToday,
    moveTaskToTomorrow,
    duplicateTask,
    dismissCarryForwardTask,
  };
}
