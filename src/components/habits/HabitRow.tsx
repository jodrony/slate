import { useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { motion } from 'motion/react';
import type { DailyHabitItem } from '../../hooks/useTodayData';
import type { Habit } from '../../types/models';
import { useSlateMotion } from '../../utils/motionPresets';

interface HabitRowProps {
  item: DailyHabitItem;
  onToggleBinary: (habitId: string, currentValue: number) => void;
  onIncrement: (habitId: string, delta: number, currentValue: number) => void;
  onSetValue: (habitId: string, value: number) => void;
  onEdit: (habit: Habit) => void;
}

function AnimatedCheckSvg() {
  return (
    <svg
      viewBox="0 0 16 16"
      className="h-3.5 w-3.5"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M3.2 8.4L6.4 11.4L12.8 4.8"
        stroke="currentColor"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="animate-check-draw"
      />
    </svg>
  );
}

export function HabitRow({
  item,
  onToggleBinary,
  onIncrement,
  onSetValue,
  onEdit,
}: HabitRowProps) {
  const { tapProps } = useSlateMotion();
  const { habit, value, percentage, isComplete } = item;
  const [editingValue, setEditingValue] = useState(false);
  const [draftValue, setDraftValue] = useState('');
  const [rippleKey, setRippleKey] = useState(0);

  const accentColor = habit.color ?? 'var(--accent-habit)';
  const checkIconColor = habit.color ? '#0f1418' : 'var(--accent-habit-on)';
  const target = habit.target;

  const startInlineEdit = () => {
    setDraftValue(String(value));
    setEditingValue(true);
  };

  const commitInlineEdit = () => {
    setEditingValue(false);
    const parsed = Number(draftValue);
    if (Number.isFinite(parsed) && parsed >= 0) {
      onSetValue(habit.id, parsed);
    }
  };

  if (!target) {
    return (
      <div className="flex min-h-[60px] items-center justify-between gap-2 px-3.5 py-2">
        <motion.button
          type="button"
          whileTap={tapProps.whileTap}
          transition={tapProps.transition}
          onClick={() => {
            if (!isComplete) {
              setRippleKey((k) => k + 1);
            }
            onToggleBinary(habit.id, value);
          }}
          aria-pressed={isComplete}
          className="flex min-h-[44px] min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-2xl pr-2 text-left"
        >
          <span className="relative flex h-[26px] w-[26px] shrink-0 items-center justify-center">
            {rippleKey > 0 && isComplete && (
              <span
                key={rippleKey}
                aria-hidden="true"
                className="animate-check-ripple pointer-events-none absolute inset-0 rounded-full"
                style={{ border: `2px solid ${accentColor}` }}
              />
            )}
            <span
              aria-hidden="true"
              className={`flex h-[26px] w-[26px] items-center justify-center rounded-full border-[1.5px] transition-all duration-150 ${
                isComplete ? 'animate-check-pop' : ''
              }`}
              style={
                isComplete
                  ? {
                      backgroundColor: accentColor,
                      borderColor: accentColor,
                      color: checkIconColor,
                    }
                  : {
                      borderColor: 'var(--check-ring-border)',
                      backgroundColor: 'var(--check-ring-bg)',
                    }
              }
            >
              {isComplete && <AnimatedCheckSvg />}
            </span>
          </span>

          <div className="flex min-w-0 flex-1 items-center gap-2">
            {habit.icon && (
              <span className="shrink-0 text-base leading-none" aria-hidden="true">
                {habit.icon}
              </span>
            )}
            <span
              className={`truncate text-[15px] font-medium leading-[21px] tracking-[-0.01em] transition-opacity duration-150 ${
                isComplete
                  ? 'text-[var(--text-muted)] line-through'
                  : 'text-[var(--text-primary)]'
              }`}
            >
              {habit.title}
            </span>
          </div>
        </motion.button>

        <motion.button
          type="button"
          whileTap={tapProps.whileTap}
          transition={tapProps.transition}
          onClick={() => onEdit(habit)}
          aria-label={`Edit ${habit.title}`}
          className="flex h-[44px] w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--text-muted)] transition-colors duration-100 hover:bg-[var(--glass-track)] hover:text-[var(--text-primary)]"
        >
          <SlidersHorizontal className="h-4 w-4" strokeWidth={1.75} />
        </motion.button>
      </div>
    );
  }

  return (
    <div className="flex min-h-[62px] items-center justify-between gap-2 px-3.5 py-2.5">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span
          aria-hidden="true"
          className={`flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full border-[1.5px] transition-all duration-150 ${
            isComplete ? 'animate-check-pop' : ''
          }`}
          style={
            isComplete
              ? {
                  backgroundColor: accentColor,
                  borderColor: accentColor,
                  color: checkIconColor,
                }
              : {
                  borderColor: accentColor,
                  backgroundColor: 'var(--check-ring-bg)',
                }
          }
        >
          {isComplete ? (
            <AnimatedCheckSvg />
          ) : (
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: accentColor }}
            />
          )}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            {habit.icon && (
              <span className="shrink-0 text-sm leading-none" aria-hidden="true">
                {habit.icon}
              </span>
            )}
            <p
              className={`truncate text-[15px] font-medium leading-[20px] tracking-[-0.01em] ${
                isComplete
                  ? 'text-[var(--text-secondary)]'
                  : 'text-[var(--text-primary)]'
              }`}
            >
              {habit.title}
            </p>
          </div>

          <div className="mt-1.5 h-1.5 w-16 overflow-hidden rounded-full bg-[var(--glass-track)] sm:w-20">
            <div
              className="h-full rounded-full transition-[width] duration-200"
              style={{
                width: `${percentage}%`,
                backgroundColor: accentColor,
              }}
            />
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        {editingValue ? (
          <input
            type="number"
            inputMode="decimal"
            min={0}
            step="any"
            autoFocus
            value={draftValue}
            onFocus={(e) => e.currentTarget.select()}
            onChange={(e) => setDraftValue(e.target.value)}
            onBlur={commitInlineEdit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                commitInlineEdit();
              } else if (e.key === 'Escape') {
                setEditingValue(false);
              }
            }}
            aria-label={`Set value for ${habit.title}`}
            className="min-h-[44px] w-[72px] rounded-full border border-[var(--accent-habit)] bg-[var(--glass-track)] px-2 text-center font-mono text-[13px] font-medium text-[var(--text-primary)] tabular-nums focus:outline-none"
          />
        ) : (
          <button
            type="button"
            onClick={startInlineEdit}
            aria-label={`Edit ${habit.title} count (${value} of ${target.targetValue} ${target.unit})`}
            className="flex min-h-[44px] min-w-[44px] max-w-[clamp(76px,26vw,116px)] cursor-pointer items-center justify-center rounded-full px-1.5 font-mono text-[12px] font-medium text-[var(--text-secondary)] tabular-nums transition-all duration-100 hover:bg-[var(--glass-track)] active:scale-[0.96]"
          >
            <span className="truncate">
              <span className="text-[var(--text-primary)]">{value}</span>/
              {target.targetValue} {target.unit}
            </span>
          </button>
        )}

        <motion.button
          type="button"
          whileTap={tapProps.whileTap}
          transition={tapProps.transition}
          onClick={() => onIncrement(habit.id, target.step, value)}
          aria-label={`Add ${target.step} ${target.unit} to ${habit.title}`}
          className="glass-pill flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full px-2.5 font-mono text-[13px] font-semibold text-[var(--text-primary)] tabular-nums"
        >
          +{target.step}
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
