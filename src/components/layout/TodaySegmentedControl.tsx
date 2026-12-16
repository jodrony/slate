import type {
  DailyHabitConsistency,
  DailyTaskExecution,
} from '../../engine/analytics';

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
  const habitSummary = habitConsistency.hasScheduledHabits
    ? `${habitConsistency.percentage}%`
    : '—';

  const taskSummary = taskExecution.hasTasks
    ? `${taskExecution.completedCount}/${taskExecution.totalCount}`
    : '0';

  return (
    <div
      role="tablist"
      aria-label="Today focus view"
      className="glass-surface relative grid grid-cols-2 rounded-full p-1"
    >
      {/* Gliding Frosted Inner Pill */}
      <span
        aria-hidden="true"
        className={`glass-lens pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-full transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          activeSegment === 'todo' ? 'translate-x-full' : 'translate-x-0'
        }`}
      />

      <button
        type="button"
        role="tab"
        aria-selected={activeSegment === 'habits'}
        onClick={() => onChange('habits')}
        className={`relative z-10 flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-full px-3 text-[14px] font-semibold tracking-[-0.01em] transition-colors duration-150 active:scale-[0.98] ${
          activeSegment === 'habits'
            ? 'text-[var(--text-primary)]'
            : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
        }`}
      >
        <span
          aria-hidden="true"
          className="h-2 w-2 shrink-0 rounded-full bg-[var(--accent-habit)]"
        />
        <span>Habits</span>
        <span
          className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums ${
            activeSegment === 'habits'
              ? 'bg-[var(--accent-habit-muted)] text-[var(--accent-habit)]'
              : 'bg-[var(--glass-track)] text-[var(--text-secondary)]'
          }`}
        >
          {habitSummary}
        </span>
      </button>

      <button
        type="button"
        role="tab"
        aria-selected={activeSegment === 'todo'}
        onClick={() => onChange('todo')}
        className={`relative z-10 flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-full px-3 text-[14px] font-semibold tracking-[-0.01em] transition-colors duration-150 active:scale-[0.98] ${
          activeSegment === 'todo'
            ? 'text-[var(--text-primary)]'
            : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
        }`}
      >
        <span
          aria-hidden="true"
          className="h-2 w-2 shrink-0 rounded-full bg-[var(--accent-task)]"
        />
        <span>To-Do</span>
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums ${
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
      </button>
    </div>
  );
}
