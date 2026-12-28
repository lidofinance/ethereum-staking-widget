import { skipToken, useQuery } from '@tanstack/react-query';

import { STRATEGY_IMMUTABLE } from 'modules/query';
import { dexesKeys } from 'modules/dexes/query-keys';

// false without a published list: the self-hosted one is pinned
export const useIsGhAvailable = (list: string | undefined) => {
  const { data: isGithubAvailable = true } = useQuery({
    queryKey: list
      ? dexesKeys.cowswap.tokenListAvailability({ url: list })
      : dexesKeys.cowswap.tokenListAvailability.all,
    ...STRATEGY_IMMUTABLE,
    placeholderData: true,
    queryFn: list
      ? () =>
          fetch(list, { method: 'HEAD' })
            .then((res) => res.ok)
            .catch(() => false)
      : skipToken,
  });

  return !!list && isGithubAvailable;
};
