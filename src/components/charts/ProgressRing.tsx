import { motion } from 'motion/react';
import { useSlateMotion } from '../../utils/motionPresets';

interface ProgressRingProps {
  percentage: number;
  strokeColor: string;
  size?: number;
  strokeWidth?: number;
  hasData?: boolean;
  resetTrigger?: string | number;
}

export function ProgressRing({
  percentage,
  strokeColor,
  size = 52,
  strokeWidth = 5,
  hasData = true,
  resetTrigger,
}: ProgressRingProps) {
  const { isOff, isReduced } = useSlateMotion();
  const clamped = Math.min(100, Math.max(0, percentage));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = hasData
    ? circumference - (clamped / 100) * circumference
    : circumference;

  const sweepTransition = isOff
    ? { duration: 0 }
    : isReduced
      ? { duration: 0.14, ease: [0.22, 1, 0.36, 1] as const }
      : { duration: 0.26, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="-rotate-90 shrink-0"
      aria-hidden="true"
    >
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="var(--glass-track)"
        strokeWidth={strokeWidth}
      />
      {hasData && clamped > 0 && (
        <motion.circle
          key={resetTrigger ?? 'static'}
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={
            resetTrigger !== undefined && !isOff
              ? { strokeDashoffset: circumference }
              : false
          }
          animate={{ strokeDashoffset: dashOffset }}
          transition={sweepTransition}
        />
      )}
    </svg>
  );
}
