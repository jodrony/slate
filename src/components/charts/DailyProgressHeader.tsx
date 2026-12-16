import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { motion } from 'motion/react';
import type {
  DailyHabitConsistency,
  DailyTaskExecution,
} from '../../engine/analytics';
import type { WeekStripDaySummary } from '../../hooks/useTodayData';
import { HapticManager } from '../../services/haptics';
import { useSlateMotion } from '../../utils/motionPresets';
import type { TodaySegment } from '../layout/TodaySegmentedControl';
import { AnimatedNumber } from './AnimatedNumber';
import { ProgressRing } from './ProgressRing';

interface DailyProgressHeaderProps {
  mode: TodaySegment;
  selectedDate: string;
  reentryKey?: string | number;
  habitConsistency: DailyHabitConsistency;
  taskExecution: DailyTaskExecution;
  weekStripDays: WeekStripDaySummary[];
  onOpenWeek: (signal: 'habits' | 'tasks') => void;
}

const WEEKDAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

const SPARKLE_MOTES = [
  { left: '16%', top: '30%', dx: '-10px', delay: '0ms', size: 4 },
  { left: '34%', top: '12%', dx: '-4px', delay: '60ms', size: 3.5 },
  { left: '54%', top: '8%', dx: '3px', delay: '30ms', size: 4.5 },
  { left: '78%', top: '18%', dx: '11px', delay: '90ms', size: 3.5 },
  { left: '88%', top: '42%', dx: '13px', delay: '45ms', size: 4 },
  { left: '24%', top: '66%', dx: '-12px', delay: '75ms', size: 3.5 },
  { left: '68%', top: '72%', dx: '9px', delay: '110ms', size: 3.5 },
];

export function DailyProgressHeader({
  mode,
  selectedDate,
  reentryKey,
  habitConsistency,
  taskExecution,
  weekStripDays,
  onOpenWeek,
}: DailyProgressHeaderProps) {
  const { isOff, isFluid, tapProps } = useSlateMotion();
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
      <div className="glass-surface relative flex items-center justify-between gap-2.5 overflow-hidden rounded-[26px] p-3.5 sm:p-4">
        {/* 100% Diagonal Pearlescent Liquid Glass Shimmer */}
        {sweeping && (
          <span
            key={sweepKey}
            aria-hidden="true"
            className="animate-sheen-sweep pointer-events-none absolute -inset-y-8 left-0 w-24"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.34) 50%, transparent 100%)',
            }}
          />
        )}

        <div className="flex min-w-0 items-center gap-3">
          <div className="relative shrink-0">
            {sweeping && (
              <>
                <span
                  key={`halo-${sweepKey}`}
                  aria-hidden="true"
                  className="animate-halo-pulse pointer-events-none absolute inset-0 rounded-full"
                  style={{
                    border: `2px solid ${accentColor}`,
                  }}
                />
                {SPARKLE_MOTES.map((mote, i) => (
                  <span
                    key={`mote-${sweepKey}-${i}`}
                    aria-hidden="true"
                    className="animate-sparkle-float pointer-events-none absolute rounded-full"
                    style={
                      {
                        left: mote.left,
                        top: mote.top,
                        width: `${mote.size}px`,
                        height: `${mote.size}px`,
                        backgroundColor:
                          i % 2 === 0 ? accentColor : 'var(--accent-sand)',
                        animationDelay: mote.delay,
                        '--sparkle-x': mote.dx,
                      } as CSSProperties
                    }
                  />
                ))}
              </>
            )}
            <ProgressRing
              size={54}
              strokeWidth={5.5}
              percentage={activePct}
              strokeColor={accentColor}
              hasData={hasData}
              resetTrigger={reentryKey}
            />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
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
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <p className="font-mono text-[clamp(1.25rem,5.5vw,1.625rem)] font-semibold leading-tight tracking-[-0.025em] text-[var(--text-primary)] tabular-nums">
                {hasData ? (
                  <AnimatedNumber
                    value={activePct}
                    suffix="%"
                    durationMs={260}
                    resetTrigger={reentryKey}
                  />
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
        <motion.button
          type="button"
          whileTap={tapProps.whileTap}
          transition={tapProps.transition}
          onClick={() => {
            void HapticManager.navTick();
            onOpenWeek(isHabits ? 'habits' : 'tasks');
          }}
          aria-label={`View weekly ${label.toLowerCase()} breakdown`}
          className="flex min-h-[54px] shrink-0 cursor-pointer items-end gap-1 rounded-[18px] px-1.5 py-1.5 transition-colors duration-150 hover:bg-[var(--glass-track)]/40 sm:gap-1.5 sm:px-2"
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
                  <motion.div
                    key={reentryKey ?? 'pulse'}
                    initial={isOff ? false : { scaleY: 0 }}
                    animate={{ scaleY: 1 }}
                    transition={
                      isOff
                        ? { duration: 0 }
                        : {
                            duration: 0.24,
                            delay: isFluid ? idx * 0.025 : 0,
                            ease: [0.22, 1, 0.36, 1],
                          }
                    }
                    className="w-full rounded-full transition-[height] duration-200 ease-out"
                    style={{
                      transformOrigin: 'bottom',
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
        </motion.button>
      </div>
    </section>
  );
}
