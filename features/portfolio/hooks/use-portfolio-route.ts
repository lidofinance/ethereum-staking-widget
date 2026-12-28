import { useCallback, useMemo } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';

import { PORTFOLIO_PATH } from 'consts/urls';

import {
  ACTIVITY_TAB,
  OVERVIEW_TAB,
  TOKEN_SEGMENT,
  parsePortfolioSlug,
  type PortfolioTab,
} from '../utils/route';

export { ACTIVITY_TAB, OVERVIEW_TAB, type PortfolioTab };

/** the segments after /portfolio */
export const usePortfolioSlug = () => {
  const { '*': splat } = useParams();
  return splat ? splat.split('/').filter(Boolean) : [];
};

// /portfolio, /portfolio/activity, /portfolio/token/{id}: the tab and the drawer live in the URL
export const usePortfolioRoute = () => {
  const navigate = useNavigate();
  const { search } = useLocation();
  // other paths are a 404 page, so they never get here
  const { tab, tokenId } = parsePortfolioSlug(usePortfolioSlug()) ?? {
    tab: OVERVIEW_TAB,
    tokenId: null,
  };

  // product params and the like stay in the URL while switching views
  const navigateToSlug = useCallback(
    (nextSlug: string[], shouldReplace = false) =>
      void navigate(
        {
          // token ids come from the API: encoded, so one stays one segment
          pathname: [PORTFOLIO_PATH, ...nextSlug.map(encodeURIComponent)].join(
            '/',
          ),
          search,
        },
        { replace: shouldReplace, preventScrollReset: true },
      ),
    [navigate, search],
  );

  return useMemo(
    () => ({
      tab,
      tokenId,
      openTab: (nextTab: PortfolioTab) =>
        navigateToSlug(nextTab === ACTIVITY_TAB ? [ACTIVITY_TAB] : []),
      openToken: (openedTokenId: string) =>
        navigateToSlug([TOKEN_SEGMENT, openedTokenId]),
      closeToken: () => navigateToSlug([]),
      // a link to a token the wallet does not hold leaves no history entry
      dropToken: () => navigateToSlug([], true),
    }),
    [tab, tokenId, navigateToSlug],
  );
};
