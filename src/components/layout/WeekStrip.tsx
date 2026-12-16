import { Plus } from 'lucide-react';
import { motion } from 'motion/react';
import { parseLocalDate } from '../../engine/dates';
import { useTimeOfDay } from '../../hooks/useTimeOfDay';
import type { WeekStripDaySummary } from '../../hooks/useTodayData';
import { HapticManager } from '../../services/haptics';
import { useSlateMotion } from '../../utils/motionPresets';

interface WeekStripProps {
  selectedDate: string;
  today: string;
  days: WeekStripDaySummary[];
  onSelectDate: (date: string) => void;
  onJumpToday: () => void;
  onOpenNewHabit: () => void;
  addButtonLabel?: string;
}

const WEEKDAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

function getHeaderLabels(dateStr: string, today: string, greeting: string) {
  const date = parseLocalDate(dateStr);

  if (dateStr === today) {
    const compactDate = new Intl.DateTimeFormat('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    }).format(date);

    return {
      title: 'Today',
      subtitle: `${greeting} · ${compactDate}`,
    };
  }

  const weekdayName = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
  }).format(date);

  const fullDate = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  }).format(date);

  return {
    title: weekdayName,
    subtitle: fullDate,
  };
}

export function WeekStrip({
  selectedDate,
  today,
  days,
  onSelectDate,
  onJumpToday,
  onOpenNewHabit,
  addButtonLabel = 'Add new habit',
}: WeekStripProps) {
  const { greeting } = useTimeOfDay();
  const { tapProps } = useSlateMotion();
  const isTodaySelected = selectedDate === today;
  const { title, subtitle } = getHeaderLabels(selectedDate, today, greeting);

  return (
    <header className="px-[clamp(12px,4vw,20px)] pt-2 pb-1">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[13px] font-medium text-[var(--text-secondary)]">
            {subtitle}
          </p>
          <h1 className="truncate text-[clamp(1.5rem,6.5vw,1.75rem)] font-semibold leading-tight tracking-[-0.025em] text-[var(--text-primary)]">
            {title}
          </h1>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {!isTodaySelected && (
            <motion.button
              type="button"
              whileTap={tapProps.whileTap}
              transition={tapProps.transition}
              onClick={() => {
                void HapticManager.navTick();
                onJumpToday();
              }}
              className="glass-lens min-h-[44px] min-w-[44px] cursor-pointer rounded-full px-3.5 text-[13px] font-medium text-[var(--accent-habit)]"
            >
              Today
            </motion.button>
          )}

          <motion.button
            type="button"
            whileTap={tapProps.whileTap}
            transition={tapProps.transition}
            onClick={() => {
              onOpenNewHabit();
            }}
            aria-label={addButtonLabel}
            className="glass-lens flex h-[44px] w-[44px] cursor-pointer items-center justify-center rounded-full text-[var(--text-primary)]"
          >
            <Plus className="h-5 w-5" strokeWidth={1.9} />
          </motion.button>
        </div>
      </div>

      <div
        className="glass-surface mt-3.5 rounded-[24px] p-1.5"
        role="tablist"
        aria-label="Week days"
      >
        <div className="grid grid-cols-7 gap-1">
          {days.map((day, idx) => {
            const isSelected = day.date === selectedDate;
            const isToday = day.date === today;
            const dayNum = Number(day.date.slice(8, 10));
            const habitPct = day.habitConsistency.hasScheduledHabits
              ? day.habitConsistency.percentage
              : 0;
            const hasScheduled = day.habitConsistency.hasScheduledHabits;

            return (
              <motion.button
                key={day.date}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-label={`${day.date}${isToday ? ' (Today)' : ''}`}
                whileTap={tapProps.whileTap}
                transition={tapProps.transition}
                onClick={() => {
                  if (day.date !== selectedDate) {
                    void HapticManager.navTick();
                  }
                  onSelectDate(day.date);
                }}
                className={`flex min-h-[52px] w-full min-w-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl px-0.5 py-1.5 transition-colors duration-150 ${
                  isSelected
                    ? 'glass-lens'
                    : 'hover:bg-[var(--glass-track)]/40'
                }`}
              >
                <span
                  className={`text-[10px] font-semibold uppercase tracking-[0.04em] ${
                    isSelected
                      ? 'text-[var(--text-primary)]'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  {WEEKDAY_LETTERS[idx]}
                </span>

                <span
                  className={`font-mono text-[clamp(0.75rem,3.4vw,0.875rem)] font-semibold leading-none tabular-nums ${
                    isSelected
                      ? 'text-[var(--text-primary)]'
                      : isToday
                        ? 'text-[var(--accent-habit)]'
                        : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {dayNum}
                </span>

                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full transition-colors"
                  style={{
                    backgroundColor:
                      hasScheduled && habitPct === 100
                        ? 'var(--accent-habit)'
                        : hasScheduled && habitPct > 0
                          ? 'var(--accent-sand)'
                          : isToday
                            ? 'var(--accent-task)'
                            : 'var(--glass-track)',
                    opacity: hasScheduled && habitPct === 0 && !isToday ? 0.55 : 1,
                  }}
                />
              </motion.button>
            );
          })}
        </div>
      </div>
    </header>
  );
}
