/**
 * Rest timer driven by an end timestamp (not a decrementing counter), so it
 * stays accurate if the JS thread is busy or the app is briefly backgrounded.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { restDoneFeedback } from './feedback';

export interface RestTimer {
  /** Seconds remaining, or null when no timer is running. */
  remaining: number | null;
  /** Length of the current rest, for progress display. */
  total: number;
  start: (seconds: number) => void;
  adjust: (deltaSeconds: number) => void;
  stop: () => void;
}

export function useRestTimer(): RestTimer {
  const [endAt, setEndAt] = useState<number | null>(null);
  const [total, setTotal] = useState(0);
  const [remaining, setRemaining] = useState<number | null>(null);
  const firedRef = useRef(false);

  useEffect(() => {
    if (endAt === null) return;
    const tick = () => {
      const left = Math.ceil((endAt - Date.now()) / 1000);
      if (left <= 0) {
        if (!firedRef.current) {
          firedRef.current = true;
          restDoneFeedback();
        }
        setRemaining(0);
        // Leave "Rest over" visible briefly, then hide.
        if (left <= -3) setEndAt(null);
      } else {
        setRemaining(left);
      }
    };
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [endAt]);

  const start = useCallback((seconds: number) => {
    if (seconds <= 0) return;
    firedRef.current = false;
    setTotal(seconds);
    setRemaining(seconds);
    setEndAt(Date.now() + seconds * 1000);
  }, []);

  const adjust = useCallback((delta: number) => {
    setEndAt((e) => (e === null ? e : Math.max(Date.now() + 1000, e + delta * 1000)));
    setTotal((t) => Math.max(1, t + delta));
  }, []);

  const stop = useCallback(() => setEndAt(null), []);

  // `remaining` is only meaningful while a timer is running.
  return { remaining: endAt === null ? null : remaining, total, start, adjust, stop };
}
