import { useMemo } from 'react';
import { useSearchParams } from 'react-router';

import { useProductQuery } from 'config/external-config/use-products-url-state';
import { getSingleQueryParam } from 'utils/get-single-query-param';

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
  const [searchParams] = useSearchParams();
  const productQuery = useProductQuery();
  // callers pass a fresh object every render: memoized by its content
  const queryKey = JSON.stringify(query ?? {});

  return useMemo(() => {
    const extraQuery: Record<string, string> = JSON.parse(queryKey);
    // a repeated key is not kept
    for (const key of KEPT_QUERY_KEYS) {
      const value = getSingleQueryParam(searchParams, key);
      if (value) extraQuery[key] = value;
    }
    // from the products state, so they survive a navigation that lost them
    Object.assign(extraQuery, productQuery);
    return extraQuery;
  }, [queryKey, searchParams, productQuery]);
};
