import { useReducedMotion } from 'motion/react';
import { useSettingsContext } from '../context/settingsStore';

export const PILL_SPRING = {
  type: 'spring' as const,
  stiffness: 460,
  damping: 36,
  mass: 0.75,
};

export const TAP_SPRING = {
  type: 'spring' as const,
  stiffness: 520,
  damping: 28,
};

export const QUICK_TAP_SPRING = {
  type: 'spring' as const,
  stiffness: 580,
  damping: 32,
};

export const LIST_LAYOUT_SPRING = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 34,
};

export const SHEET_SPRING = {
  type: 'spring' as const,
  stiffness: 380,
  damping: 34,
  mass: 0.85,
};

export const TAB_SPRING = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 36,
};

const INSTANT_TRANSITION = { duration: 0 };
const REDUCED_FAST = { duration: 0.14, ease: [0.22, 1, 0.36, 1] as const };
const FLUID_ACCORDION = { duration: 0.24, ease: [0.22, 1, 0.36, 1] as const };
const FLUID_BACKDROP = { duration: 0.22, ease: [0.22, 1, 0.36, 1] as const };
const FLUID_CARD_REVEAL = { duration: 0.22, ease: [0.22, 1, 0.36, 1] as const };

export function useSlateMotion() {
  const { settings } = useSettingsContext();
  const osReduced = useReducedMotion();
  const motionMode = settings.motionMode ?? 'fluid';

  const isOff = motionMode === 'off';
  const isReduced = !isOff && (motionMode === 'reduced' || Boolean(osReduced));
  const isFluid = !isOff && !isReduced;

  return {
    motionMode,
    isOff,
    isReduced,
    isFluid,
    pillTransition: isOff
      ? INSTANT_TRANSITION
      : isReduced
        ? REDUCED_FAST
        : PILL_SPRING,
    sheetTransition: isOff
      ? INSTANT_TRANSITION
      : isReduced
        ? REDUCED_FAST
        : SHEET_SPRING,
    backdropTransition: isOff
      ? INSTANT_TRANSITION
      : isReduced
        ? REDUCED_FAST
        : FLUID_BACKDROP,
    tabTransition: isOff
      ? INSTANT_TRANSITION
      : isReduced
        ? REDUCED_FAST
        : TAB_SPRING,
    accordionTransition: isOff
      ? INSTANT_TRANSITION
      : isReduced
        ? REDUCED_FAST
        : FLUID_ACCORDION,
    cardRevealTransition: isOff
      ? INSTANT_TRANSITION
      : isReduced
        ? REDUCED_FAST
        : FLUID_CARD_REVEAL,
    listLayoutTransition: isOff
      ? INSTANT_TRANSITION
      : isReduced
        ? REDUCED_FAST
        : LIST_LAYOUT_SPRING,
    tapProps: isFluid
      ? {
          whileTap: { scale: 0.93 },
          transition: TAP_SPRING,
        }
      : isReduced
        ? {
            whileTap: { scale: 0.97 },
            transition: REDUCED_FAST,
          }
        : {},
    quickTapProps: isFluid
      ? {
          whileTap: { scale: 0.93 },
          transition: QUICK_TAP_SPRING,
        }
      : isReduced
        ? {
            whileTap: { scale: 0.97 },
            transition: REDUCED_FAST,
          }
        : {},
  };
}
