import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { LayoutGroup, motion } from 'motion/react';
import type {
  DailyHabitConsistency,
  DailyTaskExecution,
} from '../../engine/analytics';
import { parseLocalDate } from '../../engine/dates';
import { HapticManager } from '../../services/haptics';
import { useSlateMotion } from '../../utils/motionPresets';

interface WeeklyBarChartProps {
  weekDates: string[];
  dailyHabits: DailyHabitConsistency[];
  dailyTasks: DailyTaskExecution[];
  today: string;
  reentryKey?: string | number;
  signal: 'habits' | 'tasks';
  onSignalChange: (signal: 'habits' | 'tasks') => void;
  onOpenDate: (date: string) => void;
}

const WEEKDAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

function formatTightDay(dateStr: string): string {
  const date = parseLocalDate(dateStr);
  const weekday = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
  }).format(date);
  return `${weekday} ${date.getDate()}`;
}

export function WeeklyBarChart({
  weekDates,
  dailyHabits,
  dailyTasks,
  today,
  reentryKey,
  signal,
  onSignalChange,
  onOpenDate,
}: WeeklyBarChartProps) {
  const { isOff, isFluid, pillTransition, tapProps } = useSlateMotion();
  const defaultSelected = weekDates.includes(today) ? today : weekDates[0];
  const [selectedDay, setSelectedDay] = useState<string>(defaultSelected);

  const activeDay = weekDates.includes(selectedDay)
    ? selectedDay
    : defaultSelected;
  const activeIdx = Math.max(0, weekDates.indexOf(activeDay));

  const activeHabitDay = dailyHabits[activeIdx];
  const activeTaskDay = dailyTasks[activeIdx];

  const isHabits = signal === 'habits';
  const fillColor = isHabits ? 'var(--accent-habit)' : 'var(--accent-task)';

  const selectedLabel = (() => {
    const dayLabel = formatTightDay(activeDay);
    if (isHabits) {
      if (!activeHabitDay?.hasScheduledHabits) {
        return `${dayLabel} · —`;
      }
      return `${dayLabel} · ${activeHabitDay.percentage}% · ${activeHabitDay.completedCount}/${activeHabitDay.scheduledCount}`;
    }
    if (!activeTaskDay?.hasTasks) {
      return `${dayLabel} · —`;
    }
    return `${dayLabel} · ${activeTaskDay.percentage}% · ${activeTaskDay.completedCount}/${activeTaskDay.totalCount}`;
  })();

  return (
    <section
      aria-label="Daily rhythm chart"
      className="glass-surface rounded-[26px] p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
          Daily Rhythm
        </h2>

        <LayoutGroup id="week-signal-toggle">
          <div
            role="tablist"
            aria-label="Chart signal"
            className="glass-surface relative grid grid-cols-2 rounded-full p-0.5"
          >
            <motion.button
              type="button"
              role="tab"
              aria-selected={signal === 'habits'}
              whileTap={tapProps.whileTap}
              transition={tapProps.transition}
              onClick={() => {
                if (signal !== 'habits') void HapticManager.navTick();
                onSignalChange('habits');
              }}
              className={`relative min-h-[36px] cursor-pointer rounded-full px-3 text-[12px] font-medium transition-colors ${
                signal === 'habits'
                  ? 'text-[var(--accent-habit)]'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              {signal === 'habits' && (
                <motion.div
                  layoutId="week-signal-active-pill"
                  transition={pillTransition}
                  aria-hidden="true"
                  className="glass-pill pointer-events-none absolute inset-0 rounded-full"
                />
              )}
              <span className="relative z-10">Habits</span>
            </motion.button>
            <motion.button
              type="button"
              role="tab"
              aria-selected={signal === 'tasks'}
              whileTap={tapProps.whileTap}
              transition={tapProps.transition}
              onClick={() => {
                if (signal !== 'tasks') void HapticManager.navTick();
                onSignalChange('tasks');
              }}
              className={`relative min-h-[36px] cursor-pointer rounded-full px-3 text-[12px] font-medium transition-colors ${
                signal === 'tasks'
                  ? 'text-[var(--accent-task)]'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              {signal === 'tasks' && (
                <motion.div
                  layoutId="week-signal-active-pill"
                  transition={pillTransition}
                  aria-hidden="true"
                  className="glass-pill pointer-events-none absolute inset-0 rounded-full"
                />
              )}
              <span className="relative z-10">Tasks</span>
            </motion.button>
          </div>
        </LayoutGroup>
      </div>

      <div className="mt-4 grid grid-cols-7 gap-1">
        {weekDates.map((date, idx) => {
          const habitDay = dailyHabits[idx];
          const taskDay = dailyTasks[idx];
          const hasData = isHabits
            ? habitDay.hasScheduledHabits
            : taskDay.hasTasks;
          const pct = isHabits ? habitDay.percentage : taskDay.percentage;
          const isSelected = date === activeDay;
          const isToday = date === today;

          return (
            <motion.button
              key={date}
              type="button"
              whileTap={tapProps.whileTap}
              transition={tapProps.transition}
              onClick={() => {
                if (date !== activeDay) void HapticManager.navTick();
                setSelectedDay(date);
              }}
              aria-pressed={isSelected}
              aria-label={`${formatTightDay(date)} ${hasData ? `${pct}%` : 'no data'}`}
              className={`flex min-h-[144px] w-full min-w-0 cursor-pointer flex-col items-center justify-between rounded-2xl px-0.5 py-2 transition-colors duration-150 ${
                isSelected ? 'glass-pill' : 'hover:bg-[var(--glass-track)]/40'
              }`}
            >
              <span className="font-mono text-[10px] font-medium text-[var(--text-secondary)] tabular-nums">
                {hasData ? `${pct}%` : '—'}
              </span>

              <div className="flex h-24 w-3.5 items-end overflow-hidden rounded-full bg-[var(--glass-track)] p-0.5">
                <motion.div
                  key={reentryKey ?? 'week-bar'}
                  initial={isOff ? false : { scaleY: 0 }}
                  animate={{ scaleY: 1 }}
                  transition={
                    isOff
                      ? { duration: 0 }
                      : {
                          duration: 0.25,
                          delay: isFluid ? idx * 0.025 : 0,
                          ease: [0.22, 1, 0.36, 1],
                        }
                  }
                  className="w-full rounded-full transition-[height] duration-200 ease-out"
                  style={{
                    transformOrigin: 'bottom',
                    height: hasData && pct > 0 ? `${Math.max(10, pct)}%` : '0%',
                    backgroundColor: fillColor,
                  }}
                />
              </div>

              <span
                className={`text-[11px] font-semibold ${
                  isSelected
                    ? 'text-[var(--text-primary)]'
                    : isToday
                      ? 'text-[var(--accent-habit)]'
                      : 'text-[var(--text-muted)]'
                }`}
              >
                {WEEKDAY_LETTERS[idx]}
              </span>
            </motion.button>
          );
        })}
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--glass-divider)] pt-2.5">
        <p className="font-mono text-[12px] text-[var(--text-secondary)] tabular-nums">
          {selectedLabel}
        </p>

        <motion.button
          type="button"
          whileTap={tapProps.whileTap}
          transition={tapProps.transition}
          onClick={() => {
            void HapticManager.navTick();
            onOpenDate(activeDay);
          }}
          className="glass-pill inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-full px-3 text-[11px] font-semibold text-[var(--text-primary)]"
        >
          <span>Open</span>
          <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} />
        </motion.button>
      </div>
    </section>
  );
}
