import { useCallback, useEffect, useState } from 'react';

import { useLocalStorage } from 'shared/hooks/use-local-storage';

const DAY_MS = 24 * 60 * 60 * 1000;

type UseBannerDismissalArgs = {
  /** the banner's part of the storage key */
  id: string;
  /** bump when the banner changes: an old dismissal does not hide the new one */
  version: number;
  days: number;
};

/**
 * Dismissed for some days, in this browser. Unknown (undefined) until
 * mounted: the server render cannot see the store
 */
export const useBannerDismissal = ({
  id,
  version,
  days,
}: UseBannerDismissalArgs) => {
  const [dismissedUntil, setDismissedUntil] = useLocalStorage(
    `lido-banner-dismissed-${id}-v${version}`,
    0,
  );
  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => setIsMounted(true), []);

  const dismiss = useCallback(
    () => setDismissedUntil(Date.now() + days * DAY_MS),
    [days, setDismissedUntil],
  );

  return {
    isDismissed: isMounted ? dismissedUntil > Date.now() : undefined,
    dismiss,
  };
};
