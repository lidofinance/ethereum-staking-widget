import { useEffect, useState } from 'react';

const DEFAULT_TIMEOUT_MS = 400;

/**
 * `true` once every loading flag settles, or after `timeoutMs` at the
 * latest. Latches: stays shown if a flag flips back to loading.
 */
export const useDelayedShow = (
  loadings: readonly boolean[],
  timeoutMs = DEFAULT_TIMEOUT_MS,
) => {
  const isLoading = loadings.some(Boolean);
  const [isShown, setIsShown] = useState(!isLoading);

  useEffect(() => {
    if (isShown) return;

    if (!isLoading) {
      setIsShown(true);
      return;
    }

    const timer = setTimeout(() => setIsShown(true), timeoutMs);
    return () => clearTimeout(timer);
  }, [isShown, isLoading, timeoutMs]);

  return isShown;
};
