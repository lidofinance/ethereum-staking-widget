import { formatEther } from 'viem';
import { z } from 'zod';

import { isSupportedL2Chain } from 'consts/chains';
import { TOKENS } from 'consts/tokens';
import { formatBalance } from 'utils';
import { MATOMO_TX_EVENTS_TYPES } from 'consts/matomo';
import {
  amountSchema,
  atLeast,
  atMost,
  atMostWith,
  validAmount,
  type AmountCheck,
} from 'shared/validation';
import { isOneOf } from 'utils/is-one-of';
import { getTokenSymbol } from 'utils/get-token-symbol';
import { readFreshPublicQuery, readPublicQuery } from 'modules/web3';

import {
  errorTexts,
  readIsSmartAccount,
  readTokenBalance,
  shareTotalsQuery,
  stethByWsteth,
  type ShareTotals,
} from '../../../../../utils';
import { WITHDRAWAL_TOKENS } from '../../consts';
import {
  queueStateChecks,
  queueStatusQuery,
  type QueueState,
  readQueueAllowance,
  readRequestLimits,
} from './reads';
import {
  countRequests,
  splitIntoRequests,
  type RequestLimits,
} from './requests';
import { submitRequest } from './submit';

import type { WithdrawalRoute } from '../../types';
import type { RequestContext } from './types';

const general = errorTexts.general.form;
const withdrawal = errorTexts.withdrawal.form;

const isWithdrawalToken = isOneOf(WITHDRAWAL_TOKENS);

/** the amount fits whole requests: not too many, the last not too small */
const splittable =
  (limits: RequestLimits): AmountCheck =>
  (schema) =>
    schema.superRefine((amount, ctx) => {
      const split = splitIntoRequests(amount, limits);
      if (split.isValid) return;
      ctx.addIssue({
        code: 'custom',
        message:
          split.reason === 'tooManyRequests'
            ? withdrawal.tooManyRequests(limits.maxRequestCount, split.count)
            : withdrawal.lastRequestTooSmall(formatEther(split.missing)),
      });
    });

/** no more stETH than exists; wstETH is far below it anyway */
const withinTotalSupply = (totalSupply: bigint): AmountCheck =>
  atMostWith(totalSupply, (amount) =>
    withdrawal.moreThanTotalSupply(formatBalance(amount - totalSupply).trimmed),
  );

/** L1: stETH or wstETH into the withdrawal queue, ETH claimable once finalized */
export const requestRoute: WithdrawalRoute<
  RequestContext,
  ShareTotals,
  QueueState
> = {
  id: 'request',
  analytics: {
    start: MATOMO_TX_EVENTS_TYPES.withdrawalRequestStart,
    finish: MATOMO_TX_EVENTS_TYPES.withdrawalRequestFinish,
    withAmount: true,
  },
  ui: { submitLabel: 'Request withdrawal' },

  matches: ({ tokenIn }) =>
    !isSupportedL2Chain(tokenIn.chainId) && isWithdrawalToken(tokenIn.token),

  // stETH 1:1, wstETH by the share math on the chain's totals
  publicRateQuery: ({ wagmiConfig, tokenIn }) =>
    shareTotalsQuery(wagmiConfig, tokenIn.chainId),
  quote: (totals, amount, { tokenIn }) => ({
    amountOut:
      tokenIn.token === TOKENS.steth ? amount : stethByWsteth(totals, amount),
  }),

  publicStatusQuery: ({ wagmiConfig, tokenIn }) =>
    queueStatusQuery(wagmiConfig, tokenIn.chainId),
  getPublicInfo: ({ isPaused, isBunker, unfinalizedSteth }) => ({
    isPaused,
    isBunker,
    queueAmount: unfinalizedSteth,
  }),

  walletContextQuery: (deps) => {
    const { queryClient, wagmiConfig, tokenIn, account, isAA } = deps;
    const { maxRequestCount } = deps;
    const { chainId } = tokenIn;
    return {
      contextQueryKeyDeps: [{ tokenIn, account, isAA, maxRequestCount }],
      queryFn: async () => {
        const [balance, limits, shareTotals, modes, allowance, isSmartAccount] =
          await Promise.all([
            readTokenBalance(wagmiConfig, tokenIn, account),
            readRequestLimits(queryClient, wagmiConfig, tokenIn),
            readPublicQuery(
              queryClient,
              shareTotalsQuery(wagmiConfig, chainId),
            ),
            readFreshPublicQuery(
              queryClient,
              queueStatusQuery(wagmiConfig, chainId),
            ),
            readQueueAllowance(wagmiConfig, tokenIn, account),
            readIsSmartAccount({
              queryClient,
              wagmiConfig,
              chainId,
              account,
              isAA,
            }),
          ]);
        return {
          balance,
          minPerRequest: limits.min,
          maxPerRequest: limits.max,
          maxRequestCount,
          // stETH's total supply is its total pooled ether
          stethTotalSupply: shareTotals.totalEther,
          ...modes,
          allowance,
          isAA,
          // a contract cannot sign a permit; an AA batch needs none
          canSignPermit: !isSmartAccount,
        };
      },
    };
  },

  // no gas checks: the request is paid in ETH, the amount is not ETH
  getMaxAmount: (context) => context.balance,

  getInfo: (context, _pair, amount) => ({
    maxPerRequest: context.maxPerRequest,
    requestCount: amount ? countRequests(amount, context.maxPerRequest) : 0,
    needsApproval: !!amount && context.allowance < amount,
    wallet: { isAA: context.isAA, canSignPermit: context.canSignPermit },
  }),

  getSchema: (context, { tokenIn }) => {
    const symbol = getTokenSymbol(tokenIn.token);
    return z.object({
      amount: amountSchema(
        ...queueStateChecks(context),
        validAmount(symbol),
        ...(tokenIn.token === TOKENS.steth
          ? [withinTotalSupply(context.stethTotalSupply)]
          : []),
        atLeast(
          context.minPerRequest,
          withdrawal.minAmount(formatEther(context.minPerRequest), symbol),
        ),
        splittable(context),
        atMost(
          context.balance,
          general.insufficientBalance(context.balance, symbol),
        ),
      ),
    });
  },

  submit: submitRequest,
};
