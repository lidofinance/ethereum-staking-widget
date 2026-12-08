import { useCallback } from 'react';
import { useRouter } from 'next/router';

import { config } from 'config';
import { useKeptQuery } from 'shared/hooks/use-kept-query';
import { usePrefixedPush } from 'shared/hooks/use-prefixed-history';

import type { StakePath } from './stake-path';
import { useStakePath } from './stake-path-context';

/**
 * Opens another /stake page with the params links keep; a no-op for the
 * open one. Not shallow: the page reads its path from its props
 */
export const useStakeNavigate = () => {
  const router = useRouter();
  const prefixedPush = usePrefixedPush();
  const query = useKeptQuery();
  const currentPath = useStakePath();

  return useCallback(
    (path: StakePath) => {
      if (path === currentPath) return;
      const options = { scroll: false };
      if (config.ipfsMode) {
        void prefixedPush(path, query, undefined, options);
        return;
      }
      void router.push({ pathname: path, query }, undefined, options);
    },
    [router, prefixedPush, query, currentPath],
  );
};
