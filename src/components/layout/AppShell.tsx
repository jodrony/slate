import { type ReactNode } from 'react';
import {
  CalendarCheck,
  CalendarDays,
  History,
  Settings,
} from 'lucide-react';
import { useSettingsContext } from '../../context/settingsStore';
import { useFirstPaintReady } from '../../hooks/useFirstPaintReady';
import { useTimeOfDay, type TimeOfDayPeriod } from '../../hooks/useTimeOfDay';
import { useViewportState } from '../../hooks/useViewportAndModal';
import { HapticManager } from '../../services/haptics';

export type NavTab = 'today' | 'week' | 'history' | 'settings';

interface AppShellProps {
  activeTab: NavTab;
  tabAnimClass?: string;
  onSelectTab: (tab: NavTab) => void;
  children: ReactNode;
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
  tabAnimClass = '',
  onSelectTab,
  children,
}: AppShellProps) {
  const { period } = useTimeOfDay();
  const { settings } = useSettingsContext();
  const { modalOpen, dockHidden } = useViewportState();
  const transitionsReady = useFirstPaintReady();

  const weights = BLOOM_WEIGHTS[period];
  const activeIndex = Math.max(
    0,
    NAV_ITEMS.findIndex((item) => item.id === activeTab)
  );

  const isFluid = (settings.motionMode ?? 'fluid') === 'fluid';
  const scaleShell = modalOpen && isFluid;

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

        <main className="relative z-10 flex-1 pt-[max(12px,env(safe-area-inset-top))] pb-32 pb-[calc(8rem+env(safe-area-inset-bottom))]">
          <div key={activeTab} className={tabAnimClass}>
            {children}
          </div>
        </main>
      </div>

      {/* Floating Clear Refractive Liquid Glass Bottom Tab Dock */}
      <nav
        aria-label="Primary navigation"
        aria-hidden={dockHidden}
        className={`fixed bottom-0 left-1/2 z-40 w-[calc(100%-24px)] max-w-[406px] -translate-x-1/2 pt-8 pb-[calc(0.875rem+env(safe-area-inset-bottom))] ${
          transitionsReady ? 'transition-all duration-150 ease-out' : ''
        } ${
          dockHidden
            ? 'pointer-events-none translate-y-6 opacity-0'
            : 'pointer-events-none translate-y-0 opacity-100'
        }`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 bottom-0 -z-10 mx-auto h-32 w-full md:max-w-[430px]"
          style={{
            background:
              'linear-gradient(to top, var(--bg-canvas) 0%, var(--bg-canvas) 18%, transparent 100%)',
          }}
        />

        <div
          className={`glass-lens relative rounded-full p-1.5 ${
            dockHidden ? 'pointer-events-none' : 'pointer-events-auto'
          }`}
        >
          {/* Gliding Liquid Glass Active Pill (no transition on first paint) */}
          <span
            aria-hidden="true"
            className={`glass-lens pointer-events-none absolute top-1.5 bottom-1.5 left-1.5 w-[calc((100%-12px)/4)] rounded-full ${
              transitionsReady
                ? 'transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]'
                : ''
            }`}
            style={{
              transform: `translateX(${activeIndex * 100}%)`,
            }}
          />

          <div className="relative z-10 grid grid-cols-4 items-center">
            {NAV_ITEMS.map(({ id, label, Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  tabIndex={dockHidden ? -1 : 0}
                  onClick={() => {
                    if (id !== activeTab) {
                      void HapticManager.navTick();
                    }
                    onSelectTab(id);
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex min-h-[46px] min-w-0 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-full px-1 py-1 text-[11px] font-medium tracking-[0.01em] transition-colors duration-150 active:scale-[0.96] ${
                    isActive
                      ? 'text-[var(--text-primary)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                  }`}
                >
                  <Icon
                    className={`h-[18px] w-[18px] transition-colors ${
                      isActive ? 'text-[var(--accent-habit)]' : ''
                    }`}
                    strokeWidth={isActive ? 2 : 1.75}
                  />
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>
    </div>
  );
}
