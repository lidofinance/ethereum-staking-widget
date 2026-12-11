import { z } from 'zod';

import { requiredAmount, tokenOnChain } from 'shared/validation';

import { buildRoutedFormResolver } from '../../../utils';
import {
  WITHDRAWAL_TOKENS,
  withdrawalRouting,
  type WithdrawalRouteSpec,
} from '../withdrawal-routes';
import { WITHDRAWAL_MODES } from './consts';

import type {
  WithdrawalFormInputValues,
  WithdrawalFormValidatedInputValues,
} from './types';

/** the form's shape and types: `amount` is null while empty, a bigint
 * once validated */
export const withdrawalFormSchema = z.object({
  amount: requiredAmount(),
  tokenIn: tokenOnChain(WITHDRAWAL_TOKENS),
  mode: z.enum(WITHDRAWAL_MODES),
});

export const withdrawalFormResolver = buildRoutedFormResolver<
  WithdrawalFormInputValues,
  WithdrawalFormValidatedInputValues,
  WithdrawalRouteSpec
>({
  routing: withdrawalRouting,
  // for errors that belong to no field (wallet, network): the mode is
  // always set, and its error shows on the submit only
  fallbackField: 'mode',
  // the form's shape; the picked route's checks follow
  schema: withdrawalFormSchema,
});
