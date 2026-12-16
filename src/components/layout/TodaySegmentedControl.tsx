import { LayoutGroup, motion } from 'motion/react';
import type {
  DailyHabitConsistency,
  DailyTaskExecution,
} from '../../engine/analytics';
import { HapticManager } from '../../services/haptics';
import { useSlateMotion } from '../../utils/motionPresets';

export type TodaySegment = 'habits' | 'todo';

interface TodaySegmentedControlProps {
  activeSegment: TodaySegment;
  onChange: (segment: TodaySegment) => void;
  habitConsistency: DailyHabitConsistency;
  taskExecution: DailyTaskExecution;
  carryForwardCount: number;
}

export function TodaySegmentedControl({
  activeSegment,
  onChange,
  habitConsistency,
  taskExecution,
  carryForwardCount,
}: TodaySegmentedControlProps) {
  const { pillTransition, tapProps } = useSlateMotion();

  const habitSummary = habitConsistency.hasScheduledHabits
    ? `${habitConsistency.percentage}%`
    : '—';

  const taskSummary = taskExecution.hasTasks
    ? `${taskExecution.completedCount}/${taskExecution.totalCount}`
    : '0';

  return (
    <LayoutGroup id="today-segmented-control">
      <div
        role="tablist"
        aria-label="Today focus view"
        className="glass-surface relative grid grid-cols-2 rounded-full p-1"
      >
        <motion.button
          type="button"
          role="tab"
          aria-selected={activeSegment === 'habits'}
          whileTap={tapProps.whileTap}
          transition={tapProps.transition}
          onClick={() => {
            if (activeSegment !== 'habits') {
              void HapticManager.navTick();
            }
            onChange('habits');
          }}
          className={`relative flex min-h-[44px] min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-full px-2.5 text-[14px] font-semibold tracking-[-0.01em] transition-colors duration-150 ${
            activeSegment === 'habits'
              ? 'text-[var(--text-primary)]'
              : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
          }`}
        >
          {activeSegment === 'habits' && (
            <motion.div
              layoutId="today-segment-active-pill"
              transition={pillTransition}
              aria-hidden="true"
              className="glass-lens pointer-events-none absolute inset-0 rounded-full"
            />
          )}
          <span
            aria-hidden="true"
            className="relative z-10 h-2 w-2 shrink-0 rounded-full bg-[var(--accent-habit)]"
          />
          <span className="relative z-10">Habits</span>
          <span
            className={`relative z-10 rounded-full px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums ${
              activeSegment === 'habits'
                ? 'bg-[var(--accent-habit-muted)] text-[var(--accent-habit)]'
                : 'bg-[var(--glass-track)] text-[var(--text-secondary)]'
            }`}
          >
            {habitSummary}
          </span>
        </motion.button>

        <motion.button
          type="button"
          role="tab"
          aria-selected={activeSegment === 'todo'}
          whileTap={tapProps.whileTap}
          transition={tapProps.transition}
          onClick={() => {
            if (activeSegment !== 'todo') {
              void HapticManager.navTick();
            }
            onChange('todo');
          }}
          className={`relative flex min-h-[44px] min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-full px-2.5 text-[14px] font-semibold tracking-[-0.01em] transition-colors duration-150 ${
            activeSegment === 'todo'
              ? 'text-[var(--text-primary)]'
              : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
          }`}
        >
          {activeSegment === 'todo' && (
            <motion.div
              layoutId="today-segment-active-pill"
              transition={pillTransition}
              aria-hidden="true"
              className="glass-lens pointer-events-none absolute inset-0 rounded-full"
            />
          )}
          <span
            aria-hidden="true"
            className="relative z-10 h-2 w-2 shrink-0 rounded-full bg-[var(--accent-task)]"
          />
          <span className="relative z-10">To-Do</span>
          <span
            className={`relative z-10 inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums ${
              activeSegment === 'todo'
                ? 'bg-[var(--accent-task-muted)] text-[var(--accent-task)]'
                : 'bg-[var(--glass-track)] text-[var(--text-secondary)]'
            }`}
          >
            <span>{taskSummary}</span>
            {carryForwardCount > 0 && (
              <span
                aria-label={`${carryForwardCount} unfinished from yesterday`}
                className="h-1.5 w-1.5 rounded-full bg-[var(--accent-sand)]"
              />
            )}
          </span>
        </motion.button>
      </div>
    </LayoutGroup>
  );
}
