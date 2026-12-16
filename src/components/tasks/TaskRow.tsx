import { useState } from 'react';
import { CalendarArrowUp, Copy, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';
import { calculateNumericalProgress } from '../../engine/analytics';
import type { DailyTask } from '../../types/models';
import { useSlateMotion } from '../../utils/motionPresets';

interface TaskRowProps {
  task: DailyTask;
  onToggle: (task: DailyTask) => void;
  onIncrement: (task: DailyTask, delta: number) => void;
  onSetValue: (task: DailyTask, value: number) => void;
  onMoveToTomorrow: (task: DailyTask) => void;
  onDuplicate: (task: DailyTask) => void;
  onDelete: (task: DailyTask) => void;
}

function AnimatedTaskCheckSvg({ instant }: { instant: boolean }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className="h-3.5 w-3.5"
      fill="none"
      aria-hidden="true"
    >
      <motion.path
        d="M3.2 8.4L6.4 11.4L12.8 4.8"
        stroke="currentColor"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={instant ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={instant ? { duration: 0 } : { duration: 0.16, ease: 'easeOut' }}
      />
    </svg>
  );
}

export function TaskRow({
  task,
  onToggle,
  onIncrement,
  onSetValue,
  onMoveToTomorrow,
  onDuplicate,
  onDelete,
}: TaskRowProps) {
  const { isOff, isReduced, quickTapProps, tapProps } = useSlateMotion();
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
        className={`flex min-h-[60px] items-center justify-between gap-1 px-3.5 py-2 transition-all duration-150 ease-out ${collapseClass}`}
      >
        <motion.button
          type="button"
          whileTap={quickTapProps.whileTap}
          transition={quickTapProps.transition}
          onClick={() => {
            if (!isCompleted) {
              setRippleKey((k) => k + 1);
            }
            onToggle(task);
          }}
          aria-pressed={isCompleted}
          className="flex min-h-[44px] min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-2xl pr-1 text-left"
        >
          <span className="relative flex h-[26px] w-[26px] shrink-0 items-center justify-center">
            {rippleKey > 0 && isCompleted && !isOff && !isReduced && (
              <motion.span
                key={rippleKey}
                aria-hidden="true"
                initial={{ opacity: 0.6, scale: 0.9 }}
                animate={{ opacity: 0, scale: 1.85 }}
                transition={{ duration: 0.22, ease: 'easeOut' }}
                className="pointer-events-none absolute inset-0 rounded-full"
                style={{ border: '2px solid var(--accent-task)' }}
              />
            )}
            <motion.span
              aria-hidden="true"
              animate={
                isCompleted && !isOff && !isReduced
                  ? { scale: [0.9, 1.05, 1] }
                  : { scale: 1 }
              }
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="flex h-[26px] w-[26px] items-center justify-center rounded-full border-[1.5px] transition-colors duration-150"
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
              {isCompleted && (
                <AnimatedTaskCheckSvg instant={isOff || isReduced} />
              )}
            </motion.span>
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

        <div className="flex shrink-0 items-center">
          {!isCompleted && (
            <motion.button
              type="button"
              whileTap={tapProps.whileTap}
              transition={tapProps.transition}
              onClick={() => onMoveToTomorrow(task)}
              aria-label={`Move ${task.title} to tomorrow`}
              title="Move to tomorrow"
              className="flex h-[44px] w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--text-muted)] transition-colors duration-100 hover:bg-[var(--glass-track)] hover:text-[var(--accent-sand)]"
            >
              <CalendarArrowUp className="h-4 w-4" strokeWidth={1.75} />
            </motion.button>
          )}

          <motion.button
            type="button"
            whileTap={tapProps.whileTap}
            transition={tapProps.transition}
            onClick={() => onDuplicate(task)}
            aria-label={`Duplicate ${task.title}`}
            title="Duplicate task"
            className="flex h-[44px] w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--text-muted)] transition-colors duration-100 hover:bg-[var(--glass-track)] hover:text-[var(--accent-task)]"
          >
            <Copy className="h-4 w-4" strokeWidth={1.75} />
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
      className={`flex min-h-[62px] items-center justify-between gap-1 px-3.5 py-2.5 transition-all duration-150 ease-out ${collapseClass}`}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <motion.button
          type="button"
          whileTap={quickTapProps.whileTap}
          transition={quickTapProps.transition}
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
            {rippleKey > 0 && isCompleted && !isOff && !isReduced && (
              <motion.span
                key={rippleKey}
                aria-hidden="true"
                initial={{ opacity: 0.6, scale: 0.9 }}
                animate={{ opacity: 0, scale: 1.85 }}
                transition={{ duration: 0.22, ease: 'easeOut' }}
                className="pointer-events-none absolute inset-0 rounded-full"
                style={{ border: '2px solid var(--accent-task)' }}
              />
            )}
            <motion.span
              aria-hidden="true"
              animate={
                isCompleted && !isOff && !isReduced
                  ? { scale: [0.9, 1.05, 1] }
                  : { scale: 1 }
              }
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="flex h-[26px] w-[26px] items-center justify-center rounded-full border-[1.5px] transition-colors duration-150"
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
              {isCompleted && (
                <AnimatedTaskCheckSvg instant={isOff || isReduced} />
              )}
            </motion.span>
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

      <div className="flex shrink-0 items-center gap-0.5">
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
            className="min-h-[44px] w-[70px] rounded-full border border-[var(--accent-task)] bg-[var(--glass-track)] px-2 text-center font-mono text-[13px] font-medium text-[var(--text-primary)] tabular-nums focus:outline-none"
          />
        ) : (
          <button
            type="button"
            onClick={startInlineEdit}
            aria-label={`Edit ${task.title} progress (${currentValue} of ${target.targetValue} ${target.unit})`}
            className="flex min-h-[44px] min-w-[44px] max-w-[clamp(72px,24vw,112px)] cursor-pointer items-center justify-center rounded-full px-1 font-mono text-[12px] font-medium text-[var(--text-secondary)] tabular-nums transition-colors duration-100 hover:bg-[var(--glass-track)]"
          >
            <span className="truncate">
              <span className="text-[var(--text-primary)]">{currentValue}</span>/
              {target.targetValue} {target.unit}
            </span>
          </button>
        )}

        <motion.button
          type="button"
          whileTap={quickTapProps.whileTap}
          transition={quickTapProps.transition}
          onClick={() => {
            if (currentValue + target.step >= target.targetValue && !isCompleted) {
              setRippleKey((k) => k + 1);
            }
            onIncrement(task, target.step);
          }}
          aria-label={`Add ${target.step} ${target.unit} to ${task.title}`}
          className="glass-pill flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full px-2 font-mono text-[13px] font-semibold text-[var(--text-primary)] tabular-nums"
        >
          +{target.step}
        </motion.button>

        {!isCompleted && (
          <motion.button
            type="button"
            whileTap={tapProps.whileTap}
            transition={tapProps.transition}
            onClick={() => onMoveToTomorrow(task)}
            aria-label={`Move ${task.title} to tomorrow`}
            title="Move to tomorrow"
            className="flex h-[44px] w-[44px] cursor-pointer items-center justify-center rounded-full text-[var(--text-muted)] transition-colors duration-100 hover:bg-[var(--glass-track)] hover:text-[var(--accent-sand)]"
          >
            <CalendarArrowUp className="h-4 w-4" strokeWidth={1.75} />
          </motion.button>
        )}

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
