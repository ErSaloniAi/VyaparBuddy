import { useState, useEffect } from 'react';

export function useCountUp(targetValue, duration = 800) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    // Respect prefers-reduced-motion
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setCount(targetValue);
      return;
    }

    let startTimestamp = null;
    const endValue = typeof targetValue === 'number' ? targetValue : parseFloat(targetValue) || 0;
    
    if (endValue === 0) {
      setCount(0);
      return;
    }

    const step = (timestamp) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      // Ease-out quad
      const easedProgress = progress * (2 - progress);
      setCount(Math.round(easedProgress * endValue));

      if (progress < 1) {
        window.requestAnimationFrame(step);
      }
    };

    window.requestAnimationFrame(step);
  }, [targetValue, duration]);

  return count;
}
