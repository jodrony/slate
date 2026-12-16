import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { DailyProgressHeader } from '../components/charts/DailyProgressHeader';
import { AddHabitHubSheet } from '../components/habits/AddHabitHubSheet';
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
import { useSettingsContext } from '../context/settingsStore';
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

export interface TodaySegmentRequest {
  segment: TodaySegment;
  nonce: number;
  focusTaskInput?: boolean;
}

interface ToastState {
  id: number;
  text: string;
  undoTask?: DailyTask;
}

interface TodayPageProps {
  activationCount?: number;
  selectedDate: string;
  onSelectDate: (date: string) => void;
  onOpenWeek: (signal: 'habits' | 'tasks') => void;
  segmentRequest?: TodaySegmentRequest | null;
}

export function TodayPage({
  activationCount = 0,
  selectedDate,
  onSelectDate,
  onOpenWeek,
  segmentRequest,
}: TodayPageProps) {
  const { settings } = useSettingsContext();
  const autoSortCompleted = settings.autoSortCompleted ?? true;
  const {
    cardRevealTransition,
    listLayoutTransition,
    tapProps,
    isOff,
    isFluid,
  } = useSlateMotion();

  const today = getTodayDateString();
  const [activeSegment, setActiveSegment] = useState<TodaySegment>('habits');
  const [segmentSwitchCount, setSegmentSwitchCount] = useState(0);
  const [segmentAnimClass, setSegmentAnimClass] = useState('');
  const [dayAnimClass, setDayAnimClass] = useState('');
  const [hubSheet, setHubSheet] = useState<{ open: boolean; key: number }>({
    open: false,
    key: 0,
  });
  const [sheetState, setSheetState] = useState<HabitSheetState>({
    open: false,
    habit: null,
    formKey: 0,
  });
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const taskInputRef = useRef<HTMLTextAreaElement | null>(null);
  const lastHandledNonceRef = useRef<number>(0);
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
  } = useTodayData(selectedDate, today, autoSortCompleted);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!segmentRequest || segmentRequest.nonce === lastHandledNonceRef.current) {
      return;
    }
    lastHandledNonceRef.current = segmentRequest.nonce;

    const rafId = requestAnimationFrame(() => {
      setActiveSegment(segmentRequest.segment);
      setSegmentSwitchCount((c) => c + 1);
      if (segmentRequest.focusTaskInput) {
        requestAnimationFrame(() => {
          const el = taskInputRef.current;
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            el.focus({ preventScroll: true });
          }
        });
      }
    });
    return () => cancelAnimationFrame(rafId);
  }, [segmentRequest]);

  const showToast = (text: string, undoTask?: DailyTask, durationMs = 3000) => {
    setToast({ id: Date.now(), text, undoTask });
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, durationMs);
  };

  const openHabitSheet = (habit: Habit | null) => {
    void HapticManager.sheetOpen();
    setSheetState((prev) => ({
      open: true,
      habit,
      formKey: prev.formKey + 1,
    }));
  };

  const openAddHub = () => {
    void HapticManager.sheetOpen();
    setHubSheet((prev) => ({ open: true, key: prev.key + 1 }));
  };

  const handleSegmentChange = (nextSegment: TodaySegment) => {
    if (nextSegment === activeSegment) return;
    setSegmentAnimClass(
      nextSegment === 'todo' ? 'animate-slide-right' : 'animate-slide-left'
    );
    setSegmentSwitchCount((c) => c + 1);
    setActiveSegment(nextSegment);
  };

  const handleTopAddAction = () => {
    if (activeSegment === 'habits') {
      openAddHub();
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
    showToast('Task deleted', task, 4000);
  };

  const handleMoveToTomorrow = async (task: DailyTask) => {
    await moveTaskToTomorrow(task);
    showToast('Moved to tomorrow', undefined, 2600);
  };

  const handleDuplicateTask = async (task: DailyTask) => {
    await duplicateTask(task);
    showToast('Task duplicated', undefined, 2200);
  };

  const handleUndoDelete = async () => {
    if (!toast?.undoTask) return;
    const taskToRestore = toast.undoTask;
    setToast(null);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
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

  const reentryKey = `${activationCount}-${segmentSwitchCount}-${selectedDate}`;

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
            reentryKey={reentryKey}
            habitConsistency={habitConsistency}
            taskExecution={taskExecution}
            weekStripDays={weekStripDays}
            onOpenWeek={onOpenWeek}
          />

          <motion.div
            key={`list-${reentryKey}`}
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
          >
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
                        <motion.div
                          key={item.habit.id}
                          layout={autoSortCompleted && !isOff ? 'position' : false}
                          transition={listLayoutTransition}
                        >
                          <HabitRow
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
                            onSaveNote={(habitId, note) =>
                              void setHabitLogNote(habitId, selectedDate, note)
                            }
                            onEdit={(habit) => openHabitSheet(habit)}
                          />
                        </motion.div>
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
                          onSaveNote={(habitId, note) =>
                            void setHabitLogNote(habitId, selectedDate, note)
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
                    onAddTasksBatch={async (titles) => {
                      void HapticManager.taskDone();
                      await addTasksBatch(titles, selectedDate);
                      showToast(`Added ${titles.length} tasks`, undefined, 2200);
                    }}
                  />

                  {dayTasks.length > 0 ? (
                    <div className="glass-surface divide-y divide-[var(--glass-divider)] overflow-hidden rounded-[26px]">
                      {dayTasks.map((task) => (
                        <motion.div
                          key={task.id}
                          layout={autoSortCompleted && !isOff ? 'position' : false}
                          transition={listLayoutTransition}
                        >
                          <TaskRow
                            task={task}
                            onToggle={(t) => void toggleTask(t)}
                            onIncrement={(t, delta) =>
                              void incrementTaskValue(t, delta)
                            }
                            onSetValue={(t, val) => void setTaskValue(t, val)}
                            onMoveToTomorrow={(t) =>
                              void handleMoveToTomorrow(t)
                            }
                            onDuplicate={(t) => void handleDuplicateTask(t)}
                            onDelete={(t) => void handleDeleteTaskWithUndo(t)}
                          />
                        </motion.div>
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
          </motion.div>
        </div>
      </div>

      {/* Floating Frosted Toast above Bottom Dock */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {toast && (
              <motion.div
                key={`toast-${toast.id}`}
                role="status"
                aria-live="polite"
                initial={isOff ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={isOff ? { opacity: 0 } : { opacity: 0, y: 10 }}
                transition={cardRevealTransition}
                className="fixed inset-x-0 z-45 mx-auto flex w-[calc(100%-24px)] max-w-[398px] justify-center"
                style={{
                  bottom: 'calc(6rem + env(safe-area-inset-bottom))',
                }}
              >
                <div className="glass-lens flex w-full items-center justify-between gap-3 rounded-full px-4 py-2">
                  <span className="truncate text-[13px] font-medium text-[var(--text-primary)]">
                    {toast.text}
                  </span>
                  {toast.undoTask && (
                    <motion.button
                      type="button"
                      whileTap={tapProps.whileTap}
                      transition={tapProps.transition}
                      onClick={() => void handleUndoDelete()}
                      className="min-h-[36px] shrink-0 cursor-pointer rounded-full bg-[var(--accent-task-muted)] px-3.5 text-[13px] font-semibold text-[var(--accent-task)]"
                    >
                      Undo
                    </motion.button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

      <AddHabitHubSheet
        key={hubSheet.key}
        isOpen={hubSheet.open}
        today={today}
        selectedDate={selectedDate}
        onClose={() => setHubSheet((prev) => ({ ...prev, open: false }))}
        onOpenSingleHabit={() => {
          setHubSheet((prev) => ({ ...prev, open: false }));
          openHabitSheet(null);
        }}
        onCreateBatch={async (inputs) => {
          await createHabitsBatch(inputs, selectedDate);
          showToast(
            `Added ${inputs.length} habit${inputs.length === 1 ? '' : 's'}`,
            undefined,
            2400
          );
        }}
      />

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
