import { useEffect, useState } from 'react';

/**
 * Returns `false` on the very first render frame so initial positions
 * paint without CSS transition blinks, then `true` immediately after first paint.
 */
export function useFirstPaintReady(): boolean {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      setReady(true);
    });
    return () => cancelAnimationFrame(id);
  }, []);

  return ready;
}
