import { z } from 'zod';

import { isSupportedL2Chain } from 'consts/chains';
import { WETH_UNWRAP_GAS_LIMIT } from 'consts/tx';
import { TOKENS } from 'consts/tokens';
import { BALANCE_PADDING } from 'modules/web3';
import { MATOMO_TX_EVENTS_TYPES } from 'consts/matomo';
import {
  amountSchema,
  spendChecks,
  spendMaxAmount,
  validAmount,
} from 'shared/validation';
import { getTokenSymbol } from 'utils/get-token-symbol';
import { readFreshPublicQuery } from 'modules/web3';

import {
  readIsSmartAccount,
  readMaxTxCost,
  readSpendBalances,
  stakeLimitChecks,
  stakeLimitStatusQuery,
  NO_RATE,
  type SpendBalances,
  type StakeLimitInfo,
  isEthLike,
} from '../../../../utils';
import { isSameChain, routeContextKeyDeps } from '../shared';
import { readSubmitGasLimit } from './reads';
import { submitStake } from './submit';

import type { StakeRoute } from '../../types';

type StakeContext = SpendBalances & {
  stakeLimit: StakeLimitInfo;
  /** ETH cost of submit (plus the unwrap for WETH) */
  gasCost: bigint;
  /** AA / contract wallet on tokenIn's chain: no gas checks, full Max */
  isSmartAccount: boolean;
};

/** L1: ETH or WETH into stETH through Lido submit() */
export const stakeRoute: StakeRoute<StakeContext> = {
  id: 'stake',
  analytics: {
    start: MATOMO_TX_EVENTS_TYPES.stakingStart,
    finish: MATOMO_TX_EVENTS_TYPES.stakingFinish,
  },
  ui: { submitLabel: 'Stake' },

  matches: (pair) =>
    isSameChain(pair) &&
    !isSupportedL2Chain(pair.tokenIn.chainId) &&
    isEthLike(pair.tokenIn.token) &&
    pair.tokenOut.token === TOKENS.steth,

  // stETH is minted 1:1 for ETH: nothing to read
  publicRateQuery: () => NO_RATE,
  quote: (_rate, amount) => ({ amountOut: amount }),

  walletContextQuery: (deps) => ({
    contextQueryKeyDeps: routeContextKeyDeps(deps),
    queryFn: async () => {
      const { queryClient, wagmiConfig, tokenIn, account, isAA } = deps;
      const { chainId } = tokenIn;
      const [balances, stakeLimit, submitGasLimit, isSmartAccount] =
        await Promise.all([
          readSpendBalances(wagmiConfig, tokenIn, account),
          readFreshPublicQuery(
            queryClient,
            stakeLimitStatusQuery({ wagmiConfig, tokenIn }),
          ),
          readSubmitGasLimit(queryClient, wagmiConfig, chainId),
          readIsSmartAccount({
            queryClient,
            wagmiConfig,
            chainId,
            account,
            isAA,
          }),
        ]);
      const gasLimit =
        tokenIn.token === TOKENS.weth
          ? submitGasLimit + WETH_UNWRAP_GAS_LIMIT
          : submitGasLimit;
      const gasCost = await readMaxTxCost({
        queryClient,
        wagmiConfig,
        chainId,
        gasLimit,
        isAA,
      });
      return {
        ...balances,
        stakeLimit,
        gasCost,
        isSmartAccount,
      };
    },
  }),

  getMaxAmount: (context, { tokenIn }) =>
    spendMaxAmount({
      ...context,
      tokenIn,
      padding: BALANCE_PADDING,
      limit: context.stakeLimit.currentStakeLimit,
    }),

  getSchema: (context, { tokenIn }) => {
    const symbol = getTokenSymbol(tokenIn.token);
    return z.object({
      amount: amountSchema(
        validAmount(symbol),
        ...stakeLimitChecks(context.stakeLimit, { tokenIn }),
        spendChecks({ ...context, tokenIn }),
      ),
    });
  },

  submit: submitStake,
};
