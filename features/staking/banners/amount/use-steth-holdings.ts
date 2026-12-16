import { useQuery } from '@tanstack/react-query';
import { useConfig } from 'wagmi';

import { useCrossStakingChainPosition, useDappStatus } from 'modules/web3';
import { publicQueryOptions } from 'modules/query';
import { TOKENS } from 'consts/tokens';

import { getL1ChainOf, shareTotalsQuery, toStethHoldings } from '../../utils';
import { findHeldBalance } from './held-balance';

/**
 * The wallet's stETH holdings on the dapp chain, wstETH counted as stETH
 * (`readStethHoldings`, live), from the balances the position already
 * reads on the same page. Undefined until read
 */
export const useStethHoldings = (): bigint | undefined => {
  const wagmiConfig = useConfig();
  const { chainId } = useDappStatus();
  const { data: position } = useCrossStakingChainPosition({
    tokenList: 'lido',
  });
  const { data: totals } = useQuery(
    publicQueryOptions(shareTotalsQuery(wagmiConfig, getL1ChainOf(chainId))),
  );

  if (!position || !totals) return undefined;
  const steth = findHeldBalance(position.tokens, chainId, TOKENS.steth);
  const wsteth = findHeldBalance(position.tokens, chainId, TOKENS.wsteth);
  return steth === undefined || wsteth === undefined
    ? undefined
    : toStethHoldings(steth, wsteth, totals);
};
