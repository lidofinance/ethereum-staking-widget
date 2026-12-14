import { useQuery } from '@tanstack/react-query';
import { useConfig } from 'wagmi';

import {
  publicQueryOptions,
  useCrossStakingChainPosition,
  useDappStatus,
  type CrossStakingChainPositionToken,
} from 'modules/web3';
import { getTokenAddress } from 'config/networks/token-address';
import { TOKENS } from 'consts/tokens';

import {
  holdingsRateChainId,
  shareTotalsQuery,
  toStethHoldings,
} from '../../utils';

type HoldingToken = typeof TOKENS.steth | typeof TOKENS.wsteth;

// a token the chain does not have counts as none; a failed read is unknown
const balanceOn = (
  tokens: readonly CrossStakingChainPositionToken[],
  chainId: number,
  token: HoldingToken,
) =>
  tokens.find((held) => held.chainId === chainId && held.token === token)
    ?.balance ?? (getTokenAddress(chainId, token) ? undefined : 0n);

/**
 * The wallet's stETH holdings on the dapp chain, wstETH counted as stETH
 * (`readStethHoldings`, live), from the balances the position already
 * reads on the same page. Undefined until read
 */
export const useStethHoldings = (): bigint | undefined => {
  const wagmiConfig = useConfig();
  const { chainId } = useDappStatus();
  // the wrappable list keeps an L2's stETH, which the staked list drops
  const { data: position } = useCrossStakingChainPosition({
    tokenList: 'wrappable',
  });
  const { data: totals } = useQuery(
    publicQueryOptions(
      shareTotalsQuery(wagmiConfig, holdingsRateChainId(chainId)),
    ),
  );

  if (!position || !totals) return undefined;
  const steth = balanceOn(position.tokens, chainId, TOKENS.steth);
  const wsteth = balanceOn(position.tokens, chainId, TOKENS.wsteth);
  return steth === undefined || wsteth === undefined
    ? undefined
    : toStethHoldings(steth, wsteth, totals);
};
