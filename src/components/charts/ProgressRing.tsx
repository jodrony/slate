interface ProgressRingProps {
  percentage: number;
  strokeColor: string;
  size?: number;
  strokeWidth?: number;
  hasData?: boolean;
}

export function ProgressRing({
  percentage,
  strokeColor,
  size = 52,
  strokeWidth = 5,
  hasData = true,
}: ProgressRingProps) {
  const clamped = Math.min(100, Math.max(0, percentage));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = hasData
    ? circumference - (clamped / 100) * circumference
    : circumference;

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
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-[stroke-dashoffset] duration-200 ease-out"
        />
      )}
    </svg>
  );
}
