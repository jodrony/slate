import { useEffect, useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { HapticManager } from '../../services/haptics';

interface HoldToDeleteButtonProps {
  label?: string;
  holdingLabel?: string;
  holdDurationMs?: number;
  onConfirm: () => void;
}

export function HoldToDeleteButton({
  label = 'Hold to archive habit',
  holdingLabel = 'Keep holding to archive...',
  holdDurationMs = 900,
  onConfirm,
}: HoldToDeleteButtonProps) {
  const [progress, setProgress] = useState(0);
  const [holding, setHolding] = useState(false);
  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const confirmedRef = useRef(false);
  const progressRef = useRef(0);

  const stopHold = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (!confirmedRef.current && progressRef.current > 0.12) {
      void HapticManager.reject();
    }
    progressRef.current = 0;
    setHolding(false);
    setProgress(0);
  };

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const startHold = () => {
    if (confirmedRef.current) return;
    void HapticManager.holdTick();
    setHolding(true);
    startTimeRef.current = performance.now();

    let lastTickStep = 0;
    const tick = (now: number) => {
      const elapsed = now - startTimeRef.current;
      const ratio = Math.min(1, elapsed / holdDurationMs);
      progressRef.current = ratio;
      setProgress(ratio);

      const step = Math.floor(ratio * 4);
      if (step > lastTickStep && ratio < 1) {
        lastTickStep = step;
        void HapticManager.holdTick();
      }

      if (ratio >= 1) {
        confirmedRef.current = true;
        setHolding(false);
        rafRef.current = null;
        void HapticManager.confirmHeavy();
        onConfirm();
        return;
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  const ringSize = 20;
  const strokeWidth = 2.25;
  const radius = (ringSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - progress * circumference;

  return (
    <button
      type="button"
      onPointerDown={startHold}
      onPointerUp={stopHold}
      onPointerLeave={stopHold}
      onPointerCancel={stopHold}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
          e.preventDefault();
          startHold();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          stopHold();
        }
      }}
      aria-label={label}
      className="relative flex min-h-[48px] w-full cursor-pointer select-none items-center justify-center gap-2.5 overflow-hidden rounded-full border border-[var(--status-danger-border)] px-5 text-[14px] font-medium text-[var(--danger-surface-text)] backdrop-blur-md transition-transform duration-100 active:scale-[0.97]"
      style={{
        background: 'var(--danger-surface-bg)',
        boxShadow: 'var(--danger-surface-shadow)',
      }}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 bg-[var(--status-danger)]/20 transition-none"
        style={{ width: `${Math.round(progress * 100)}%` }}
      />

      <span className="relative flex items-center justify-center">
        {holding ? (
          <svg
            width={ringSize}
            height={ringSize}
            viewBox={`0 0 ${ringSize} ${ringSize}`}
            className="-rotate-90"
            aria-hidden="true"
          >
            <circle
              cx={ringSize / 2}
              cy={ringSize / 2}
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeOpacity={0.25}
              strokeWidth={strokeWidth}
            />
            <circle
              cx={ringSize / 2}
              cy={ringSize / 2}
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
            />
          </svg>
        ) : (
          <Trash2 className="h-4 w-4" strokeWidth={1.75} />
        )}
      </span>

      <span className="relative">
        {holding ? holdingLabel : label}
      </span>
    </button>
  );
}
