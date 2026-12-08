import { useCallback } from 'react';
import { useRouter } from 'next/router';

import { config } from 'config';
import { useKeptQuery } from 'shared/hooks/use-kept-query';
import { usePrefixedPush } from 'shared/hooks/use-prefixed-history';

// Navigation from code with the same rules as LocalLink (kept query, IPFS hash routing)
export const useLocalNavigate = () => {
  const router = useRouter();
  const prefixedPush = usePrefixedPush();
  const keptQuery = useKeptQuery();

  return useCallback(
    (href: string, options?: { scroll?: boolean }) => {
      if (config.ipfsMode) {
        return prefixedPush(href, keptQuery, undefined, options);
      }
      return router.push(
        { pathname: href, query: keptQuery },
        undefined,
        options,
      );
    },
    [router, prefixedPush, keptQuery],
  );
};
