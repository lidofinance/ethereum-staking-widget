import { useEffect } from 'react';
import { useRouter } from 'next/router';

import { resolveLegacyRoute } from './legacy-routes';

type LegacyRedirectProps = {
  /** the old page's path, e.g. "/withdrawals/claim" */
  from: string;
};

/** sends an old URL to its page now, in place: Back skips the old one */
export const LegacyRedirect = ({ from }: LegacyRedirectProps) => {
  const router = useRouter();
  const { isReady } = router;

  useEffect(() => {
    if (!isReady) return;
    // the catch-all's own param is no query of the old page
    const { slug: _, ...query } = router.query;
    const target = resolveLegacyRoute(from, query);
    if (!target) return;
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(target.query)) {
      for (const item of [value].flat()) search.append(key, item);
    }
    const searchString = search.toString();
    const queryString = searchString ? '?' + searchString : '';
    // old in-page anchors (#lidoEngagingRisks…) are read by the new page
    void router.replace(target.path + queryString + window.location.hash);
  }, [isReady, from, router]);

  return null;
};
