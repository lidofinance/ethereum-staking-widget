import type { CrossStakingChainPositionToken } from 'modules/web3';
import { getTokenAddress } from 'config/networks/token-address';
import { TOKENS } from 'consts/tokens';

type HoldingToken = typeof TOKENS.steth | typeof TOKENS.wsteth;

/** a token the chain does not have counts as none; a failed read is unknown */
export const findHeldBalance = (
  tokens: readonly CrossStakingChainPositionToken[],
  chainId: number,
  token: HoldingToken,
) =>
  tokens.find((held) => held.chainId === chainId && held.token === token)
    ?.balance ?? (getTokenAddress(chainId, token) ? undefined : 0n);
