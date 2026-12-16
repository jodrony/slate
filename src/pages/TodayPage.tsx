import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { DailyProgressHeader } from '../components/charts/DailyProgressHeader';
import { HabitFormSheet } from '../components/habits/HabitFormSheet';
import { HabitRow } from '../components/habits/HabitRow';
import { WeeklyQuotaRow } from '../components/habits/WeeklyQuotaRow';
import {
  TodaySegmentedControl,
  type TodaySegment,
} from '../components/layout/TodaySegmentedControl';
import { WeekStrip } from '../components/layout/WeekStrip';
import { CarryForwardBanner } from '../components/tasks/CarryForwardBanner';
import { TaskComposer } from '../components/tasks/TaskComposer';
import { TaskRow } from '../components/tasks/TaskRow';
import { addDays, getTodayDateString } from '../engine/dates';
import { useTodayData } from '../hooks/useTodayData';
import { HapticManager } from '../services/haptics';
import type { DailyTask, Habit } from '../types/models';
import { useSlateMotion } from '../utils/motionPresets';

interface HabitSheetState {
  open: boolean;
  habit: Habit | null;
  formKey: number;
}

interface TodayPageProps {
  selectedDate: string;
  onSelectDate: (date: string) => void;
  onOpenWeek: (signal: 'habits' | 'tasks') => void;
}

export function TodayPage({
  selectedDate,
  onSelectDate,
  onOpenWeek,
}: TodayPageProps) {
  const { cardRevealTransition, tapProps, isOff } = useSlateMotion();
  const today = getTodayDateString();
  const [activeSegment, setActiveSegment] = useState<TodaySegment>('habits');
  const [segmentAnimClass, setSegmentAnimClass] = useState('');
  const [dayAnimClass, setDayAnimClass] = useState('');
  const [sheetState, setSheetState] = useState<HabitSheetState>({
    open: false,
    habit: null,
    formKey: 0,
  });
  const [deletedToastTask, setDeletedToastTask] = useState<DailyTask | null>(
    null
  );
  const undoTimerRef = useRef<number | null>(null);
  const taskInputRef = useRef<HTMLInputElement | null>(null);
  const swipeRef = useRef<{
    startX: number;
    startY: number;
    lockedVertical: boolean;
  } | null>(null);

  const {
    dailyHabits,
    weeklyQuotaHabits,
    dayTasks,
    habitConsistency,
    taskExecution,
    weekStripDays,
    carryForwardCandidates,
    toggleBinaryHabit,
    setHabitLogValue,
    incrementHabitLog,
    createHabit,
    updateHabit,
    archiveHabit,
    addTask,
    toggleTask,
    setTaskValue,
    incrementTaskValue,
    deleteTask,
    restoreTask,
    moveTaskToToday,
    dismissCarryForwardTask,
  } = useTodayData(selectedDate, today);

  useEffect(() => {
    return () => {
      if (undoTimerRef.current !== null) {
        window.clearTimeout(undoTimerRef.current);
      }
    };
  }, []);

  const openHabitSheet = (habit: Habit | null) => {
    void HapticManager.sheetOpen();
    setSheetState((prev) => ({
      open: true,
      habit,
      formKey: prev.formKey + 1,
    }));
  };

  const handleSegmentChange = (nextSegment: TodaySegment) => {
    if (nextSegment === activeSegment) return;
    setSegmentAnimClass(
      nextSegment === 'todo' ? 'animate-slide-right' : 'animate-slide-left'
    );
    setActiveSegment(nextSegment);
  };

  const handleTopAddAction = () => {
    if (activeSegment === 'habits') {
      openHabitSheet(null);
      return;
    }

    void HapticManager.navTick();
    const inputEl = taskInputRef.current;
    if (inputEl) {
      inputEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      inputEl.focus({ preventScroll: true });
    }
  };

  const handleDeleteTaskWithUndo = async (task: DailyTask) => {
    await deleteTask(task.id);
    setDeletedToastTask(task);
    if (undoTimerRef.current !== null) {
      window.clearTimeout(undoTimerRef.current);
    }
    undoTimerRef.current = window.setTimeout(() => {
      setDeletedToastTask(null);
      undoTimerRef.current = null;
    }, 4000);
  };

  const handleUndoDelete = async () => {
    if (!deletedToastTask) return;
    const taskToRestore = deletedToastTask;
    setDeletedToastTask(null);
    if (undoTimerRef.current !== null) {
      window.clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
    await restoreTask(taskToRestore);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('input, textarea, select')) return;

    const touch = e.touches[0];
    swipeRef.current = {
      startX: touch.clientX,
      startY: touch.clientY,
      lockedVertical: false,
    };
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const state = swipeRef.current;
    if (!state || state.lockedVertical || e.touches.length !== 1) return;
    const touch = e.touches[0];
    const dx = Math.abs(touch.clientX - state.startX);
    const dy = Math.abs(touch.clientY - state.startY);
    if (dy > 18 && dy > dx) {
      state.lockedVertical = true;
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const state = swipeRef.current;
    swipeRef.current = null;
    if (!state || state.lockedVertical || e.changedTouches.length !== 1) return;

    const touch = e.changedTouches[0];
    const dx = touch.clientX - state.startX;
    const dy = touch.clientY - state.startY;

    if (Math.abs(dx) >= 56 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      void HapticManager.navTick();
      if (dx < 0) {
        setDayAnimClass('animate-slide-right');
        onSelectDate(addDays(selectedDate, 1));
      } else {
        setDayAnimClass('animate-slide-left');
        onSelectDate(addDays(selectedDate, -1));
      }
    }
  };

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <WeekStrip
        selectedDate={selectedDate}
        today={today}
        days={weekStripDays}
        onSelectDate={(nextDate) => {
          setDayAnimClass(
            nextDate > selectedDate
              ? 'animate-slide-right'
              : nextDate < selectedDate
                ? 'animate-slide-left'
                : ''
          );
          onSelectDate(nextDate);
        }}
        onJumpToday={() => {
          setDayAnimClass(
            today > selectedDate
              ? 'animate-slide-right'
              : today < selectedDate
                ? 'animate-slide-left'
                : ''
          );
          onSelectDate(today);
        }}
        onOpenNewHabit={handleTopAddAction}
        addButtonLabel={
          activeSegment === 'habits' ? 'Add new habit' : 'Focus new task input'
        }
      />

      <div className="space-y-4 px-[clamp(12px,4vw,20px)] pt-3">
        <TodaySegmentedControl
          activeSegment={activeSegment}
          onChange={handleSegmentChange}
          habitConsistency={habitConsistency}
          taskExecution={taskExecution}
          carryForwardCount={carryForwardCandidates.length}
        />

        <div
          key={`${activeSegment}-${selectedDate}`}
          className={`space-y-4 ${segmentAnimClass || dayAnimClass}`}
        >
          <DailyProgressHeader
            mode={activeSegment}
            selectedDate={selectedDate}
            habitConsistency={habitConsistency}
            taskExecution={taskExecution}
            weekStripDays={weekStripDays}
            onOpenWeek={onOpenWeek}
          />

          {activeSegment === 'habits' ? (
            <div className="space-y-6 pt-1">
              {/* Daily Fixed-Day Habits */}
              <section aria-label="Daily habits" className="space-y-2.5">
                <div className="flex items-center gap-2 px-1">
                  <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
                    Daily Habits
                  </h2>
                  {habitConsistency.hasScheduledHabits && (
                    <span className="glass-pill rounded-full px-2.5 py-0.5 font-mono text-[11px] font-medium text-[var(--accent-habit)] tabular-nums">
                      {habitConsistency.completedCount}/
                      {habitConsistency.scheduledCount}
                    </span>
                  )}
                </div>

                {dailyHabits.length > 0 ? (
                  <div className="glass-surface divide-y divide-[var(--glass-divider)] overflow-hidden rounded-[26px]">
                    {dailyHabits.map((item) => (
                      <HabitRow
                        key={item.habit.id}
                        item={item}
                        onToggleBinary={(habitId, currentValue) =>
                          void toggleBinaryHabit(
                            habitId,
                            selectedDate,
                            currentValue
                          )
                        }
                        onIncrement={(habitId, delta, currentValue) =>
                          void incrementHabitLog(
                            habitId,
                            selectedDate,
                            delta,
                            currentValue
                          )
                        }
                        onSetValue={(habitId, val) =>
                          void setHabitLogValue(habitId, selectedDate, val)
                        }
                        onEdit={(habit) => openHabitSheet(habit)}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="glass-surface rounded-[26px] px-4 py-5 text-[13px] text-[var(--text-muted)]">
                    No fixed-day habits scheduled for this day.
                  </div>
                )}
              </section>

              {/* Weekly Rhythm (Weekly Quota Habits) */}
              {weeklyQuotaHabits.length > 0 && (
                <section aria-label="Weekly rhythm" className="space-y-2.5">
                  <div className="flex items-center gap-2 px-1">
                    <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
                      Weekly Rhythm
                    </h2>
                    <span className="glass-pill rounded-full px-2.5 py-0.5 font-mono text-[11px] font-medium text-[var(--accent-sand)] tabular-nums">
                      {weeklyQuotaHabits.length}
                    </span>
                  </div>

                  <div className="glass-surface divide-y divide-[var(--glass-divider)] overflow-hidden rounded-[26px]">
                    {weeklyQuotaHabits.map((item) => (
                      <WeeklyQuotaRow
                        key={item.habit.id}
                        item={item}
                        onIncrementToday={(habitId, delta, currentTodayValue) =>
                          void incrementHabitLog(
                            habitId,
                            selectedDate,
                            delta,
                            currentTodayValue
                          )
                        }
                        onEdit={(habit) => openHabitSheet(habit)}
                      />
                    ))}
                  </div>
                </section>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <CarryForwardBanner
                candidates={carryForwardCandidates}
                onMoveToToday={moveTaskToToday}
                onDrop={dismissCarryForwardTask}
              />

              <section aria-label="Daily tasks" className="space-y-3">
                <div className="flex items-center gap-2 px-1">
                  <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
                    {selectedDate === today ? "Today's Tasks" : 'Tasks'}
                  </h2>
                  {taskExecution.hasTasks && (
                    <span className="glass-pill rounded-full px-2.5 py-0.5 font-mono text-[11px] font-medium text-[var(--accent-task)] tabular-nums">
                      {taskExecution.completedCount}/{taskExecution.totalCount}
                    </span>
                  )}
                </div>

                <TaskComposer
                  inputRef={taskInputRef}
                  onAddTask={async (title, target) => {
                    void HapticManager.stepUp();
                    await addTask(title, selectedDate, target);
                  }}
                />

                {dayTasks.length > 0 ? (
                  <div className="glass-surface divide-y divide-[var(--glass-divider)] overflow-hidden rounded-[26px]">
                    {dayTasks.map((task) => (
                      <TaskRow
                        key={task.id}
                        task={task}
                        onToggle={(t) => void toggleTask(t)}
                        onIncrement={(t, delta) =>
                          void incrementTaskValue(t, delta)
                        }
                        onSetValue={(t, val) => void setTaskValue(t, val)}
                        onDelete={(t) => void handleDeleteTaskWithUndo(t)}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="glass-surface rounded-[26px] px-4 py-5 text-[13px] text-[var(--text-muted)]">
                    No tasks added for this day yet.
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      </div>

      {/* Floating Frosted Undo Toast above Bottom Dock (portaled so parent tab transform never shifts fixed position) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {deletedToastTask && (
              <motion.div
                key="undo-toast"
                role="status"
                aria-live="polite"
                initial={isOff ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={isOff ? { opacity: 0 } : { opacity: 0, y: 10 }}
                transition={cardRevealTransition}
                className="fixed inset-x-0 z-45 mx-auto flex w-[calc(100%-24px)] max-w-[398px] justify-center"
                style={{
                  bottom: 'calc(6rem + env(safe-area-inset-bottom))',
                  transform: 'translate3d(0, 0, 0)',
                }}
              >
                <div className="glass-lens flex w-full items-center justify-between gap-3 rounded-full px-4 py-2">
                  <span className="truncate text-[13px] font-medium text-[var(--text-primary)]">
                    Task deleted
                  </span>
                  <motion.button
                    type="button"
                    whileTap={tapProps.whileTap}
                    transition={tapProps.transition}
                    onClick={() => void handleUndoDelete()}
                    className="min-h-[36px] shrink-0 cursor-pointer rounded-full bg-[var(--accent-task-muted)] px-3.5 text-[13px] font-semibold text-[var(--accent-task)]"
                  >
                    Undo
                  </motion.button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

      <HabitFormSheet
        key={sheetState.formKey}
        isOpen={sheetState.open}
        habit={sheetState.habit}
        today={today}
        selectedDate={selectedDate}
        onClose={() =>
          setSheetState((prev) => ({
            ...prev,
            open: false,
          }))
        }
        onSave={async (input, scheduleChanged) => {
          if (sheetState.habit) {
            await updateHabit(sheetState.habit, input, scheduleChanged);
          } else {
            await createHabit(input, selectedDate);
          }
        }}
        onArchive={async (habitId) => {
          await archiveHabit(habitId, today);
        }}
      />
    </div>
  );
}
