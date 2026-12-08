import { z } from 'zod';

import { requiredAmount, tokenOnChain } from 'shared/validation';

import { buildRoutedFormResolver } from '../../utils';
import { stakeRouting, type StakeRouteSpec } from '../stake-routes';
import { STAKE_TOKENS_IN, STAKE_TOKENS_OUT } from './consts';
import { routableTokenIn } from './token-in';
import { routableTokenOut } from './token-out';

import type {
  StakeFormInputValues,
  StakeFormValidatedInputValues,
  StakeFormExtraContext,
} from './types';

/**
 * Shape of the form and the source of its types; the checks are the
 * routes'. `amount` is null while empty, a bigint once validated
 */
export const stakeFormSchema = z.object({
  amount: requiredAmount(),
  tokenIn: tokenOnChain(STAKE_TOKENS_IN),
  tokenOut: tokenOnChain(STAKE_TOKENS_OUT),
  referral: z.string().nullable(),
});

export const stakeFormResolver = buildRoutedFormResolver<
  StakeFormInputValues,
  StakeFormValidatedInputValues,
  StakeRouteSpec,
  StakeFormExtraContext
>({
  routing: stakeRouting,
  // hidden field for errors that belong to no field (wallet, network)
  fallbackField: 'referral',
  // a stale pair is fixed first, tokenIn before tokenOut
  normalize: (values, context) => {
    const tokenIn = routableTokenIn(values.tokenIn, context.tokensOut);
    return {
      ...values,
      tokenIn,
      tokenOut: routableTokenOut(
        { tokenIn, tokenOut: values.tokenOut },
        context.tokensOut,
      ),
    };
  },
  schema: stakeFormSchema,
});
