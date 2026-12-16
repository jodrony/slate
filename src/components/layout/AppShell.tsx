import { type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import {
  CalendarCheck,
  CalendarDays,
  History,
  Settings,
} from 'lucide-react';
import { LayoutGroup, motion } from 'motion/react';
import { useTimeOfDay, type TimeOfDayPeriod } from '../../hooks/useTimeOfDay';
import { useViewportState } from '../../hooks/useViewportAndModal';
import { HapticManager } from '../../services/haptics';
import { useSlateMotion } from '../../utils/motionPresets';

export type NavTab = 'today' | 'week' | 'history' | 'settings';

interface AppShellProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  tabs: Record<NavTab, ReactNode>;
  overlay?: ReactNode;
}

const NAV_ITEMS: { id: NavTab; label: string; Icon: typeof CalendarCheck }[] = [
  { id: 'today', label: 'Today', Icon: CalendarCheck },
  { id: 'week', label: 'Week', Icon: CalendarDays },
  { id: 'history', label: 'History', Icon: History },
  { id: 'settings', label: 'Settings', Icon: Settings },
];

const BLOOM_WEIGHTS: Record<
  TimeOfDayPeriod,
  { sage: number; sky: number; lavender: number; sand: number }
> = {
  morning: { sage: 1, sky: 0.9, lavender: 0.4, sand: 0.35 },
  afternoon: { sage: 0.8, sky: 1, lavender: 0.65, sand: 0.5 },
  evening: { sage: 0.45, sky: 0.55, lavender: 0.95, sand: 1 },
  night: { sage: 0.65, sky: 0.72, lavender: 0.6, sand: 0.25 },
};

export function AppShell({
  activeTab,
  onSelectTab,
  tabs,
  overlay,
}: AppShellProps) {
  const { period } = useTimeOfDay();
  const { modalOpen, dockHidden } = useViewportState();
  const {
    isFluid,
    isOff,
    isReduced,
    pillTransition,
    tabTransition,
    tapProps,
  } = useSlateMotion();

  const weights = BLOOM_WEIGHTS[period];
  const activeIndex = Math.max(
    0,
    NAV_ITEMS.findIndex((item) => item.id === activeTab)
  );

  const scaleShell = modalOpen && isFluid;

  const dockPortal =
    typeof document !== 'undefined'
      ? createPortal(
          <nav
            aria-label="Primary navigation"
            aria-hidden={dockHidden}
            className="pointer-events-none z-40 pt-8"
            style={{
              position: 'fixed',
              bottom: 0,
              left: 0,
              right: 0,
              transform: 'translate3d(0, 0, 0)',
              paddingBottom: 'calc(12px + env(safe-area-inset-bottom))',
            }}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 mx-auto h-32 w-full md:max-w-[430px]"
              style={{
                background:
                  'linear-gradient(to top, var(--bg-canvas) 0%, var(--bg-canvas) 18%, transparent 100%)',
              }}
            />

            <motion.div
              initial={false}
              animate={{
                y: dockHidden ? 24 : 0,
                opacity: dockHidden ? 0 : 1,
              }}
              transition={
                isOff
                  ? { duration: 0 }
                  : { duration: 0.16, ease: [0.22, 1, 0.36, 1] }
              }
              className={`mx-auto w-[calc(100%-24px)] max-w-[406px] ${
                dockHidden ? 'pointer-events-none' : 'pointer-events-auto'
              }`}
            >
              <LayoutGroup id="bottom-dock">
                <div className="glass-lens relative rounded-full p-1.5">
                  <div className="relative grid grid-cols-4 items-center">
                    {NAV_ITEMS.map(({ id, label, Icon }) => {
                      const isActive = activeTab === id;
                      return (
                        <motion.button
                          key={id}
                          type="button"
                          tabIndex={dockHidden ? -1 : 0}
                          whileTap={tapProps.whileTap}
                          transition={tapProps.transition}
                          onClick={() => {
                            if (id !== activeTab) {
                              void HapticManager.navTick();
                            }
                            onSelectTab(id);
                          }}
                          aria-current={isActive ? 'page' : undefined}
                          className={`relative flex min-h-[46px] min-w-0 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-full px-1 py-1 text-[11px] font-medium tracking-[0.01em] transition-colors duration-150 ${
                            isActive
                              ? 'text-[var(--text-primary)]'
                              : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                          }`}
                        >
                          {isActive && (
                            <motion.div
                              layoutId="bottom-dock-active-pill"
                              transition={pillTransition}
                              aria-hidden="true"
                              className="glass-lens pointer-events-none absolute inset-0 rounded-full"
                            />
                          )}
                          <Icon
                            className={`relative z-10 h-[18px] w-[18px] transition-colors ${
                              isActive ? 'text-[var(--accent-habit)]' : ''
                            }`}
                            strokeWidth={isActive ? 2 : 1.75}
                          />
                          <span className="relative z-10 truncate">{label}</span>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              </LayoutGroup>
            </motion.div>
          </nav>,
          document.body
        )
      : null;

  return (
    <div className="min-h-[100dvh] w-full bg-[var(--bg-frame)] text-[var(--text-primary)]">
      <div
        className={`relative mx-auto flex min-h-[100dvh] w-full origin-top flex-col bg-[var(--bg-canvas)] transition-[transform,border-radius] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] md:max-w-[430px] md:border-x md:border-[var(--glass-border)] ${
          scaleShell ? 'scale-[0.975] overflow-hidden rounded-[20px]' : ''
        }`}
      >
        {/* Zero-Cost Static Radial Gradient Backdrop (no GPU blur filter) */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-y-0 left-1/2 z-0 w-full -translate-x-1/2 overflow-hidden md:max-w-[430px]"
        >
          <div
            className="absolute -top-28 -left-28 h-[420px] w-[420px] rounded-full transition-opacity duration-1000"
            style={{
              opacity: weights.sage,
              background:
                'radial-gradient(circle, var(--bloom-sage) 0%, transparent 70%)',
            }}
          />
          <div
            className="absolute top-20 -right-28 h-[440px] w-[440px] rounded-full transition-opacity duration-1000"
            style={{
              opacity: weights.sky,
              background:
                'radial-gradient(circle, var(--bloom-sky) 0%, transparent 70%)',
            }}
          />
          <div
            className="absolute top-[48%] -left-24 h-[400px] w-[400px] rounded-full transition-opacity duration-1000"
            style={{
              opacity: weights.lavender,
              background:
                'radial-gradient(circle, var(--bloom-lavender) 0%, transparent 70%)',
            }}
          />
          <div
            className="absolute -bottom-24 -right-24 h-[400px] w-[400px] rounded-full transition-opacity duration-1000"
            style={{
              opacity: weights.sand,
              background:
                'radial-gradient(circle, var(--bloom-sand) 0%, transparent 70%)',
            }}
          />
        </div>

        <main className="relative z-10 flex-1 overflow-x-clip pt-[max(12px,env(safe-area-inset-top))] pb-32 pb-[calc(8rem+env(safe-area-inset-bottom))]">
          <div className="relative">
            {NAV_ITEMS.map(({ id }, idx) => {
              const isActive = activeTab === id;
              const offset = isActive ? 0 : idx < activeIndex ? -24 : 24;

              return (
                <motion.div
                  key={id}
                  initial={false}
                  aria-hidden={!isActive}
                  animate={{
                    x: isReduced || isOff ? 0 : offset,
                    opacity: isActive ? 1 : 0,
                  }}
                  transition={tabTransition}
                  style={{
                    position: isActive ? 'relative' : 'absolute',
                    top: isActive ? undefined : 0,
                    left: isActive ? undefined : 0,
                    right: isActive ? undefined : 0,
                    pointerEvents: isActive ? 'auto' : 'none',
                    visibility: isActive ? 'visible' : 'hidden',
                  }}
                >
                  {tabs[id]}
                </motion.div>
              );
            })}
          </div>
        </main>

        {overlay}
      </div>

      {dockPortal}
    </div>
  );
}
