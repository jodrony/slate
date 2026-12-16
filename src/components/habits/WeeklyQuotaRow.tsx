import { useState } from 'react';
import {
  MessageSquarePlus,
  Minus,
  Plus,
  SlidersHorizontal,
  StickyNote,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { WeeklyQuotaItem } from '../../hooks/useTodayData';
import type { Habit } from '../../types/models';
import { useSlateMotion } from '../../utils/motionPresets';

interface WeeklyQuotaRowProps {
  item: WeeklyQuotaItem;
  onIncrementToday: (
    habitId: string,
    delta: number,
    currentTodayValue: number
  ) => void;
  onSaveNote: (habitId: string, note: string) => void;
  onEdit: (habit: Habit) => void;
}

export function WeeklyQuotaRow({
  item,
  onIncrementToday,
  onSaveNote,
  onEdit,
}: WeeklyQuotaRowProps) {
  const { accordionTransition, quickTapProps, tapProps } = useSlateMotion();
  const { habit, todayValue, todayNote, progress } = item;
  const accentColor = habit.color ?? 'var(--accent-sand)';
  const [editingNote, setEditingNote] = useState(false);
  const [draftNote, setDraftNote] = useState(todayNote ?? '');

  const showNoteButton = todayValue > 0 || Boolean(todayNote);

  const openNoteEditor = () => {
    setDraftNote(todayNote ?? '');
    setEditingNote((prev) => !prev);
  };

  const commitNote = () => {
    setEditingNote(false);
    const trimmed = draftNote.trim().slice(0, 80);
    if (trimmed !== (todayNote ?? '')) {
      onSaveNote(habit.id, trimmed);
    }
  };

  return (
    <div>
      <div className="flex min-h-[66px] items-center justify-between gap-1.5 px-3.5 py-2.5">
        <motion.button
          type="button"
          whileTap={quickTapProps.whileTap}
          transition={quickTapProps.transition}
          onClick={() => onIncrementToday(habit.id, 1, todayValue)}
          className="min-h-[44px] min-w-0 flex-1 cursor-pointer rounded-2xl pr-1 text-left"
        >
          <div className="flex items-center gap-2">
            {habit.icon ? (
              <span className="shrink-0 text-sm leading-none" aria-hidden="true">
                {habit.icon}
              </span>
            ) : (
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: accentColor }}
              />
            )}
            <p className="truncate text-[15px] font-medium leading-[20px] tracking-[-0.01em] text-[var(--text-primary)]">
              {habit.title}
            </p>
          </div>

          <div className="mt-2 flex items-center gap-2">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--glass-track)]">
              <div
                className="h-full rounded-full transition-[width] duration-200"
                style={{
                  width: `${progress.percentage}%`,
                  backgroundColor: accentColor,
                }}
              />
            </div>
            <span className="shrink-0 font-mono text-[12px] font-medium text-[var(--text-secondary)] tabular-nums">
              {progress.totalLogged}/{progress.weeklyTarget} this wk
              {todayValue >= 2 ? ` · +${todayValue} today` : ''}
            </span>
          </div>

          {todayNote && !editingNote && (
            <p className="mt-1 truncate text-[11px] text-[var(--text-muted)]">
              {todayNote}
            </p>
          )}
        </motion.button>

        <div className="flex shrink-0 items-center gap-0.5">
          {todayValue >= 1 && (
            <motion.button
              type="button"
              whileTap={quickTapProps.whileTap}
              transition={quickTapProps.transition}
              onClick={() => onIncrementToday(habit.id, -1, todayValue)}
              aria-label={`Remove 1 session today for ${habit.title}`}
              className="glass-pill flex h-[44px] w-[44px] cursor-pointer items-center justify-center rounded-full text-[var(--text-secondary)]"
            >
              <Minus className="h-4 w-4" strokeWidth={1.75} />
            </motion.button>
          )}

          <motion.button
            type="button"
            whileTap={quickTapProps.whileTap}
            transition={quickTapProps.transition}
            onClick={() => onIncrementToday(habit.id, 1, todayValue)}
            aria-label={`Log session today for ${habit.title}`}
            className="glass-pill flex h-[44px] w-[44px] cursor-pointer items-center justify-center rounded-full text-[var(--text-primary)]"
          >
            <Plus className="h-4 w-4" strokeWidth={1.9} />
          </motion.button>

          {showNoteButton && (
            <motion.button
              type="button"
              whileTap={tapProps.whileTap}
              transition={tapProps.transition}
              onClick={openNoteEditor}
              aria-label={
                todayNote
                  ? `Edit note for ${habit.title}`
                  : `Add note for ${habit.title}`
              }
              aria-expanded={editingNote}
              className="flex h-[44px] w-[44px] cursor-pointer items-center justify-center rounded-full transition-colors duration-100 hover:bg-[var(--glass-track)]"
              style={{
                color: todayNote ? accentColor : 'var(--text-muted)',
              }}
            >
              {todayNote ? (
                <StickyNote className="h-4 w-4" strokeWidth={1.85} />
              ) : (
                <MessageSquarePlus className="h-4 w-4" strokeWidth={1.75} />
              )}
            </motion.button>
          )}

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

      <AnimatePresence initial={false}>
        {editingNote && (
          <motion.div
            key="weekly-note-editor"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={accordionTransition}
            className="overflow-hidden"
          >
            <div className="flex items-center gap-2 px-3.5 pb-3">
              <input
                type="text"
                maxLength={80}
                autoFocus
                value={draftNote}
                onChange={(e) => setDraftNote(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    commitNote();
                  } else if (e.key === 'Escape') {
                    setEditingNote(false);
                  }
                }}
                placeholder="Add a 1-line note (e.g. Bench 50kg)"
                aria-label={`Note for ${habit.title}`}
                className="glass-pill min-h-[44px] min-w-0 flex-1 rounded-full px-3.5 text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-sand)] focus:outline-none"
              />
              <motion.button
                type="button"
                whileTap={tapProps.whileTap}
                transition={tapProps.transition}
                onClick={commitNote}
                className="min-h-[44px] shrink-0 cursor-pointer rounded-full bg-[var(--accent-sand)] px-4 text-[12px] font-semibold text-[var(--accent-sand-on)]"
              >
                Save
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
