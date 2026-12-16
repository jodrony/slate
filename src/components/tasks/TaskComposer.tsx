import { useState, type RefObject } from 'react';
import { Hash, Plus } from 'lucide-react';
import type { NumericalTarget } from '../../types/models';

interface TaskComposerProps {
  onAddTask: (title: string, target?: NumericalTarget) => Promise<void>;
  inputRef?: RefObject<HTMLInputElement | null>;
}

export function TaskComposer({ onAddTask, inputRef }: TaskComposerProps) {
  const [title, setTitle] = useState('');
  const [showTarget, setShowTarget] = useState(false);
  const [targetValue, setTargetValue] = useState('10');
  const [unit, setUnit] = useState('items');
  const [step, setStep] = useState('1');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;

    const target: NumericalTarget | undefined = showTarget
      ? {
          targetValue: Math.max(1, Number(targetValue) || 1),
          unit: unit.trim() || 'items',
          step: Math.max(0.5, Number(step) || 1),
        }
      : undefined;

    await onAddTask(trimmed, target);
    setTitle('');
    setShowTarget(false);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-2.5">
      <div className="glass-surface flex items-center gap-1.5 rounded-[22px] p-1.5">
        <input
          ref={inputRef}
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Add a task..."
          aria-label="New task title"
          className="min-h-[44px] min-w-0 flex-1 bg-transparent px-3 text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
        />

        <button
          type="button"
          onClick={() => setShowTarget((prev) => !prev)}
          aria-pressed={showTarget}
          aria-label="Attach numerical target"
          className={`flex h-[44px] w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-full transition-all duration-100 active:scale-[0.96] ${
            showTarget
              ? 'glass-pill text-[var(--accent-task)]'
              : 'text-[var(--text-muted)] hover:bg-[var(--glass-pill-bg)] hover:text-[var(--text-primary)]'
          }`}
        >
          <Hash className="h-4 w-4" strokeWidth={1.75} />
        </button>

        <button
          type="submit"
          disabled={!title.trim()}
          aria-label="Add task"
          className="flex h-[44px] w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--accent-task)] text-[var(--accent-task-on)] transition-transform duration-100 active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Plus className="h-5 w-5" strokeWidth={2} />
        </button>
      </div>

      {showTarget && (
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
      )}
    </form>
  );
}
