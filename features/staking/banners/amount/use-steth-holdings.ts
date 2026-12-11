import { useQuery } from '@tanstack/react-query';
import { useConfig } from 'wagmi';

import { useDappStatus, useStethBalance, useWstethBalance } from 'modules/web3';
import { publicQueryOptions } from 'modules/web3';

import {
  holdingsRateChainId,
  shareTotalsQuery,
  toStethHoldings,
} from '../../utils';

/**
 * The wallet's stETH holdings on the dapp chain, wstETH counted as stETH
 * (`readStethHoldings`, live); a token the chain does not have counts as
 * none. Undefined until read
 */
export const useStethHoldings = (): bigint | undefined => {
  const wagmiConfig = useConfig();
  const { chainId } = useDappStatus();
  const steth = useStethBalance();
  const wsteth = useWstethBalance();
  const { data: totals } = useQuery(
    publicQueryOptions(
      shareTotalsQuery(wagmiConfig, holdingsRateChainId(chainId)),
    ),
  );

  const stethPart = steth.tokenAddress ? steth.data : 0n;
  const wstethPart = wsteth.tokenAddress ? wsteth.data : 0n;
  return stethPart === undefined || wstethPart === undefined || !totals
    ? undefined
    : toStethHoldings(stethPart, wstethPart, totals);
};
