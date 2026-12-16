import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { motion } from 'motion/react';
import { calculateNumericalProgress } from '../../engine/analytics';
import type { DailyTask } from '../../types/models';
import { useSlateMotion } from '../../utils/motionPresets';

interface TaskRowProps {
  task: DailyTask;
  onToggle: (task: DailyTask) => void;
  onIncrement: (task: DailyTask, delta: number) => void;
  onSetValue: (task: DailyTask, value: number) => void;
  onDelete: (task: DailyTask) => void;
}

function AnimatedTaskCheckSvg() {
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

export function TaskRow({
  task,
  onToggle,
  onIncrement,
  onSetValue,
  onDelete,
}: TaskRowProps) {
  const { tapProps } = useSlateMotion();
  const [editingValue, setEditingValue] = useState(false);
  const [draftValue, setDraftValue] = useState('');
  const [removing, setRemoving] = useState(false);
  const [rippleKey, setRippleKey] = useState(0);

  const isCarriedOver = task.status === 'carried_over';
  const isCompleted = task.status === 'completed';

  const triggerAnimatedDelete = () => {
    if (removing) return;
    setRemoving(true);
    setTimeout(() => {
      onDelete(task);
    }, 170);
  };

  const collapseClass = removing
    ? 'pointer-events-none max-h-0 -translate-x-3 overflow-hidden py-0 opacity-0'
    : 'max-h-28 translate-x-0 opacity-100';

  if (isCarriedOver) {
    return (
      <div className="flex min-h-[60px] items-center justify-between gap-3 px-3.5 py-2 opacity-75">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span
            aria-hidden="true"
            className="flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full border border-dashed border-[var(--accent-sand)]/60"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-medium leading-[21px] text-[var(--text-muted)]">
              {task.title}
            </p>
            {task.target && (
              <p className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                {task.currentValue ?? 0}/{task.target.targetValue}{' '}
                {task.target.unit}
              </p>
            )}
          </div>
        </div>

        <span
          className="shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-semibold text-[var(--accent-sand)]"
          style={{
            backgroundColor: 'var(--accent-sand-muted)',
            borderColor: 'var(--accent-sand-border)',
          }}
        >
          Moved
        </span>
      </div>
    );
  }

  if (!task.target) {
    return (
      <div
        className={`flex min-h-[60px] items-center justify-between gap-2 px-3.5 py-2 transition-all duration-150 ease-out ${collapseClass}`}
      >
        <motion.button
          type="button"
          whileTap={tapProps.whileTap}
          transition={tapProps.transition}
          onClick={() => {
            if (!isCompleted) {
              setRippleKey((k) => k + 1);
            }
            onToggle(task);
          }}
          aria-pressed={isCompleted}
          className="flex min-h-[44px] min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-2xl pr-2 text-left"
        >
          <span className="relative flex h-[26px] w-[26px] shrink-0 items-center justify-center">
            {rippleKey > 0 && isCompleted && (
              <span
                key={rippleKey}
                aria-hidden="true"
                className="animate-check-ripple pointer-events-none absolute inset-0 rounded-full"
                style={{ border: '2px solid var(--accent-task)' }}
              />
            )}
            <span
              aria-hidden="true"
              className={`flex h-[26px] w-[26px] items-center justify-center rounded-full border-[1.5px] transition-all duration-150 ${
                isCompleted ? 'animate-check-pop' : ''
              }`}
              style={
                isCompleted
                  ? {
                      borderColor: 'var(--accent-task)',
                      backgroundColor: 'var(--accent-task)',
                      color: 'var(--accent-task-on)',
                    }
                  : {
                      borderColor: 'var(--check-ring-border)',
                      backgroundColor: 'var(--check-ring-bg)',
                    }
              }
            >
              {isCompleted && <AnimatedTaskCheckSvg />}
            </span>
          </span>

          <span
            className={`truncate text-[15px] font-medium leading-[21px] tracking-[-0.01em] transition-opacity duration-150 ${
              isCompleted
                ? 'text-[var(--text-muted)] line-through'
                : 'text-[var(--text-primary)]'
            }`}
          >
            {task.title}
          </span>
        </motion.button>

        <motion.button
          type="button"
          whileTap={tapProps.whileTap}
          transition={tapProps.transition}
          onClick={triggerAnimatedDelete}
          aria-label={`Delete task ${task.title}`}
          className="flex h-[44px] w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--text-muted)] transition-colors duration-100 hover:bg-[var(--glass-track)] hover:text-[var(--status-danger)]"
        >
          <Trash2 className="h-4 w-4" strokeWidth={1.75} />
        </motion.button>
      </div>
    );
  }

  const target = task.target;
  const currentValue = task.currentValue ?? 0;
  const progress = calculateNumericalProgress(currentValue, target.targetValue);

  const startInlineEdit = () => {
    setDraftValue(String(currentValue));
    setEditingValue(true);
  };

  const commitInlineEdit = () => {
    setEditingValue(false);
    const parsed = Number(draftValue);
    if (Number.isFinite(parsed) && parsed >= 0) {
      onSetValue(task, parsed);
    }
  };

  return (
    <div
      className={`flex min-h-[62px] items-center justify-between gap-2 px-3.5 py-2.5 transition-all duration-150 ease-out ${collapseClass}`}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <motion.button
          type="button"
          whileTap={tapProps.whileTap}
          transition={tapProps.transition}
          onClick={() => {
            if (!isCompleted) {
              setRippleKey((k) => k + 1);
            }
            onToggle(task);
          }}
          aria-label={`Toggle completion for ${task.title}`}
          aria-pressed={isCompleted}
          className="-ml-2 flex h-[44px] w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-full"
        >
          <span className="relative flex h-[26px] w-[26px] items-center justify-center">
            {rippleKey > 0 && isCompleted && (
              <span
                key={rippleKey}
                aria-hidden="true"
                className="animate-check-ripple pointer-events-none absolute inset-0 rounded-full"
                style={{ border: '2px solid var(--accent-task)' }}
              />
            )}
            <span
              aria-hidden="true"
              className={`flex h-[26px] w-[26px] items-center justify-center rounded-full border-[1.5px] transition-all duration-150 ${
                isCompleted ? 'animate-check-pop' : ''
              }`}
              style={
                isCompleted
                  ? {
                      borderColor: 'var(--accent-task)',
                      backgroundColor: 'var(--accent-task)',
                      color: 'var(--accent-task-on)',
                    }
                  : {
                      borderColor: 'var(--accent-task)',
                      backgroundColor: 'var(--check-ring-bg)',
                    }
              }
            >
              {isCompleted && <AnimatedTaskCheckSvg />}
            </span>
          </span>
        </motion.button>

        <div className="-ml-1.5 min-w-0 flex-1">
          <p
            className={`truncate text-[15px] font-medium leading-[20px] tracking-[-0.01em] ${
              isCompleted
                ? 'text-[var(--text-muted)] line-through'
                : 'text-[var(--text-primary)]'
            }`}
          >
            {task.title}
          </p>
          <div className="mt-1.5 h-1.5 w-16 overflow-hidden rounded-full bg-[var(--glass-track)] sm:w-20">
            <div
              className="h-full rounded-full bg-[var(--accent-task)] transition-[width] duration-200"
              style={{ width: `${progress.percentage}%` }}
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
            aria-label={`Set value for ${task.title}`}
            className="min-h-[44px] w-[72px] rounded-full border border-[var(--accent-task)] bg-[var(--glass-track)] px-2 text-center font-mono text-[13px] font-medium text-[var(--text-primary)] tabular-nums focus:outline-none"
          />
        ) : (
          <button
            type="button"
            onClick={startInlineEdit}
            aria-label={`Edit ${task.title} progress (${currentValue} of ${target.targetValue} ${target.unit})`}
            className="flex min-h-[44px] min-w-[44px] max-w-[clamp(76px,26vw,116px)] cursor-pointer items-center justify-center rounded-full px-1.5 font-mono text-[12px] font-medium text-[var(--text-secondary)] tabular-nums transition-all duration-100 hover:bg-[var(--glass-track)] active:scale-[0.96]"
          >
            <span className="truncate">
              <span className="text-[var(--text-primary)]">{currentValue}</span>/
              {target.targetValue} {target.unit}
            </span>
          </button>
        )}

        <motion.button
          type="button"
          whileTap={tapProps.whileTap}
          transition={tapProps.transition}
          onClick={() => onIncrement(task, target.step)}
          aria-label={`Add ${target.step} ${target.unit} to ${task.title}`}
          className="glass-pill flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full px-2.5 font-mono text-[13px] font-semibold text-[var(--text-primary)] tabular-nums"
        >
          +{target.step}
        </motion.button>

        <motion.button
          type="button"
          whileTap={tapProps.whileTap}
          transition={tapProps.transition}
          onClick={triggerAnimatedDelete}
          aria-label={`Delete task ${task.title}`}
          className="flex h-[44px] w-[44px] cursor-pointer items-center justify-center rounded-full text-[var(--text-muted)] transition-colors duration-100 hover:bg-[var(--glass-track)] hover:text-[var(--status-danger)]"
        >
          <Trash2 className="h-4 w-4" strokeWidth={1.75} />
        </motion.button>
      </div>
    </div>
  );
}
