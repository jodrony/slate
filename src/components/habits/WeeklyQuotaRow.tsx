import { Minus, Plus, SlidersHorizontal } from 'lucide-react';
import { motion } from 'motion/react';
import type { WeeklyQuotaItem } from '../../hooks/useTodayData';
import type { Habit } from '../../types/models';
import { useSlateMotion } from '../../utils/motionPresets';

interface WeeklyQuotaRowProps {
  item: WeeklyQuotaItem;
  onIncrementToday: (habitId: string, delta: number, currentTodayValue: number) => void;
  onEdit: (habit: Habit) => void;
}

export function WeeklyQuotaRow({
  item,
  onIncrementToday,
  onEdit,
}: WeeklyQuotaRowProps) {
  const { tapProps } = useSlateMotion();
  const { habit, todayValue, progress } = item;
  const accentColor = habit.color ?? 'var(--accent-sand)';

  return (
    <div className="flex min-h-[66px] items-center justify-between gap-2 px-3.5 py-2.5">
      <motion.button
        type="button"
        whileTap={tapProps.whileTap}
        transition={tapProps.transition}
        onClick={() => onIncrementToday(habit.id, 1, todayValue)}
        className="min-h-[44px] min-w-0 flex-1 cursor-pointer rounded-2xl pr-1 text-left"
      >
        <div className="flex items-center gap-2">
          {habit.icon ? (
            <span className="shrink-0 text-sm leading-none" aria-hidden="true">
              {habit.icon}
            </span>
          ) : (
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: accentColor }}
            />
          )}
          <p className="truncate text-[15px] font-medium leading-[20px] tracking-[-0.01em] text-[var(--text-primary)]">
            {habit.title}
          </p>
        </div>

        <div className="mt-2 flex items-center gap-2.5">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--glass-track)]">
            <div
              className="h-full rounded-full transition-[width] duration-200"
              style={{
                width: `${progress.percentage}%`,
                backgroundColor: accentColor,
              }}
            />
          </div>
          <span className="shrink-0 font-mono text-[12px] font-medium text-[var(--text-secondary)] tabular-nums">
            {progress.totalLogged}/{progress.weeklyTarget} this wk
            {todayValue >= 2 ? ` · +${todayValue} today` : ''}
          </span>
        </div>
      </motion.button>

      <div className="flex shrink-0 items-center gap-1.5">
        {todayValue >= 1 && (
          <motion.button
            type="button"
            whileTap={tapProps.whileTap}
            transition={tapProps.transition}
            onClick={() => onIncrementToday(habit.id, -1, todayValue)}
            aria-label={`Remove 1 session today for ${habit.title}`}
            className="glass-pill flex h-[44px] w-[44px] cursor-pointer items-center justify-center rounded-full text-[var(--text-secondary)]"
          >
            <Minus className="h-4 w-4" strokeWidth={1.75} />
          </motion.button>
        )}

        <motion.button
          type="button"
          whileTap={tapProps.whileTap}
          transition={tapProps.transition}
          onClick={() => onIncrementToday(habit.id, 1, todayValue)}
          aria-label={`Log session today for ${habit.title}`}
          className="glass-pill flex h-[44px] w-[44px] cursor-pointer items-center justify-center rounded-full text-[var(--text-primary)]"
        >
          <Plus className="h-4 w-4" strokeWidth={1.9} />
        </motion.button>

        <motion.button
          type="button"
          whileTap={tapProps.whileTap}
          transition={tapProps.transition}
          onClick={() => onEdit(habit)}
          aria-label={`Edit ${habit.title}`}
          className="flex h-[44px] w-[44px] cursor-pointer items-center justify-center rounded-full text-[var(--text-muted)] transition-colors duration-100 hover:bg-[var(--glass-track)] hover:text-[var(--text-primary)]"
        >
          <SlidersHorizontal className="h-4 w-4" strokeWidth={1.75} />
        </motion.button>
      </div>
    </div>
  );
}
