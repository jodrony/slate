import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  ChevronRight,
  Layers,
  ListPlus,
  Plus,
  Sparkles,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { getMondayOfWeek } from '../../engine/dates';
import type { HabitDraftInput } from '../../hooks/useTodayData';
import { useRegisterModal } from '../../hooks/useViewportAndModal';
import { HapticManager } from '../../services/haptics';
import { parseBatchHabits } from '../../utils/batchParsers';
import { hexToTintBg, hexToTintBorder } from '../../utils/colorUtils';
import { useSlateMotion } from '../../utils/motionPresets';
import {
  STARTER_TEMPLATE_PACKS,
  templateSpecToHabitDraft,
  type StarterTemplatePack,
} from '../../utils/starterTemplates';

type HubMode = 'menu' | 'batch' | 'templates';

interface AddHabitHubSheetProps {
  isOpen: boolean;
  today: string;
  selectedDate: string;
  onClose: () => void;
  onOpenSingleHabit: () => void;
  onCreateBatch: (inputs: HabitDraftInput[]) => Promise<void>;
}

export function AddHabitHubSheet({
  isOpen,
  today,
  selectedDate,
  onClose,
  onOpenSingleHabit,
  onCreateBatch,
}: AddHabitHubSheetProps) {
  const { sheetTransition, backdropTransition, tapProps } = useSlateMotion();
  const [mode, setMode] = useState<HubMode>('menu');
  const [batchText, setBatchText] = useState('');
  const [excludedKeys, setExcludedKeys] = useState<string[]>([]);
  const [activePackId, setActivePackId] = useState<string>(
    STARTER_TEMPLATE_PACKS[0].id
  );
  const [excludedTemplateIds, setExcludedTemplateIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  useRegisterModal(isOpen);

  const weekStart = getMondayOfWeek(today);

  const parsedBatch = useMemo(
    () => parseBatchHabits(batchText, selectedDate, weekStart),
    [batchText, selectedDate, weekStart]
  );

  const selectedBatch = useMemo(
    () => parsedBatch.filter((item) => !excludedKeys.includes(item.key)),
    [parsedBatch, excludedKeys]
  );

  const activePack: StarterTemplatePack =
    STARTER_TEMPLATE_PACKS.find((p) => p.id === activePackId) ??
    STARTER_TEMPLATE_PACKS[0];

  const selectedPackHabits = useMemo(
    () =>
      activePack.habits.filter((h) => !excludedTemplateIds.includes(h.id)),
    [activePack, excludedTemplateIds]
  );

  const toggleBatchChip = (key: string) => {
    void HapticManager.navTick();
    setExcludedKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const toggleTemplateHabit = (id: string) => {
    void HapticManager.navTick();
    setExcludedTemplateIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleApplyBatch = async () => {
    if (saving || selectedBatch.length === 0) return;
    setSaving(true);
    try {
      await onCreateBatch(selectedBatch.map((b) => b.draft));
      void HapticManager.complete100();
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleApplyPack = async () => {
    if (saving || selectedPackHabits.length === 0) return;
    setSaving(true);
    try {
      const drafts = selectedPackHabits.map((spec) =>
        templateSpecToHabitDraft(spec, selectedDate, weekStart)
      );
      await onCreateBatch(drafts);
      void HapticManager.complete100();
      onClose();
    } finally {
      setSaving(false);
    }
  };

  if (typeof document === 'undefined') {
    return null;
  }

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="add-habit-hub-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={backdropTransition}
          className="fixed inset-0 z-[100] flex items-end justify-center bg-black/50 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Add habits"
          onClick={onClose}
        >
          <motion.div
            key="add-habit-hub-sheet"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={sheetTransition}
            className="glass-sheet flex max-h-[85dvh] w-full flex-col rounded-t-[32px] md:max-w-[430px]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="shrink-0 px-5 pt-3 pb-3">
              <div
                aria-hidden="true"
                className="mx-auto mb-3 h-1 w-9 rounded-full bg-[var(--text-muted)]/40"
              />

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {mode !== 'menu' && (
                    <motion.button
                      type="button"
                      whileTap={tapProps.whileTap}
                      transition={tapProps.transition}
                      onClick={() => {
                        void HapticManager.navTick();
                        setMode('menu');
                      }}
                      className="glass-pill min-h-[38px] cursor-pointer rounded-full px-3 text-[12px] font-medium text-[var(--text-secondary)]"
                    >
                      Back
                    </motion.button>
                  )}
                  <h2 className="text-[19px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
                    {mode === 'menu'
                      ? 'Add Habits'
                      : mode === 'batch'
                        ? 'Quick Batch Add'
                        : 'Starter Templates'}
                  </h2>
                </div>

                <motion.button
                  type="button"
                  whileTap={tapProps.whileTap}
                  transition={tapProps.transition}
                  onClick={() => {
                    void HapticManager.navTick();
                    onClose();
                  }}
                  aria-label="Close add habit menu"
                  className="glass-pill flex h-[44px] w-[44px] cursor-pointer items-center justify-center rounded-full text-[var(--text-secondary)]"
                >
                  <X className="h-5 w-5" strokeWidth={1.75} />
                </motion.button>
              </div>
            </div>

            {mode === 'menu' && (
              <div className="space-y-2.5 overflow-y-auto overscroll-contain px-5 pt-1 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
                <motion.button
                  type="button"
                  whileTap={tapProps.whileTap}
                  transition={tapProps.transition}
                  onClick={() => {
                    void HapticManager.navTick();
                    onOpenSingleHabit();
                  }}
                  className="glass-surface flex min-h-[68px] w-full cursor-pointer items-center justify-between gap-3 rounded-[24px] p-4 text-left"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--accent-habit-muted)] text-[var(--accent-habit)]">
                      <Plus className="h-5 w-5" strokeWidth={2} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[15px] font-semibold text-[var(--text-primary)]">
                        New Habit
                      </p>
                      <p className="truncate text-[12px] text-[var(--text-muted)]">
                        Custom schedule, numerical target, emoji & tint
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                </motion.button>

                <motion.button
                  type="button"
                  whileTap={tapProps.whileTap}
                  transition={tapProps.transition}
                  onClick={() => {
                    void HapticManager.navTick();
                    setMode('batch');
                  }}
                  className="glass-surface flex min-h-[68px] w-full cursor-pointer items-center justify-between gap-3 rounded-[24px] p-4 text-left"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--accent-task-muted)] text-[var(--accent-task)]">
                      <ListPlus className="h-5 w-5" strokeWidth={1.9} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[15px] font-semibold text-[var(--text-primary)]">
                        Quick Batch Add
                      </p>
                      <p className="truncate text-[12px] text-[var(--text-muted)]">
                        Paste multiple lines with goals or 4x/week quotas
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                </motion.button>

                <motion.button
                  type="button"
                  whileTap={tapProps.whileTap}
                  transition={tapProps.transition}
                  onClick={() => {
                    void HapticManager.navTick();
                    setMode('templates');
                  }}
                  className="glass-surface flex min-h-[68px] w-full cursor-pointer items-center justify-between gap-3 rounded-[24px] p-4 text-left"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--accent-sand-muted)] text-[var(--accent-sand)]">
                      <Sparkles className="h-5 w-5" strokeWidth={1.9} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[15px] font-semibold text-[var(--text-primary)]">
                        Starter Templates
                      </p>
                      <p className="truncate text-[12px] text-[var(--text-muted)]">
                        Curated packs for study, fitness, and sleep
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                </motion.button>
              </div>
            )}

            {mode === 'batch' && (
              <div className="flex min-h-0 flex-1 flex-col">
                <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 pb-4">
                  <div>
                    <label
                      htmlFor="batch-habit-textarea"
                      className="block text-[12px] font-medium text-[var(--text-secondary)]"
                    >
                      Separate by comma or new line
                    </label>
                    <textarea
                      id="batch-habit-textarea"
                      rows={4}
                      autoFocus
                      value={batchText}
                      onChange={(e) => setBatchText(e.target.value)}
                      placeholder={
                        'Drink water 8 glasses,\nGym 4x/week,\nRead 20 pages,\nMorning walk'
                      }
                      className="glass-surface mt-1.5 w-full rounded-[20px] p-3.5 text-[14px] leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-habit)] focus:outline-none"
                    />
                  </div>

                  {parsedBatch.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-[12px] font-medium text-[var(--text-secondary)]">
                        Tap chips to include/exclude ({selectedBatch.length}{' '}
                        ready)
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {parsedBatch.map((item) => {
                          const selected = !excludedKeys.includes(item.key);
                          return (
                            <motion.button
                              key={item.key}
                              type="button"
                              whileTap={tapProps.whileTap}
                              transition={tapProps.transition}
                              aria-pressed={selected}
                              onClick={() => toggleBatchChip(item.key)}
                              className={`inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full px-3 text-[13px] font-medium transition-opacity ${
                                selected
                                  ? 'glass-pill text-[var(--text-primary)] ring-1 ring-[var(--accent-habit)]/50'
                                  : 'glass-surface text-[var(--text-muted)] opacity-55 line-through'
                              }`}
                            >
                              {selected && (
                                <Check
                                  className="h-3.5 w-3.5 shrink-0 text-[var(--accent-habit)]"
                                  strokeWidth={2.5}
                                />
                              )}
                              <span>{item.draft.title}</span>
                              <span className="rounded-full bg-[var(--glass-track)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-secondary)] tabular-nums">
                                {item.summary}
                              </span>
                            </motion.button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                <div className="shrink-0 border-t border-[var(--glass-divider)] px-5 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))]">
                  <motion.button
                    type="button"
                    disabled={saving || selectedBatch.length === 0}
                    whileTap={tapProps.whileTap}
                    transition={tapProps.transition}
                    onClick={() => void handleApplyBatch()}
                    className="min-h-[50px] w-full cursor-pointer rounded-full bg-[var(--accent-habit)] px-5 text-[15px] font-semibold text-[var(--accent-habit-on)] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {saving
                      ? 'Adding...'
                      : selectedBatch.length > 0
                        ? `Add All (${selectedBatch.length})`
                        : 'Add All'}
                  </motion.button>
                </div>
              </div>
            )}

            {mode === 'templates' && (
              <div className="flex min-h-0 flex-1 flex-col">
                <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 pb-4">
                  <div className="grid grid-cols-2 gap-2">
                    {STARTER_TEMPLATE_PACKS.map((pack) => {
                      const active = pack.id === activePack.id;
                      return (
                        <motion.button
                          key={pack.id}
                          type="button"
                          whileTap={tapProps.whileTap}
                          transition={tapProps.transition}
                          onClick={() => {
                            void HapticManager.navTick();
                            setActivePackId(pack.id);
                          }}
                          className={`min-h-[68px] cursor-pointer rounded-[22px] p-3 text-left transition-colors ${
                            active
                              ? 'glass-pill ring-1 ring-[var(--accent-habit)]/60'
                              : 'glass-surface'
                          }`}
                          style={
                            active
                              ? {
                                  backgroundColor: hexToTintBg(pack.accent, 0.16),
                                  borderColor: hexToTintBorder(pack.accent, 0.36),
                                }
                              : undefined
                          }
                        >
                          <div className="flex items-center gap-1.5">
                            <Layers
                              className="h-3.5 w-3.5 shrink-0"
                              style={{ color: pack.accent }}
                            />
                            <p className="truncate text-[13px] font-semibold text-[var(--text-primary)]">
                              {pack.name}
                            </p>
                          </div>
                          <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-[var(--text-muted)]">
                            {pack.description}
                          </p>
                        </motion.button>
                      );
                    })}
                  </div>

                  <div className="glass-surface divide-y divide-[var(--glass-divider)] overflow-hidden rounded-[24px]">
                    {activePack.habits.map((spec) => {
                      const included = !excludedTemplateIds.includes(spec.id);
                      return (
                        <motion.button
                          key={spec.id}
                          type="button"
                          whileTap={tapProps.whileTap}
                          transition={tapProps.transition}
                          onClick={() => toggleTemplateHabit(spec.id)}
                          aria-pressed={included}
                          className="flex min-h-[54px] w-full cursor-pointer items-center justify-between gap-2 px-3.5 py-2.5 text-left"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span
                              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-[1.5px] ${
                                included
                                  ? 'border-[var(--accent-habit)] bg-[var(--accent-habit)] text-[var(--accent-habit-on)]'
                                  : 'border-[var(--check-ring-border)] bg-[var(--check-ring-bg)]'
                              }`}
                            >
                              {included && (
                                <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                              )}
                            </span>
                            {spec.icon && (
                              <span className="shrink-0 text-sm" aria-hidden="true">
                                {spec.icon}
                              </span>
                            )}
                            <span
                              className={`truncate text-[14px] font-medium ${
                                included
                                  ? 'text-[var(--text-primary)]'
                                  : 'text-[var(--text-muted)] line-through'
                              }`}
                            >
                              {spec.title}
                            </span>
                          </div>

                          <span className="glass-pill shrink-0 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-medium text-[var(--text-secondary)] tabular-nums">
                            {spec.badge}
                          </span>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                <div className="shrink-0 border-t border-[var(--glass-divider)] px-5 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))]">
                  <motion.button
                    type="button"
                    disabled={saving || selectedPackHabits.length === 0}
                    whileTap={tapProps.whileTap}
                    transition={tapProps.transition}
                    onClick={() => void handleApplyPack()}
                    className="min-h-[50px] w-full cursor-pointer rounded-full bg-[var(--accent-habit)] px-5 text-[15px] font-semibold text-[var(--accent-habit-on)] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {saving
                      ? 'Applying...'
                      : `Apply Pack (${selectedPackHabits.length})`}
                  </motion.button>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
