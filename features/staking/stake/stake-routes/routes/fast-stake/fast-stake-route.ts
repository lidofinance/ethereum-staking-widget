import { z } from 'zod';

import { isSupportedL2StakingChain } from 'consts/chains';
import { TOKENS } from 'consts/tokens';
import {
  LIDO_L2_FAST_STAKE_ETH_GAS_LIMIT_FALLBACK,
  LIDO_L2_FAST_STAKE_WETH_GAS_LIMIT_FALLBACK,
  LIDO_L2_WETH_APPROVE_GAS_LIMIT_FALLBACK,
  calcFastStakeWstethByEth,
} from 'modules/l2-staking';
import { BALANCE_PADDING_L2, getPrettyChainName } from 'modules/web3';
import {
  MATOMO_INPUT_EVENTS_TYPES,
  MATOMO_TX_EVENTS_TYPES,
} from 'consts/matomo';

import {
  amountSchema,
  atMostWith,
  available,
  errorTexts,
  isEthLike,
  readIsSmartAccount,
  readMaxTxCost,
  readSpendBalances,
  spendChecks,
  spendMaxAmount,
  tokenSymbol,
  validAmount,
  type SpendBalances,
} from '../../../../utils';
import type { L2StakeState, StakeRoute } from '../../types';
import { isSameChain, routeContextKeyDeps } from '../shared';

import {
  fastStakeEstimateTx,
  fastStakeRateQuery,
  readFastStakeLiquidity,
  readWethAllowance,
  type FastStakeRate,
} from './reads';
import { submitFastStake } from './submit';

type FastStakeContext = SpendBalances &
  L2StakeState & {
    /** pool wstETH */
    wstethLiquidity: bigint;
    /** pool wstETH, valued in ETH at the pool price and fee */
    ethLiquidity: bigint;
    /** ETH cost of the stake, plus the WETH approve when it may be needed */
    gasCost: bigint;
    /** AA / contract wallet on tokenIn's chain: no gas checks, full Max */
    isSmartAccount: boolean;
  };

const liquidityMessage =
  (
    { ethLiquidity, liquidityTargetEth }: FastStakeContext,
    symbol: string,
    chainId: number,
  ) =>
  (amount: bigint) => {
    const chain = getPrettyChainName(chainId);
    // without a target, the plain cap
    if (liquidityTargetEth === undefined) {
      return errorTexts.stake.form.poolLimitExceeded(
        symbol,
        chain,
        ethLiquidity,
      );
    }
    // below the target the pool refills soon; above it, it never holds this
    return amount <= liquidityTargetEth
      ? errorTexts.stake.form.poolTemporarilyExhausted(symbol, chain)
      : errorTexts.stake.form.poolCapacityExceeded(symbol, chain);
  };

/** L2: ETH or WETH into wstETH from the chain's fast stake pool */
export const fastStakeRoute: StakeRoute<FastStakeContext, FastStakeRate> = {
  id: 'fast-stake',
  analytics: {
    start: MATOMO_TX_EVENTS_TYPES.stakingStart,
    finish: MATOMO_TX_EVENTS_TYPES.stakingFinish,
    // demand the pool cannot serve
    fromInfo: (info) =>
      info?.wantsMoreLiquidity
        ? MATOMO_INPUT_EVENTS_TYPES.stakingMoreLiquidity
        : undefined,
  },
  ui: { submitLabel: 'Stake' },

  matches: (pair) =>
    isSameChain(pair) &&
    isSupportedL2StakingChain(pair.tokenIn.chainId) &&
    isEthLike(pair.tokenIn.token) &&
    pair.tokenOut.token === TOKENS.wsteth,

  // the pool's own formula on its fee and oracle price
  rateQuery: ({ wagmiConfig, tokenIn }) =>
    fastStakeRateQuery(wagmiConfig, tokenIn.chainId),
  quote: ({ feeRate, price }, amount) => ({
    amountOut: calcFastStakeWstethByEth(amount, feeRate, price),
  }),

  contextQuery: (deps) => {
    const { queryClient, wagmiConfig, tokenIn, account, isAA } = deps;
    const { chainId } = tokenIn;
    const l2State = deps.getL2StakeState(chainId);
    return {
      // the remote config can turn the chain off or move the target
      contextQueryKeyDeps: [...routeContextKeyDeps(deps), l2State],
      queryFn: async () => {
        const isWeth = tokenIn.token === TOKENS.weth;
        const [balances, liquidity, allowance, isSmartAccount] =
          await Promise.all([
            readSpendBalances(wagmiConfig, tokenIn, account),
            readFastStakeLiquidity(queryClient, wagmiConfig, chainId),
            isWeth ? readWethAllowance(wagmiConfig, chainId, account) : null,
            readIsSmartAccount({
              queryClient,
              wagmiConfig,
              chainId,
              account,
              isAA,
            }),
          ]);
        // fallback limits as upper bounds; the approve counts while the
        // allowance may not cover the balance
        const gasLimit = isWeth
          ? LIDO_L2_FAST_STAKE_WETH_GAS_LIMIT_FALLBACK +
            (allowance !== null && allowance >= balances.balance
              ? 0n
              : LIDO_L2_WETH_APPROVE_GAS_LIMIT_FALLBACK)
          : LIDO_L2_FAST_STAKE_ETH_GAS_LIMIT_FALLBACK;
        const gasCost = await readMaxTxCost({
          queryClient,
          wagmiConfig,
          chainId,
          gasLimit,
          tx: fastStakeEstimateTx(chainId),
          isAA,
        });
        return {
          ...balances,
          ...l2State,
          ...liquidity,
          gasCost,
          isSmartAccount,
        };
      },
    };
  },

  getMaxAmount: (context, { tokenIn }) =>
    spendMaxAmount({
      ...context,
      tokenIn,
      padding: BALANCE_PADDING_L2,
      limit: context.ethLiquidity,
    }),

  getInfo: (
    { wstethLiquidity, ethLiquidity, liquidityTargetEth, balance },
    _pair,
    amount,
  ) => ({
    availableLiquidity: wstethLiquidity,
    isPoolRefilling:
      amount !== null &&
      liquidityTargetEth !== undefined &&
      amount > ethLiquidity &&
      amount <= liquidityTargetEth,
    wantsMoreLiquidity:
      amount !== null &&
      liquidityTargetEth !== undefined &&
      amount > liquidityTargetEth &&
      amount > ethLiquidity &&
      amount <= balance,
  }),

  getSchema: (context, { tokenIn }) => {
    const symbol = tokenSymbol(tokenIn.token);
    return z.object({
      amount: amountSchema(
        available(context.unavailableReason),
        validAmount(symbol),
        atMostWith(
          context.ethLiquidity,
          liquidityMessage(context, symbol, tokenIn.chainId),
        ),
        spendChecks({ ...context, tokenIn }),
      ),
    });
  },

  submit: submitFastStake,
};
