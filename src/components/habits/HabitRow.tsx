import { useState } from 'react';
import { MessageSquarePlus, SlidersHorizontal, StickyNote } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { DailyHabitItem } from '../../hooks/useTodayData';
import type { Habit } from '../../types/models';
import { getContrastIconColor } from '../../utils/colorUtils';
import { useSlateMotion } from '../../utils/motionPresets';

interface HabitRowProps {
  item: DailyHabitItem;
  onToggleBinary: (habitId: string, currentValue: number) => void;
  onIncrement: (habitId: string, delta: number, currentValue: number) => void;
  onSetValue: (habitId: string, value: number) => void;
  onSaveNote: (habitId: string, note: string) => void;
  onEdit: (habit: Habit) => void;
}

function AnimatedCheckSvg({ instant }: { instant: boolean }) {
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

export function HabitRow({
  item,
  onToggleBinary,
  onIncrement,
  onSetValue,
  onSaveNote,
  onEdit,
}: HabitRowProps) {
  const { isOff, isReduced, accordionTransition, quickTapProps, tapProps } =
    useSlateMotion();
  const { habit, value, note, percentage, isComplete } = item;
  const [editingValue, setEditingValue] = useState(false);
  const [draftValue, setDraftValue] = useState('');
  const [editingNote, setEditingNote] = useState(false);
  const [draftNote, setDraftNote] = useState(note ?? '');
  const [rippleKey, setRippleKey] = useState(0);

  const accentColor = habit.color ?? 'var(--accent-habit)';
  const checkIconColor = habit.color
    ? getContrastIconColor(habit.color)
    : 'var(--accent-habit-on)';
  const target = habit.target;
  const showNoteButton = value > 0 || Boolean(note);

  const openNoteEditor = () => {
    setDraftNote(note ?? '');
    setEditingNote((prev) => !prev);
  };

  const commitNote = () => {
    setEditingNote(false);
    const trimmed = draftNote.trim().slice(0, 80);
    if (trimmed !== (note ?? '')) {
      onSaveNote(habit.id, trimmed);
    }
  };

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

  const noteDrawer = (
    <AnimatePresence initial={false}>
      {editingNote && (
        <motion.div
          key="habit-note-editor"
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
              placeholder="Add a 1-line note (e.g. Chapter 3 done)"
              aria-label={`Note for ${habit.title}`}
              className="glass-pill min-h-[44px] min-w-0 flex-1 rounded-full px-3.5 text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-habit)] focus:outline-none"
            />
            <motion.button
              type="button"
              whileTap={tapProps.whileTap}
              transition={tapProps.transition}
              onClick={commitNote}
              className="min-h-[44px] shrink-0 cursor-pointer rounded-full bg-[var(--accent-habit)] px-4 text-[12px] font-semibold text-[var(--accent-habit-on)]"
            >
              Save
            </motion.button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  if (!target) {
    return (
      <div>
        <div className="flex min-h-[60px] items-center justify-between gap-1 px-3.5 py-2">
          <motion.button
            type="button"
            whileTap={quickTapProps.whileTap}
            transition={quickTapProps.transition}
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
              {rippleKey > 0 && isComplete && !isOff && !isReduced && (
                <motion.span
                  key={rippleKey}
                  aria-hidden="true"
                  initial={{ opacity: 0.6, scale: 0.9 }}
                  animate={{ opacity: 0, scale: 1.85 }}
                  transition={{ duration: 0.22, ease: 'easeOut' }}
                  className="pointer-events-none absolute inset-0 rounded-full"
                  style={{ border: `2px solid ${accentColor}` }}
                />
              )}
              <motion.span
                aria-hidden="true"
                animate={
                  isComplete && !isOff && !isReduced
                    ? { scale: [0.9, 1.05, 1] }
                    : { scale: 1 }
                }
                transition={{ duration: 0.2, ease: 'easeOut' }}
                className="flex h-[26px] w-[26px] items-center justify-center rounded-full border-[1.5px] transition-colors duration-150"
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
                {isComplete && <AnimatedCheckSvg instant={isOff || isReduced} />}
              </motion.span>
            </span>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                {habit.icon && (
                  <span
                    className="shrink-0 text-base leading-none"
                    aria-hidden="true"
                  >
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
              {note && !editingNote && (
                <p className="mt-0.5 truncate text-[11px] text-[var(--text-muted)]">
                  {note}
                </p>
              )}
            </div>
          </motion.button>

          <div className="flex shrink-0 items-center">
            {showNoteButton && (
              <motion.button
                type="button"
                whileTap={tapProps.whileTap}
                transition={tapProps.transition}
                onClick={openNoteEditor}
                aria-label={
                  note
                    ? `Edit note for ${habit.title}`
                    : `Add note for ${habit.title}`
                }
                aria-expanded={editingNote}
                className="flex h-[44px] w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors duration-100 hover:bg-[var(--glass-track)]"
                style={{
                  color: note ? accentColor : 'var(--text-muted)',
                }}
              >
                {note ? (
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
              className="flex h-[44px] w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--text-muted)] transition-colors duration-100 hover:bg-[var(--glass-track)] hover:text-[var(--text-primary)]"
            >
              <SlidersHorizontal className="h-4 w-4" strokeWidth={1.75} />
            </motion.button>
          </div>
        </div>
        {noteDrawer}
      </div>
    );
  }

  return (
    <div>
      <div className="flex min-h-[62px] items-center justify-between gap-1.5 px-3.5 py-2.5">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span className="relative flex h-[26px] w-[26px] shrink-0 items-center justify-center">
            {rippleKey > 0 && isComplete && !isOff && !isReduced && (
              <motion.span
                key={rippleKey}
                aria-hidden="true"
                initial={{ opacity: 0.6, scale: 0.9 }}
                animate={{ opacity: 0, scale: 1.85 }}
                transition={{ duration: 0.22, ease: 'easeOut' }}
                className="pointer-events-none absolute inset-0 rounded-full"
                style={{ border: `2px solid ${accentColor}` }}
              />
            )}
            <motion.span
              aria-hidden="true"
              animate={
                isComplete && !isOff && !isReduced
                  ? { scale: [0.9, 1.05, 1] }
                  : { scale: 1 }
              }
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full border-[1.5px] transition-colors duration-150"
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
                <AnimatedCheckSvg instant={isOff || isReduced} />
              ) : (
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: accentColor }}
                />
              )}
            </motion.span>
          </span>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              {habit.icon && (
                <span
                  className="shrink-0 text-sm leading-none"
                  aria-hidden="true"
                >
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

            {note && !editingNote ? (
              <p className="mt-0.5 truncate text-[11px] text-[var(--text-muted)]">
                {note}
              </p>
            ) : (
              <div className="mt-1.5 h-1.5 w-16 overflow-hidden rounded-full bg-[var(--glass-track)] sm:w-20">
                <div
                  className="h-full rounded-full transition-[width] duration-200"
                  style={{
                    width: `${percentage}%`,
                    backgroundColor: accentColor,
                  }}
                />
              </div>
            )}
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
              aria-label={`Set value for ${habit.title}`}
              className="min-h-[44px] w-[70px] rounded-full border border-[var(--accent-habit)] bg-[var(--glass-track)] px-2 text-center font-mono text-[13px] font-medium text-[var(--text-primary)] tabular-nums focus:outline-none"
            />
          ) : (
            <button
              type="button"
              onClick={startInlineEdit}
              aria-label={`Edit ${habit.title} count (${value} of ${target.targetValue} ${target.unit})`}
              className="flex min-h-[44px] min-w-[44px] max-w-[clamp(72px,24vw,112px)] cursor-pointer items-center justify-center rounded-full px-1 font-mono text-[12px] font-medium text-[var(--text-secondary)] tabular-nums transition-colors duration-100 hover:bg-[var(--glass-track)]"
            >
              <span className="truncate">
                <span className="text-[var(--text-primary)]">{value}</span>/
                {target.targetValue} {target.unit}
              </span>
            </button>
          )}

          <motion.button
            type="button"
            whileTap={quickTapProps.whileTap}
            transition={quickTapProps.transition}
            onClick={() => {
              if (value + target.step >= target.targetValue && !isComplete) {
                setRippleKey((k) => k + 1);
              }
              onIncrement(habit.id, target.step, value);
            }}
            aria-label={`Add ${target.step} ${target.unit} to ${habit.title}`}
            className="glass-pill flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full px-2 font-mono text-[13px] font-semibold text-[var(--text-primary)] tabular-nums"
          >
            +{target.step}
          </motion.button>

          {showNoteButton && (
            <motion.button
              type="button"
              whileTap={tapProps.whileTap}
              transition={tapProps.transition}
              onClick={openNoteEditor}
              aria-label={
                note
                  ? `Edit note for ${habit.title}`
                  : `Add note for ${habit.title}`
              }
              aria-expanded={editingNote}
              className="flex h-[44px] w-[44px] cursor-pointer items-center justify-center rounded-full transition-colors duration-100 hover:bg-[var(--glass-track)]"
              style={{
                color: note ? accentColor : 'var(--text-muted)',
              }}
            >
              {note ? (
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
      {noteDrawer}
    </div>
  );
}
