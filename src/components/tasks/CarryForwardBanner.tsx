import { useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  History,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { HapticManager } from '../../services/haptics';
import type { DailyTask } from '../../types/models';
import { useSlateMotion } from '../../utils/motionPresets';

interface CarryForwardBannerProps {
  candidates: DailyTask[];
  onMoveToToday: (task: DailyTask) => void;
  onDrop: (taskId: string) => void;
}

export function CarryForwardBanner({
  candidates,
  onMoveToToday,
  onDrop,
}: CarryForwardBannerProps) {
  const [expanded, setExpanded] = useState(false);
  const { accordionTransition, tapProps } = useSlateMotion();

  if (candidates.length === 0) {
    return null;
  }

  const label =
    candidates.length === 1
      ? '1 unfinished task from yesterday'
      : `${candidates.length} unfinished tasks from yesterday`;

  return (
    <section
      aria-label="Yesterday unfinished tasks"
      className="glass-surface rounded-[24px] p-2"
      style={{
        backgroundColor: 'var(--accent-sand-muted)',
        borderColor: 'var(--accent-sand-border)',
      }}
    >
      <button
        type="button"
        onClick={() => {
          void HapticManager.navTick();
          setExpanded((prev) => !prev);
        }}
        aria-expanded={expanded}
        className="flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-2 rounded-[18px] px-3 py-1.5 text-left transition-transform duration-100 active:scale-[0.98]"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent-sand-muted)] text-[var(--accent-sand)]">
            <History className="h-4 w-4" strokeWidth={1.75} />
          </span>
          <span className="truncate text-[13px] font-medium text-[var(--text-primary)]">
            {label}
          </span>
        </div>

        <span className="flex shrink-0 items-center gap-1 text-[12px] font-medium text-[var(--accent-sand)]">
          <span>{expanded ? 'Hide' : 'Review'}</span>
          {expanded ? (
            <ChevronUp className="h-4 w-4" strokeWidth={1.75} />
          ) : (
            <ChevronDown className="h-4 w-4" strokeWidth={1.75} />
          )}
        </span>
      </button>

      {/* Smooth Accordion */}
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            key="carry-forward-list"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={accordionTransition}
            className="overflow-hidden"
          >
            <ul className="mt-1 divide-y divide-[var(--glass-divider)] border-t border-[var(--accent-sand-border)] px-1.5 pt-1">
              {candidates.map((task) => (
                <li
                  key={task.id}
                  className="flex items-center justify-between gap-2 py-2 pl-2"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-medium text-[var(--text-primary)]">
                      {task.title}
                    </p>
                    {task.target && (
                      <p className="font-mono text-[11px] text-[var(--text-secondary)] tabular-nums">
                        {task.currentValue ?? 0}/{task.target.targetValue}{' '}
                        {task.target.unit}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <motion.button
                      type="button"
                      whileTap={tapProps.whileTap}
                      transition={tapProps.transition}
                      onClick={() => {
                        void HapticManager.reject();
                        onDrop(task.id);
                      }}
                      aria-label={`Dismiss ${task.title}`}
                      className="glass-pill flex h-[44px] w-[44px] cursor-pointer items-center justify-center rounded-full text-[var(--text-secondary)]"
                    >
                      <X className="h-4 w-4" strokeWidth={1.75} />
                    </motion.button>

                    <motion.button
                      type="button"
                      whileTap={tapProps.whileTap}
                      transition={tapProps.transition}
                      onClick={() => onMoveToToday(task)}
                      className="flex min-h-[44px] min-w-[44px] cursor-pointer items-center gap-1.5 rounded-full bg-[var(--accent-sand)] px-4 text-[12px] font-semibold text-[var(--accent-sand-on)]"
                    >
                      <span>Move</span>
                      <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
                    </motion.button>
                  </div>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
