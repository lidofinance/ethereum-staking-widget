import { useMemo } from 'react';
import { skipToken, useQuery } from '@tanstack/react-query';

import { stakingKeys } from 'features/staking/query-keys';

import type { FormRouting } from './routing';
import type { FormRoute, FormRouteSpec } from './types';

type UsePublicStatusArgs<S extends FormRouteSpec> = {
  routing: FormRouting<S>;
  route: FormRoute<S> | null;
  pair: S['pair'];
};

/** the route's public status: its facts */
export const usePublicStatus = <S extends FormRouteSpec>({
  routing,
  route,
  pair,
}: UsePublicStatusArgs<S>) => {
  const options = route ? routing.publicStatusQueryOptions(route, pair) : null;
  const { data: status } = useQuery({
    ...options,
    queryKey: options?.queryKey ?? stakingKeys.route.noStatus(),
    queryFn: options?.queryFn ?? skipToken,
  });

  // a disabled query keeps its last data: a blocked route has no status
  const isEnabled = !!options?.enabled;
  const publicInfo = useMemo(
    () =>
      route && isEnabled && status !== undefined
        ? route.getPublicInfo?.(status)
        : undefined,
    [route, isEnabled, status],
  );
  return { publicInfo };
};
