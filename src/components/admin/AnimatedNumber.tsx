'use client';

/**
 * src/components/admin/AnimatedNumber.tsx
 * Număr care "urcă" la încărcare și la schimbarea perioadei. Respectă prefers-reduced-motion.
 */
import { useEffect, useRef, useState } from 'react';

export default function AnimatedNumber({
  value,
  decimals = 2,
  duration = 700,
}: {
  value: number;
  decimals?: number;
  duration?: number;
}) {
  const [shown, setShown] = useState(value);
  const current = useRef(value);
  const mounted = useRef(false);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start = mounted.current ? current.current : 0;
    mounted.current = true;
    if (reduce || start === value) {
      current.current = value;
      setShown(value);
      return;
    }
    const t0 = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / duration);
      const eased = 1 - Math.pow(1 - k, 3);
      current.current = start + (value - start) * eased;
      setShown(current.current);
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);

  return (
    <span className="tabular-nums" suppressHydrationWarning>
      {shown.toLocaleString('ro-RO', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })}
    </span>
  );
}