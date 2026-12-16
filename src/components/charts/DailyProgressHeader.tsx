import { useEffect, useRef, useState } from 'react';
import type {
  DailyHabitConsistency,
  DailyTaskExecution,
} from '../../engine/analytics';
import type { WeekStripDaySummary } from '../../hooks/useTodayData';
import type { TodaySegment } from '../layout/TodaySegmentedControl';
import { AnimatedNumber } from './AnimatedNumber';
import { ProgressRing } from './ProgressRing';

interface DailyProgressHeaderProps {
  mode: TodaySegment;
  selectedDate: string;
  habitConsistency: DailyHabitConsistency;
  taskExecution: DailyTaskExecution;
  weekStripDays: WeekStripDaySummary[];
  onOpenWeek: (signal: 'habits' | 'tasks') => void;
}

const WEEKDAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export function DailyProgressHeader({
  mode,
  selectedDate,
  habitConsistency,
  taskExecution,
  weekStripDays,
  onOpenWeek,
}: DailyProgressHeaderProps) {
  const isHabits = mode === 'habits';
  const hasData = isHabits
    ? habitConsistency.hasScheduledHabits
    : taskExecution.hasTasks;
  const activePct = isHabits
    ? habitConsistency.percentage
    : taskExecution.percentage;
  const completedCount = isHabits
    ? habitConsistency.completedCount
    : taskExecution.completedCount;
  const totalCount = isHabits
    ? habitConsistency.scheduledCount
    : taskExecution.totalCount;

  const accentColor = isHabits ? 'var(--accent-habit)' : 'var(--accent-task)';
  const label = isHabits ? 'Habits' : 'Tasks';

  const [sweepKey, setSweepKey] = useState(0);
  const [sweeping, setSweeping] = useState(false);
  const prevStateRef = useRef({
    contextKey: `${mode}:${selectedDate}`,
    pct: activePct,
  });

  useEffect(() => {
    const contextKey = `${mode}:${selectedDate}`;
    const prev = prevStateRef.current;
    prevStateRef.current = { contextKey, pct: activePct };

    if (
      prev.contextKey === contextKey &&
      prev.pct < 100 &&
      activePct === 100 &&
      hasData
    ) {
      let timerId = 0;
      const rafId = requestAnimationFrame(() => {
        setSweepKey((k) => k + 1);
        setSweeping(true);
        timerId = window.setTimeout(() => {
          setSweeping(false);
        }, 700);
      });
      return () => {
        cancelAnimationFrame(rafId);
        if (timerId) window.clearTimeout(timerId);
      };
    }
    return undefined;
  }, [mode, selectedDate, activePct, hasData]);

  return (
    <section
      aria-label={
        isHabits ? 'Habit consistency summary' : 'Task execution summary'
      }
    >
      <div className="glass-surface relative flex items-center justify-between gap-3 overflow-hidden rounded-[26px] p-4">
        {/* 100% Diagonal Specular Glass Sweep */}
        {sweeping && (
          <span
            key={sweepKey}
            aria-hidden="true"
            className="animate-sheen-sweep pointer-events-none absolute -inset-y-8 left-0 w-24"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.28) 50%, transparent 100%)',
            }}
          />
        )}

        <div className="flex min-w-0 items-center gap-3.5">
          <div className="relative shrink-0">
            {sweeping && (
              <span
                key={`halo-${sweepKey}`}
                aria-hidden="true"
                className="animate-halo-pulse pointer-events-none absolute inset-0 rounded-full"
                style={{
                  border: `2px solid ${accentColor}`,
                }}
              />
            )}
            <ProgressRing
              size={56}
              strokeWidth={5.5}
              percentage={activePct}
              strokeColor={accentColor}
              hasData={hasData}
            />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className="text-[12px] font-medium text-[var(--text-secondary)]">
                {label}
              </p>
              {hasData && activePct === 100 && (
                <span
                  className="glass-pill rounded-full px-2 py-0.5 text-[10px] font-semibold"
                  style={{ color: accentColor }}
                >
                  All done
                </span>
              )}
            </div>
            <div className="flex items-baseline gap-2">
              <p className="font-mono text-[26px] font-semibold leading-tight tracking-[-0.025em] text-[var(--text-primary)] tabular-nums">
                {hasData ? (
                  <AnimatedNumber value={activePct} suffix="%" />
                ) : (
                  '—'
                )}
              </p>
              <span
                className="truncate font-mono text-[12px] font-medium tabular-nums"
                style={{ color: accentColor }}
              >
                {hasData
                  ? `${completedCount}/${totalCount} done`
                  : isHabits
                    ? 'None due'
                    : 'No tasks'}
              </span>
            </div>
          </div>
        </div>

        {/* Live 7-Day Mini-Pulse -> Tap opens Week Screen */}
        <button
          type="button"
          onClick={() => onOpenWeek(isHabits ? 'habits' : 'tasks')}
          aria-label={`View weekly ${label.toLowerCase()} breakdown`}
          className="flex min-h-[54px] shrink-0 cursor-pointer items-end gap-1.5 rounded-[18px] px-2 py-1.5 transition-all duration-150 hover:bg-[var(--glass-track)]/40 active:scale-[0.96]"
        >
          {weekStripDays.map((day, idx) => {
            const stat = isHabits ? day.habitConsistency : day.taskExecution;
            const dayHasData = isHabits
              ? day.habitConsistency.hasScheduledHabits
              : day.taskExecution.hasTasks;
            const pct = stat.percentage;
            const isSelectedDay = day.date === selectedDate;

            return (
              <div
                key={day.date}
                className="flex flex-col items-center gap-1"
              >
                <div className="flex h-9 w-1.5 items-end overflow-hidden rounded-full bg-[var(--glass-track)]">
                  <div
                    className="w-full rounded-full transition-[height] duration-200 ease-out"
                    style={{
                      height:
                        dayHasData && pct > 0 ? `${Math.max(14, pct)}%` : '0%',
                      backgroundColor: accentColor,
                      opacity: isSelectedDay ? 1 : 0.68,
                    }}
                  />
                </div>
                <span
                  className="text-[9px] font-semibold leading-none"
                  style={{
                    color: isSelectedDay ? accentColor : 'var(--text-muted)',
                  }}
                >
                  {WEEKDAY_LETTERS[idx]}
                </span>
              </div>
            );
          })}
        </button>
      </div>
    </section>
  );
}
