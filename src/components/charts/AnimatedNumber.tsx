import { useEffect, useRef, useState } from 'react';
import { useSlateMotion } from '../../utils/motionPresets';

interface AnimatedNumberProps {
  value: number;
  suffix?: string;
  durationMs?: number;
  resetTrigger?: string | number;
}

export function AnimatedNumber({
  value,
  suffix = '',
  durationMs = 240,
  resetTrigger,
}: AnimatedNumberProps) {
  const { isOff, isReduced } = useSlateMotion();
  const [displayValue, setDisplayValue] = useState(value);
  const currentRef = useRef(value);
  const prevResetRef = useRef<string | number | undefined>(resetTrigger);

  useEffect(() => {
    const resetChanged =
      resetTrigger !== undefined && prevResetRef.current !== resetTrigger;
    prevResetRef.current = resetTrigger;

    if (isOff) {
      currentRef.current = value;
      return;
    }

    const startValue = resetChanged ? 0 : currentRef.current;
    if (startValue === value && !resetChanged) return;

    const effectiveDuration = isReduced ? Math.min(durationMs, 140) : durationMs;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / effectiveDuration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const interpolated = Math.round(
        startValue + (value - startValue) * eased
      );
      currentRef.current = interpolated;
      setDisplayValue(interpolated);

      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        currentRef.current = value;
        setDisplayValue(value);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, durationMs, resetTrigger, isOff, isReduced]);

  return (
    <>
      {isOff ? value : displayValue}
      {suffix}
    </>
  );
}
