import { useCallback, useSyncExternalStore } from 'react';

import { MOBILE_QUERY } from 'styles/constants';

/**
 * Whether a media query matches, live. The server render assumes it does
 * not; the client corrects it on hydration
 */
export const useMediaQuery = (query: string) => {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const media = window.matchMedia(query);
      media.addEventListener('change', onChange);
      return () => media.removeEventListener('change', onChange);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
};

/** the v2 design's phone layout (`MOBILE_QUERY`) */
export const useIsMobile = () => useMediaQuery(MOBILE_QUERY);
