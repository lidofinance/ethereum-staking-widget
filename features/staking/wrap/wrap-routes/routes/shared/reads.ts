import { encodeFunctionData } from 'viem';
import { rebasableL2StethAbi } from '@lidofinance/lido-ethereum-sdk/l2';

import { config } from 'config';
import { TOKENS } from 'consts/tokens';
import { ESTIMATE_AMOUNT, type FeeEstimateTx } from 'modules/web3';
import { stakingKeys } from 'features/staking/query-keys';

import {
  getClient,
  getTokenAddressOrThrow,
  readTokenBalance,
  type ShareTotals,
} from '../../../../utils';
import { getWrapTokenOut } from '../../tokens';

import type { Config } from 'wagmi';
import type { PublicQuery } from 'modules/query';
import type { WrapWalletDeps } from '../../types';

/**
 * Bridged stETH's rate on an L2 as share totals (`tokens = shares * rate /
 * 10^decimals`). Read from the stETH contract, which the RPC proxy allows:
 * the tokens of 10^decimals shares are the rate itself
 */
export const l2ShareTotalsQuery = (
  wagmiConfig: Config,
  chainId: number,
): PublicQuery<ShareTotals> => ({
  queryKey: stakingKeys.shares.l2Totals({ chainId }),
  queryFn: async () => {
    const client = getClient(wagmiConfig, chainId);
    const steth = {
      address: getTokenAddressOrThrow(chainId, TOKENS.steth),
      abi: rebasableL2StethAbi,
    } as const;
    const decimals = await client.readContract({
      ...steth,
      functionName: 'TOKEN_RATE_ORACLE_DECIMALS',
    });
    const one = 10n ** BigInt(decimals);
    const rate = await client.readContract({
      ...steth,
      functionName: 'getTokensByShares',
      args: [one],
    });
    if (rate <= 0n) throw new Error('Invalid L2 token rate');
    return { totalShares: one, totalEther: rate };
  },
});

/** the user's balance of what converting tokenIn gives */
export const readBalanceOut = ({
  wagmiConfig,
  tokenIn,
  account,
}: WrapWalletDeps) =>
  readTokenBalance(wagmiConfig, getWrapTokenOut(tokenIn), account);

/** an L2 conversion as the L1 data fee prices it: its calldata, any sender */
export const l2StethEstimateTx = (
  chainId: number,
  functionName: 'wrap' | 'unwrap',
): FeeEstimateTx => ({
  account: config.ESTIMATE_ACCOUNT,
  to: getTokenAddressOrThrow(chainId, TOKENS.steth),
  data: encodeFunctionData({
    abi: rebasableL2StethAbi,
    functionName,
    args: [ESTIMATE_AMOUNT],
  }),
});
