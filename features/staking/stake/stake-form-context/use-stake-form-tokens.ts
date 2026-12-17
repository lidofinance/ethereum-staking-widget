import { useCallback, useMemo } from 'react';

import { isTokenInRoutable } from './token-in';
import { useStakingTokenOutList } from './use-staking-token-out-list';

import type { FormTokens } from 'shared/hook-form';
import type { TokenOnChain } from 'utils/token-on-chain';

/**
 * What the stake form takes in: ETH and WETH that some route stakes. The
 * page spans wrap-only L2s too, where it takes none
 */
export const useStakeFormTokens = (): FormTokens => {
  const tokensOut = useStakingTokenOutList();
  const filter = useCallback(
    (token: TokenOnChain) => isTokenInRoutable(token, tokensOut),
    [tokensOut],
  );
  return useMemo(() => ({ tokenList: 'stakable', filter }), [filter]);
};
