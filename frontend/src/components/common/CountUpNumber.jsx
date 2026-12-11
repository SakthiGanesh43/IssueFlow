import { useEffect, useRef, useState } from 'react';

export function CountUpNumber({ value = 0, suffix = '', duration = 550 }) {
  const numericTarget = Number.isFinite(Number(value)) ? Math.max(0, Number(value)) : 0;
  const [displayValue, setDisplayValue] = useState(numericTarget);
  const prevTargetRef = useRef(null);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || numericTarget === 0) {
      prevTargetRef.current = numericTarget;
      setDisplayValue(numericTarget);
      return undefined;
    }

    // Do not replay if the numeric value hasn't changed across unrelated renders
    if (prevTargetRef.current === numericTarget) {
      return undefined;
    }

    const startVal = prevTargetRef.current === null ? 0 : prevTargetRef.current;
    prevTargetRef.current = numericTarget;

    let rafId = null;
    const startTime = performance.now();

    const step = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      // easeOutCubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(startVal + (numericTarget - startVal) * eased);
      setDisplayValue(current);
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [numericTarget, duration]);

  return (
    <>
      {displayValue.toLocaleString()}
      {suffix}
    </>
  );
}
