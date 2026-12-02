import { useMemo } from 'react';
import { useRouter } from 'next/router';

import { useProductQuery } from 'config/external-config/use-products-url-state';

const KEPT_QUERY_KEYS = [
  'ref',
  'embed',
  'app',
  'theme',
  'forceAllowance',
] as const;

/**
 * A navigation's query: `query`, the kept URL params and the product params;
 * for links and programmatic navigation alike
 */
export const useKeptQuery = (query?: Record<string, string>) => {
  const router = useRouter();
  const productQuery = useProductQuery();
  // callers pass a fresh object every render: memoized by its content
  const queryKey = JSON.stringify(query ?? {});

  return useMemo(() => {
    const extraQuery: Record<string, string> = JSON.parse(queryKey);
    // does not support duplicates ?ref=01234&ref=56789
    for (const key of KEPT_QUERY_KEYS) {
      const value = router.query[key];
      if (value && typeof value === 'string') extraQuery[key] = value;
    }
    // from the products state, so they survive a navigation that lost them
    Object.assign(extraQuery, productQuery);
    return extraQuery;
  }, [queryKey, router.query, productQuery]);
};
