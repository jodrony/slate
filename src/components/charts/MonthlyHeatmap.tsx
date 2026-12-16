import { X } from 'lucide-react';
import type {
  DailyHabitConsistency,
  DailyTaskExecution,
} from '../../engine/analytics';
import { HapticManager } from '../../services/haptics';
import type { Habit } from '../../types/models';

export interface FilteredHabitDayCell {
  percentage: number;
  hasScheduled: boolean;
}

interface MonthlyHeatmapProps {
  gridCells: (string | null)[];
  habitByDate: Map<string, DailyHabitConsistency>;
  taskByDate: Map<string, DailyTaskExecution>;
  filteredHabit: Habit | null;
  filteredHabitByDate?: Map<string, FilteredHabitDayCell>;
  onClearFilter: () => void;
  selectedDate: string;
  today: string;
  onSelectDate: (date: string) => void;
}

const WEEKDAY_HEADERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

function getSageHeatmapStyle(
  pct: number,
  hasScheduled: boolean,
  isFuture: boolean,
  isSelected: boolean
): { backgroundColor: string; color: string } {
  if (isFuture) {
    return {
      backgroundColor: 'var(--glass-track)',
      color: 'var(--text-muted)',
    };
  }
  if (!hasScheduled || pct <= 0) {
    return {
      backgroundColor: isSelected
        ? 'var(--accent-habit-muted)'
        : 'var(--glass-track)',
      color: isSelected ? 'var(--accent-habit)' : 'var(--text-secondary)',
    };
  }
  if (pct < 30) {
    return {
      backgroundColor: 'var(--heatmap-1)',
      color: 'var(--text-primary)',
    };
  }
  if (pct < 65) {
    return {
      backgroundColor: 'var(--heatmap-2)',
      color: 'var(--text-primary)',
    };
  }
  if (pct < 100) {
    return {
      backgroundColor: 'var(--heatmap-3)',
      color: 'var(--accent-habit-on)',
    };
  }
  return {
    backgroundColor: 'var(--accent-habit)',
    color: 'var(--accent-habit-on)',
  };
}

export function MonthlyHeatmap({
  gridCells,
  habitByDate,
  taskByDate,
  filteredHabit,
  filteredHabitByDate,
  onClearFilter,
  selectedDate,
  today,
  onSelectDate,
}: MonthlyHeatmapProps) {
  return (
    <section
      aria-label="Monthly consistency heatmap"
      className="glass-surface rounded-[26px] p-3.5 sm:p-4"
    >
      {filteredHabit && (
        <div className="mb-3 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              void HapticManager.navTick();
              onClearFilter();
            }}
            className="glass-pill inline-flex min-h-[36px] max-w-full cursor-pointer items-center gap-1.5 rounded-full px-3 text-[12px] font-medium text-[var(--accent-habit)] transition-transform duration-100 active:scale-[0.96]"
          >
            <span className="truncate">Showing: {filteredHabit.title}</span>
            <X className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
          </button>
        </div>
      )}

      <div className="grid grid-cols-7 gap-1 pb-2">
        {WEEKDAY_HEADERS.map((letter, idx) => (
          <div
            key={`${letter}-${idx}`}
            className="text-center text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--text-muted)]"
          >
            {letter}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {gridCells.map((dateStr, idx) => {
          if (!dateStr) {
            return <div key={`empty-${idx}`} className="min-h-[44px] w-full" />;
          }

          const dayNum = Number(dateStr.slice(8, 10));
          const overallStat = habitByDate.get(dateStr);
          const filteredStat = filteredHabitByDate?.get(dateStr);
          const taskStat = taskByDate.get(dateStr);
          const isFuture = dateStr > today;
          const isSelected = dateStr === selectedDate;
          const isToday = dateStr === today;

          const pct = filteredHabit
            ? filteredStat?.percentage ?? 0
            : overallStat?.percentage ?? 0;
          const hasScheduled = filteredHabit
            ? filteredStat?.hasScheduled ?? false
            : overallStat?.hasScheduledHabits ?? false;

          const cellStyle = getSageHeatmapStyle(
            pct,
            hasScheduled,
            isFuture,
            isSelected
          );

          const hasCompletedTasks =
            !filteredHabit && !isFuture && (taskStat?.completedCount ?? 0) > 0;

          return (
            <button
              key={dateStr}
              type="button"
              disabled={isFuture}
              onClick={() => {
                if (dateStr !== selectedDate) {
                  void HapticManager.navTick();
                }
                onSelectDate(dateStr);
              }}
              aria-pressed={isSelected}
              aria-label={`${dateStr}${hasScheduled ? `, ${pct}%` : ''}`}
              className={`relative flex min-h-[44px] w-full min-w-0 cursor-pointer flex-col items-center justify-center rounded-xl font-mono text-[12px] font-semibold tabular-nums transition-all duration-150 active:scale-[0.95] disabled:cursor-default disabled:opacity-40 ${
                isSelected
                  ? 'ring-2 ring-[var(--accent-habit)] ring-offset-1 ring-offset-transparent'
                  : isToday
                    ? 'ring-1 ring-[var(--accent-task)]'
                    : ''
              }`}
              style={cellStyle}
            >
              <span>{dayNum}</span>
              {hasCompletedTasks && (
                <span
                  aria-hidden="true"
                  className="mt-0.5 h-1.5 w-1.5 rounded-full bg-[var(--accent-task)]"
                />
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-[var(--glass-divider)] pt-2.5 text-[11px] text-[var(--text-muted)]">
        <div className="flex items-center gap-1.5">
          <span>Less</span>
          {[0, 20, 50, 80, 100].map((pct) => {
            const st = getSageHeatmapStyle(pct, pct > 0, false, false);
            return (
              <span
                key={pct}
                aria-hidden="true"
                className="h-3 w-3 rounded-[4px]"
                style={{ backgroundColor: st.backgroundColor }}
              />
            );
          })}
          <span>100%</span>
        </div>

        {!filteredHabit && (
          <div className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-[var(--accent-task)]"
            />
            <span>Tasks done</span>
          </div>
        )}
      </div>
    </section>
  );
}
