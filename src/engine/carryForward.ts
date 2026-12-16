import type { DailyTask } from '../types/models';

export interface CarryForwardResult {
  updatedOriginal: DailyTask;
  newTask: DailyTask;
}

/**
 * Returns yesterday's unfinished (`pending`) tasks eligible for the morning Carry-Forward banner.
 */
export function getCarryForwardCandidates(
  tasks: DailyTask[],
  yesterdayDate: string
): DailyTask[] {
  return tasks.filter(
    (task) => task.date === yesterdayDate && task.status === 'pending'
  );
}

/**
 * Clones a pending task onto `targetDate` while preserving `rootTaskId`
 * and marking the original task as `carried_over` (preserving yesterday's denominator).
 */
export function carryTaskForward(
  task: DailyTask,
  targetDate: string,
  newId: string = crypto.randomUUID()
): CarryForwardResult {
  const updatedOriginal: DailyTask = {
    ...task,
    status: 'carried_over',
  };

  const newTask: DailyTask = {
    id: newId,
    title: task.title,
    date: targetDate,
    status: 'pending',
    rootTaskId: task.rootTaskId || task.id,
    createdAt: targetDate,
    ...(task.target
      ? {
          target: { ...task.target },
          currentValue: 0,
        }
      : {}),
  };

  return { updatedOriginal, newTask };
}
