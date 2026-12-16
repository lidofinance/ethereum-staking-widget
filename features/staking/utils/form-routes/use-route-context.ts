import { skipToken, useQuery } from '@tanstack/react-query';

import { stakingKeys } from 'features/staking/query-keys';

import type { FormRouting } from './routing';
import type { FormRoute, FormRouteSpec } from './types';

/** reads nothing without a route or an account */
export const useRouteContext = <S extends FormRouteSpec>(
  routing: FormRouting<S>,
  route: FormRoute<S> | null,
  pair: S['pair'],
) => {
  const options = route ? routing.walletContextQueryOptions(route, pair) : null;
  const context = useQuery({
    ...options,
    queryKey: options?.queryKey ?? stakingKeys.route.context.all,
    queryFn: options?.queryFn ?? skipToken,
  });

  const { data } = context;
  const maxAmount =
    route && options && data !== undefined
      ? route.getMaxAmount(data, pair)
      : undefined;

  return { context, maxAmount };
};
