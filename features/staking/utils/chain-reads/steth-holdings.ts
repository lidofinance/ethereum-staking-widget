import type { Address } from 'viem';
import type { Config } from 'wagmi';

import { config } from 'config';
import { getTokenAddress } from 'config/networks/token-address';
import { isSupportedL2Chain } from 'consts/chains';
import { TOKENS } from 'consts/tokens';

import { readTokenBalance } from './chain-reads';
import {
  shareTotalsQuery,
  stethByWsteth,
  type ShareTotals,
} from './share-rate';

/** the chain whose stETH totals value wstETH: an L2's wstETH unwraps on the L1 */
export const holdingsRateChainId = (chainId: number) =>
  isSupportedL2Chain(chainId) ? config.defaultChain : chainId;

/** stETH plus wstETH at the stETH it unwraps to */
export const toStethHoldings = (
  steth: bigint,
  wsteth: bigint,
  totals: ShareTotals,
) => steth + stethByWsteth(totals, wsteth);

// a token the chain does not have counts as none
const readBalanceOrNone = (
  wagmiConfig: Config,
  token: typeof TOKENS.steth | typeof TOKENS.wsteth,
  chainId: number,
  account: Address,
) =>
  getTokenAddress(chainId, token)
    ? readTokenBalance(wagmiConfig, { token, chainId }, account)
    : Promise.resolve(0n);

/** an account's stETH holdings on a chain, wstETH counted as stETH */
export const readStethHoldings = async (
  wagmiConfig: Config,
  chainId: number,
  account: Address,
) => {
  const [steth, wsteth, totals] = await Promise.all([
    readBalanceOrNone(wagmiConfig, TOKENS.steth, chainId, account),
    readBalanceOrNone(wagmiConfig, TOKENS.wsteth, chainId, account),
    shareTotalsQuery(wagmiConfig, holdingsRateChainId(chainId)).queryFn(),
  ]);
  return toStethHoldings(steth, wsteth, totals);
};
