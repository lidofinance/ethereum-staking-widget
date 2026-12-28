import { getTokenAddress } from 'config/networks/token-address';
import { TOKENS } from 'consts/tokens';

import { getL1ChainOf, readTokenBalance } from './chain-reads';
import {
  shareTotalsQuery,
  stethByWsteth,
  type ShareTotals,
} from './share-rate';

import type { Address } from 'viem';
import type { Config } from 'wagmi';
import type { CrossStakingChainPositionToken } from 'modules/web3';

type HoldingToken = typeof TOKENS.steth | typeof TOKENS.wsteth;

/** stETH plus wstETH at the stETH it unwraps to */
export const toStethHoldings = (
  steth: bigint,
  wsteth: bigint,
  totals: ShareTotals,
) => steth + stethByWsteth(totals, wsteth);

// a token the chain does not have counts as none
const readBalanceOrNone = (
  wagmiConfig: Config,
  token: HoldingToken,
  chainId: number,
  account: Address,
) =>
  getTokenAddress(chainId, token)
    ? readTokenBalance(wagmiConfig, { token, chainId }, account)
    : Promise.resolve(0n);

/**
 * a balance among those already read; a token the chain does not have counts
 * as none, one it has but no balance came for is unknown
 */
export const findHeldBalance = (
  tokens: readonly CrossStakingChainPositionToken[],
  chainId: number,
  token: HoldingToken,
) =>
  tokens.find((held) => held.chainId === chainId && held.token === token)
    ?.balance ?? (getTokenAddress(chainId, token) ? undefined : 0n);

/** an account's stETH holdings on a chain, wstETH counted as stETH */
export const readStethHoldings = async (
  wagmiConfig: Config,
  chainId: number,
  account: Address,
) => {
  const [steth, wsteth, totals] = await Promise.all([
    readBalanceOrNone(wagmiConfig, TOKENS.steth, chainId, account),
    readBalanceOrNone(wagmiConfig, TOKENS.wsteth, chainId, account),
    shareTotalsQuery(wagmiConfig, getL1ChainOf(chainId)).queryFn(),
  ]);
  return toStethHoldings(steth, wsteth, totals);
};
