import { useMediaQuery } from 'shared/hooks';

export const usePrefersReducedMotion = () =>
  useMediaQuery('(prefers-reduced-motion: reduce)');
