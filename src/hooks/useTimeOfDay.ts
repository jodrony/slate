import { useEffect, useState } from 'react';

export type TimeOfDayPeriod = 'morning' | 'afternoon' | 'evening' | 'night';

export function getTimeOfDayInfo(now: Date = new Date()): {
  period: TimeOfDayPeriod;
  greeting: string;
} {
  const hour = now.getHours();
  if (hour >= 5 && hour < 12) {
    return { period: 'morning', greeting: 'Good morning' };
  }
  if (hour >= 12 && hour < 17) {
    return { period: 'afternoon', greeting: 'Good afternoon' };
  }
  if (hour >= 17 && hour < 21) {
    return { period: 'evening', greeting: 'Good evening' };
  }
  return { period: 'night', greeting: 'Good night' };
}

export function useTimeOfDay() {
  const [info, setInfo] = useState(() => getTimeOfDayInfo());

  useEffect(() => {
    const refresh = () => setInfo(getTimeOfDayInfo());
    const intervalId = window.setInterval(refresh, 60_000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);

  return info;
}
