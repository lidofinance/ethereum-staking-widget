import { useQuery } from '@tanstack/react-query';
import invariant from 'tiny-invariant';
import { STRATEGY_IMMUTABLE } from 'consts/react-query-strategies';

// false without a published list: the self-hosted one is pinned
export const useIsGhAvailable = (list: string | undefined) => {
  const { data: isGithubAvailable = true } = useQuery({
    queryKey: ['dex-token-list-availability', list],
    enabled: !!list,
    ...STRATEGY_IMMUTABLE,
    placeholderData: true,
    queryFn: () => {
      invariant(list, 'token list availability query needs a list url');
      return fetch(list, { method: 'HEAD' })
        .then((res) => res.ok)
        .catch(() => false);
    },
  });

  return !!list && isGithubAvailable;
};
