import { useMemo, useState, type RefObject } from 'react';
import { Hash, Plus } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { NumericalTarget } from '../../types/models';
import { parseBatchTaskTitles } from '../../utils/batchParsers';
import { useSlateMotion } from '../../utils/motionPresets';

interface TaskComposerProps {
  onAddTask: (title: string, target?: NumericalTarget) => Promise<void>;
  onAddTasksBatch?: (titles: string[]) => Promise<void>;
  inputRef?: RefObject<HTMLTextAreaElement | null>;
}

export function TaskComposer({
  onAddTask,
  onAddTasksBatch,
  inputRef,
}: TaskComposerProps) {
  const { accordionTransition, quickTapProps } = useSlateMotion();
  const [title, setTitle] = useState('');
  const [showTarget, setShowTarget] = useState(false);
  const [targetValue, setTargetValue] = useState('10');
  const [unit, setUnit] = useState('items');
  const [step, setStep] = useState('1');

  const parsedBatch = useMemo(() => parseBatchTaskTitles(title), [title]);
  const isBatch = parsedBatch.length >= 2 && Boolean(onAddTasksBatch);
  const canSubmit = parsedBatch.length > 0;

  const submitForm = async () => {
    if (!canSubmit) return;

    if (isBatch && onAddTasksBatch) {
      await onAddTasksBatch(parsedBatch);
      setTitle('');
      setShowTarget(false);
      return;
    }

    const singleTitle = parsedBatch[0];
    if (!singleTitle) return;

    const parsedGoal = Number(targetValue);
    const parsedStep = Number(step);
    const target: NumericalTarget | undefined = showTarget
      ? {
          targetValue:
            Number.isFinite(parsedGoal) && parsedGoal >= 1 ? parsedGoal : 1,
          unit: unit.trim() || 'items',
          step:
            Number.isFinite(parsedStep) && parsedStep >= 0.5 ? parsedStep : 1,
        }
      : undefined;

    await onAddTask(singleTitle, target);
    setTitle('');
    setShowTarget(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitForm();
  };

  const lineCount = Math.min(4, Math.max(1, title.split('\n').length));

  return (
    <form onSubmit={handleSubmit} className="space-y-2.5">
      <div className="glass-surface flex items-center gap-1.5 rounded-[22px] p-1.5">
        <textarea
          ref={inputRef}
          rows={lineCount}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              void submitForm();
            }
          }}
          placeholder="Add a task (or comma-separated list)..."
          aria-label="New task title"
          className="min-h-[44px] min-w-0 flex-1 resize-none bg-transparent px-3 py-2.5 text-[14px] leading-[22px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
        />

        {!isBatch && (
          <motion.button
            type="button"
            whileTap={quickTapProps.whileTap}
            transition={quickTapProps.transition}
            onClick={() => setShowTarget((prev) => !prev)}
            aria-pressed={showTarget}
            aria-label="Attach numerical target"
            className={`flex h-[44px] w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors duration-100 ${
              showTarget
                ? 'glass-pill text-[var(--accent-task)]'
                : 'text-[var(--text-muted)] hover:bg-[var(--glass-pill-bg)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Hash className="h-4 w-4" strokeWidth={1.75} />
          </motion.button>
        )}

        <motion.button
          type="submit"
          disabled={!canSubmit}
          whileTap={canSubmit ? quickTapProps.whileTap : undefined}
          transition={quickTapProps.transition}
          aria-label={isBatch ? `Add ${parsedBatch.length} tasks` : 'Add task'}
          className={`flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--accent-task)] text-[var(--accent-task-on)] disabled:cursor-not-allowed disabled:opacity-40 ${
            isBatch ? 'px-3.5 font-mono text-[13px] font-semibold tabular-nums' : 'w-[44px]'
          }`}
        >
          {isBatch ? (
            `Add ${parsedBatch.length}`
          ) : (
            <Plus className="h-5 w-5" strokeWidth={2} />
          )}
        </motion.button>
      </div>

      <AnimatePresence initial={false}>
        {showTarget && !isBatch && (
          <motion.div
            key="task-target-fields"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={accordionTransition}
            className="overflow-hidden"
          >
            <div className="glass-surface grid grid-cols-3 gap-2 rounded-[22px] p-3">
              <div>
                <label
                  htmlFor="task-target-val"
                  className="block text-[11px] font-medium text-[var(--text-muted)]"
                >
                  Goal
                </label>
                <input
                  id="task-target-val"
                  type="number"
                  inputMode="decimal"
                  min={1}
                  value={targetValue}
                  onChange={(e) => setTargetValue(e.target.value)}
                  className="glass-pill mt-1 min-h-[44px] w-full rounded-[14px] px-2 font-mono text-[13px] text-[var(--text-primary)] tabular-nums focus:border-[var(--accent-task)] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="task-target-unit"
                  className="block text-[11px] font-medium text-[var(--text-muted)]"
                >
                  Unit
                </label>
                <input
                  id="task-target-unit"
                  type="text"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  placeholder="pages"
                  className="glass-pill mt-1 min-h-[44px] w-full rounded-[14px] px-2 text-[13px] text-[var(--text-primary)] focus:border-[var(--accent-task)] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="task-target-step"
                  className="block text-[11px] font-medium text-[var(--text-muted)]"
                >
                  +Step
                </label>
                <input
                  id="task-target-step"
                  type="number"
                  inputMode="decimal"
                  min={0.5}
                  step="any"
                  value={step}
                  onChange={(e) => setStep(e.target.value)}
                  className="glass-pill mt-1 min-h-[44px] w-full rounded-[14px] px-2 font-mono text-[13px] text-[var(--text-primary)] tabular-nums focus:border-[var(--accent-task)] focus:outline-none"
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </form>
  );
}
